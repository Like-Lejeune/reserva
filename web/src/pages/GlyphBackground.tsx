import { useEffect, useRef } from "react";

/**
 * Fond animé en glyphes, derrière chaque section du site (même famille que le site DaLoP IA).
 *
 * - Les glyphes forment des « continents » irréguliers, denses sur les bords, clairsemés au centre.
 * - Quelques-uns scintillent ; de temps en temps un viseur se pose sur un point libre :
 *   rouge (défaut vu), ocre (signalé), vert (corrigé), puis tout s'efface.
 * - Les couleurs se calculent à partir du vrai fond de la section : changer ce fond suffit.
 * - Le viseur ne se pose jamais sur un texte, une image, un bouton ou une carte.
 *
 * À placer comme premier enfant d'un bloc en `position: relative`. Avec `fixed`, le fond couvre
 * l'écran et reste en place pendant le défilement (pages longues, connexion).
 */

type Cell = { c: number; r: number; k: number; a: number; dense: boolean };
type Event = { c: number; r: number; t: number };
type Rect = { x0: number; y0: number; x1: number; y1: number };
type Palette = { base: string; a0: number; a1: number; hit: string; mark: string; ok: string };

const DARK: Palette = { base: "200,214,232", a0: 0.07, a1: 0.19, hit: "229,72,77", mark: "244,194,107", ok: "63,185,80" };
const LIGHT: Palette = { base: "31,58,95", a0: 0.06, a1: 0.15, hit: "179,38,30", mark: "190,125,20", ok: "46,125,50" };

const T_MARK = 1100, T_OK = 2400, T_FADE = 3800, T_END = 4600; // étapes d'une détection, en ms
const TICK = 120;

function hash(a: number, b: number) {
  let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Un glyphe : tirets, double barre, petit histogramme, trait, ou trame. */
function glyph(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, kind: number) {
  const u = Math.max(1, Math.round(s / 8));
  if (kind < 0.34) {
    ctx.fillRect(x + s * 0.12, y + s * 0.45, s * 0.3, u);
    ctx.fillRect(x + s * 0.55, y + s * 0.45, s * 0.3, u);
  } else if (kind < 0.52) {
    ctx.fillRect(x + s * 0.15, y + s * 0.3, s * 0.7, u);
    ctx.fillRect(x + s * 0.15, y + s * 0.6, s * 0.7, u);
  } else if (kind < 0.72) {
    const heights = [0.35, 0.65, 0.45];
    for (let i = 0; i < 3; i++) {
      const h = s * heights[(i + Math.floor(kind * 97)) % 3] * 0.9;
      ctx.fillRect(x + s * (0.18 + i * 0.24), y + s * 0.8 - h, u + 0.5, h);
    }
  } else if (kind < 0.82) {
    ctx.fillRect(x + s * 0.2, y + s * 0.45, s * 0.6, u);
  } else {
    for (let yy = 0; yy < s - 1; yy += 2 * u)
      for (let xx = ((yy / (2 * u)) % 2) * u; xx < s - 1; xx += 2 * u) ctx.fillRect(x + xx, y + yy, u, u);
  }
}

/** Couleurs selon le vrai fond du bloc ; un fond transparent fait remonter au parent. */
function paletteFor(el: HTMLElement): Palette {
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const m = getComputedStyle(node).backgroundColor.match(/\d+(\.\d+)?/g)?.map(Number);
    if (!m || (m.length > 3 && m[3] === 0)) continue;
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 < 0.5 ? DARK : LIGHT;
  }
  return LIGHT;
}

/** Zones occupées par le contenu (textes, images, boutons, cartes), en px dans le canevas. */
function occupied(host: HTMLElement, canvas: HTMLCanvasElement): Rect[] {
  const o = canvas.getBoundingClientRect();
  const out: Rect[] = [];
  const add = (r: DOMRect) => {
    if (r.width > 0 && r.height > 0 && r.bottom > o.top && r.top < o.bottom)
      out.push({ x0: r.left - o.left, y0: r.top - o.top, x1: r.right - o.left, y1: r.bottom - o.top });
  };
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent?.trim()) continue;
    range.selectNodeContents(walker.currentNode);
    for (const r of range.getClientRects()) add(r);
  }
  host.querySelectorAll("img, pre, button, input, .card, .vt-plan, .vt-paper, .vt-chat, .vt-funnel, .vt-demo-wrap").forEach((e) => add(e.getBoundingClientRect()));
  return out;
}

// Une seule horloge pour tous les fonds de la page.
const tickers = new Set<(now: number) => void>();
let raf = 0, last = 0;
function clock(now: number) {
  if (now - last >= TICK) {
    last = now;
    tickers.forEach((f) => f(now));
  }
  raf = tickers.size ? requestAnimationFrame(clock) : 0;
}
function subscribe(f: (now: number) => void) {
  tickers.add(f);
  if (!raf) raf = requestAnimationFrame(clock);
  return () => void tickers.delete(f);
}

let instances = 0;

export function GlyphBackground({ fixed = false }: { fixed?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !host || !ctx) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const seed = 17 + (instances++ % 12) * 131; // des formes différentes d'une section à l'autre
    let W = 0, H = 0, S = 14, zone = 3, reach = 4.5;
    let pal = LIGHT;
    let cells: Cell[] = [];
    let ev: Event | null = null;
    let next = performance.now() + 1500 + Math.random() * 2500;
    let visible = false;

    const setup = () => {
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.round(box.width);
      H = Math.round(box.height);
      const small = W < 700;
      S = small ? 11 : 14;
      zone = small ? 2 : 3;
      reach = small ? 3 : 4.5;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pal = paletteFor(host);
      ev = null;
      cells = [];
      const cols = Math.ceil(W / S), rows = Math.ceil(H / S);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const nx = (c + seed) / 9, ny = (r + seed * 0.7) / 7;
          const n = noise(nx, ny) * 0.7 + noise(nx * 2.3, ny * 2.3) * 0.3;
          const edge = Math.abs((c + 0.5) / cols - 0.5) * 2; // 0 au centre, 1 sur les bords
          const threshold = 0.5 + 0.22 * (1 - edge * edge);
          if (n <= threshold) continue;
          const dense = n > threshold + 0.12 && hash(c >> 2, r >> 2) > 0.55;
          cells.push({ c, r, k: dense ? 0.9 : hash(c + seed, r) * 0.82, a: (pal.a0 + (pal.a1 - pal.a0) * hash(r + 3, c + 7)) * (small ? 0.7 : 1), dense });
        }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      const el = ev ? now - ev.t : 0;
      const tone = el < T_MARK ? pal.hit : el < T_OK ? pal.mark : pal.ok;
      const fade = el < T_FADE ? 1 : Math.max(0, 1 - (el - T_FADE) / (T_END - T_FADE));
      const flicker = still.matches ? 0 : Math.min(0.02, 30 / Math.max(1, cells.length));
      for (const q of cells) {
        const x = q.c * S, y = q.r * S;
        const k = !q.dense && flicker && Math.random() < flicker ? Math.random() * 0.82 : q.k;
        const d = ev ? Math.max(Math.abs(q.c - ev.c), Math.abs(q.r - ev.r)) : 99;
        if (ev && d <= zone && fade > 0) {
          ctx.fillStyle = `rgba(${tone},${((0.08 + 0.14 * (1 - d / (zone + 1))) * fade).toFixed(3)})`;
          ctx.fillRect(x, y, S, S);
          ctx.fillStyle = `rgba(${tone},${Math.max(q.a, 0.9 * fade).toFixed(3)})`;
        } else ctx.fillStyle = `rgba(${pal.base},${q.a.toFixed(3)})`;
        glyph(ctx, x, y, S, k);
      }
      if (!ev) return;
      // le viseur
      const alpha = Math.min(1, el / 330) * fade;
      const R = S * reach, L = S * 1.1, cx = (ev.c + 0.5) * S, cy = (ev.r + 0.5) * S;
      ctx.strokeStyle = ctx.fillStyle = `rgba(${tone},${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const [qx, qy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const px = cx + qx * R, py = cy + qy * R;
        ctx.moveTo(px, py - qy * L);
        ctx.lineTo(px, py);
        ctx.lineTo(px - qx * L, py);
      }
      ctx.stroke();
      ctx.fillRect(cx - S * 0.7, cy - S * 0.7, S * 1.4, S * 1.4);
    };

    /** Un point libre : tout le viseur tient dans le bloc, à l'écran, sans toucher au contenu. */
    const pick = (now: number) => {
      const busy = occupied(host, canvas);
      const R = S * reach + 6;
      const top = canvas.getBoundingClientRect().top;
      const free = cells.filter(({ c, r }) => {
        const x = (c + 0.5) * S, y = (r + 0.5) * S;
        if (x < R || y < R || x > W - R || y > H - R || y + top < R || y + top > innerHeight - R) return false;
        return !busy.some((b) => x + R > b.x0 && x - R < b.x1 && y + R > b.y0 && y - R < b.y1);
      });
      if (free.length) {
        const q = free[Math.floor(Math.random() * free.length)];
        ev = { c: q.c, r: q.r, t: now };
      } else next = now + 2500;
    };

    const tick = (now: number) => {
      if (!visible || document.hidden || !cells.length) return;
      if (ev && now - ev.t > T_END) {
        ev = null;
        next = now + 2500 + Math.random() * 4000;
      }
      if (!ev && now > next) pick(now);
      draw(now);
    };

    setup();
    draw(0);
    let stop = still.matches ? null : subscribe(tick);
    const onMotion = () => {
      stop?.();
      stop = still.matches ? null : subscribe(tick);
      ev = null;
      draw(0);
    };
    still.addEventListener("change", onMotion);
    // Sur un fond fixe, le contenu défile : une détection en cours s'efface pour ne pas passer sous un texte.
    const onScroll = () => {
      if (ev) { ev = null; next = performance.now() + 1500; }
    };
    if (fixed) addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => {
      setup();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);

    return () => {
      stop?.();
      ro.disconnect();
      io.disconnect();
      still.removeEventListener("change", onMotion);
      removeEventListener("scroll", onScroll);
    };
  }, [fixed]);

  return <canvas ref={ref} className={fixed ? "glyph-bg glyph-bg-fixed" : "glyph-bg"} aria-hidden="true" />;
}
