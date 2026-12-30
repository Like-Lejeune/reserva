import { useEffect, useRef } from "react";
import type { Lang } from "../lib/vitrine-i18n";

/**
 * Fond animé du haut de page : un bâtiment vu en coupe, dessiné en pixels.
 * Il se construit, le viseur inspecte des pièces (la pièce se déconstruit, le défaut s'affiche,
 * puis elle se reconstruit « corrigée »), puis le bâtiment se défait et un autre se construit.
 * Les pièces cachées par le texte ou la carte de démonstration ne sont pas inspectées.
 */

type Cell = { x: number; y: number; k: number; rm: Room | null; sx: number; sy: number; d: number; r: number };
type Room = { x0: number; x1: number; y0: number; y1: number; name: string; defect: string; cells: number[] };
type Model = { cells: Cell[]; rooms: Room[]; cols: number; rows: number };

const LABELS: Record<Lang, { fixed: string; rooms: [string, string][] }> = {
  fr: {
    fixed: "Corrigé",
    rooms: [
      ["Cuisine", "Fuite sous l'évier"],
      ["Salle de bain", "Joint de douche fissuré"],
      ["Chambre 2", "Prise manquante"],
      ["Salon", "Peinture écaillée"],
      ["Bureau", "Fenêtre qui ferme mal"],
      ["Chambre 1", "Porte qui frotte"],
      ["Couloir", "Carreau fissuré"],
      ["Terrasse", "Garde-corps instable"],
    ],
  },
  en: {
    fixed: "Fixed",
    rooms: [
      ["Kitchen", "Leak under the sink"],
      ["Bathroom", "Cracked shower seal"],
      ["Bedroom 2", "Missing socket"],
      ["Living room", "Flaking paint"],
      ["Office", "Window won't close"],
      ["Bedroom 1", "Door sticks"],
      ["Hallway", "Cracked tile"],
      ["Terrace", "Loose railing"],
    ],
  },
};

// Intensité de chaque sorte de pixel : 0 mur, 1 dalle hachurée, 2 mobilier, 3 sol, 4 fenêtre.
const ALPHA = [0.34, 0.24, 0.2, 0.12, 0.42];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Construit un bâtiment en coupe sur une grille de cols × rows cellules. */
function buildModel(cols: number, rows: number, variant: number, lang: Lang, topMargin = 0): Model {
  const rand = rng(17 + variant * 101);
  const grid = new Map<number, number>(); // index -> sorte
  const put = (x: number, y: number, k: number) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const i = y * cols + x;
    const prev = grid.get(i);
    if (prev === undefined || k < prev) grid.set(i, k);
  };
  const rect = (x0: number, y0: number, x1: number, y1: number, k: number) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, k);
  };

  const kind = variant % 3; // 0 immeuble, 1 villa, 2 bureaux
  const floors = kind === 0 ? 4 : kind === 1 ? 2 : 5;
  const left = Math.round(cols * (kind === 1 ? 0.1 : 0.04));
  const right = cols - 1 - left;
  const ground = rows - 4;
  const roofH = kind === 1 ? Math.round((right - left) * 0.16) : 3;
  const floorH = Math.max(10, Math.floor((ground - 2 - roofH - topMargin) / floors));
  const top = ground - floors * floorH;

  // Sol : quelques lignes clairsemées sous le bâtiment.
  for (let y = ground + 1; y < rows; y++) for (let x = 0; x < cols; x++) if (rand() < 0.22 - (y - ground) * 0.04) put(x, y, 3);
  rect(0, ground, cols - 1, ground, 1);

  // Murs extérieurs, avec fenêtres (trous encadrés).
  rect(left, top, left + 1, ground, 0);
  rect(right - 1, top, right, ground, 0);

  const rooms: Room[] = [];
  const names = LABELS[lang].rooms;
  let nameIdx = Math.floor(rand() * names.length);

  for (let f = 0; f < floors; f++) {
    const y1 = ground - f * floorH; // dalle basse
    const y0 = y1 - floorH; // dalle haute
    rect(left, y0, right, y0 + 1, 1); // dalle (2 lignes)
    // fenêtres dans les murs extérieurs
    const wy0 = y0 + Math.round(floorH * 0.3), wy1 = y0 + Math.round(floorH * 0.7);
    for (const wx of [left, left + 1, right - 1, right]) for (let y = wy0; y <= wy1; y++) grid.delete(y * cols + wx);
    for (let y = wy0; y <= wy1; y++) { put(left - 1, y, 4); put(right + 1, y, 4); }

    // cloisons : 2 à 4 pièces par étage
    const n = kind === 1 ? 2 + Math.floor(rand() * 2) : 3 + Math.floor(rand() * 2);
    const cuts = [left + 1];
    for (let i = 1; i < n; i++) cuts.push(Math.round(left + ((right - left) * i) / n + (rand() - 0.5) * (right - left) * 0.08));
    cuts.push(right - 1);
    for (let i = 1; i < cuts.length - 1; i++) {
      const cx = cuts[i];
      const doorTop = y1 - Math.round(floorH * 0.6);
      for (let y = y0 + 2; y < y1; y++) if (y < doorTop) put(cx, y, 0);
    }

    for (let i = 0; i < cuts.length - 1; i++) {
      const rx0 = cuts[i] + 1, rx1 = cuts[i + 1] - 1, ry0 = y0 + 2, ry1 = y1 - 1;
      const w = rx1 - rx0;
      const [name, defect] = names[nameIdx++ % names.length];
      rooms.push({ x0: rx0, x1: rx1, y0: ry0, y1: ry1, name, defect, cells: [] });
      for (let y = ry0 + 1; y < ry1; y++) for (let x = rx0 + 1; x < rx1; x++) if (rand() < 0.05) put(x, y, 3);
      rect(rx0, ry1, rx1, ry1, (rx1 - rx0) % 2 ? 2 : 1); // revêtement de sol
      // mobilier simple selon la place
      const fx = rx0 + 2 + Math.floor(rand() * Math.max(1, w - 12));
      const style = (nameIdx + f) % 4;
      if (w < 8) continue;
      if (style === 0) { rect(fx, ry1 - 2, fx + Math.min(8, w - 4), ry1, 2); rect(fx, ry0 + 2, fx + Math.min(8, w - 4), ry0 + 3, 2); } // cuisine
      else if (style === 1) { rect(fx, ry1 - 2, fx + Math.min(9, w - 4), ry1, 2); rect(fx, ry1 - 5, fx, ry1, 2); } // lit
      else if (style === 2) { rect(fx, ry1 - 1, fx + Math.min(7, w - 4), ry1, 2); rect(fx, ry1 - 4, fx + 1, ry1, 2); rect(fx + Math.min(7, w - 4) - 1, ry1 - 4, fx + Math.min(7, w - 4), ry1, 2); } // canapé
      else { rect(fx, ry1 - 4, fx + Math.min(6, w - 4), ry1 - 4, 2); rect(fx, ry1 - 3, fx, ry1, 2); rect(fx + Math.min(6, w - 4), ry1 - 3, fx + Math.min(6, w - 4), ry1, 2); } // table
    }
  }

  // Toit
  if (kind === 1) {
    const mid = (left + right) / 2;
    for (let x = left - 2; x <= right + 2; x++) {
      const y = Math.round(top - roofH * (1 - Math.abs(x - mid) / ((right - left) / 2 + 2)));
      put(x, y, 0); put(x, y + 1, 1);
    }
  } else {
    rect(left, top - 2, right, top - 1, 0);
    rect(left, top - 4, left + 1, top - 3, 0);
    rect(right - 1, top - 4, right, top - 3, 0);
  }

  const cells: Cell[] = [];
  grid.forEach((k, i) => {
    const x = i % cols, y = Math.floor(i / cols);
    const rm = rooms.find((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) ?? null;
    const c: Cell = { x, y, k, rm, sx: Math.random() * cols, sy: Math.random() * rows - rows * 0.3, d: 0, r: Math.random() };
    c.d = ((rows - y) / rows) * 1300 + Math.random() * 500; // le bâtiment monte depuis le sol
    if (rm) rm.cells.push(cells.length);
    cells.push(c);
  });
  // une pièce n'est inspectée que si elle a assez de surface
  return { cells, rooms: rooms.filter((r) => r.x1 - r.x0 > 9), cols, rows };
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

const ASSEMBLE = 2600, ROOM = 3400, DISSOLVE = 1900;

export function ChantierCanvas({ lang }: { lang: Lang }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const host = canvas.parentElement as HTMLElement;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cs = 10; // taille d'une cellule en px CSS
    let W = 0, H = 0, dpr = 1;
    let variant = 0;
    let model: Model = buildModel(10, 10, 0, lang);
    let plan: number[] = []; // pièces à inspecter dans ce cycle
    let start = performance.now();
    let raf = 0;
    let visible = true;
    let dim: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const navRows = () => {
      const nav = host.querySelector<HTMLElement>(".vt-nav");
      return nav ? Math.ceil((nav.getBoundingClientRect().height + 16) / cs) : 0;
    };

    /** Rectangles (en px du canevas) que le fond ne doit pas mettre en avant : le texte, le menu et les engagements. */
    const blocked = () => {
      const base = canvas.getBoundingClientRect();
      return Array.from(host.querySelectorAll<HTMLElement>(".vt-hero-text, .vt-demo-wrap, .vt-nav, .vt-facts")).map((el) => {
        const r = el.getBoundingClientRect();
        return { x0: r.left - base.left, y0: r.top - base.top, x1: r.right - base.left, y1: r.bottom - base.top };
      });
    };

    const pickRooms = () => {
      const bl = blocked();
      const free = model.rooms
        .map((r, i) => {
          const x0 = r.x0 * cs, x1 = (r.x1 + 1) * cs, y0 = r.y0 * cs, y1 = (r.y1 + 1) * cs;
          const area = (x1 - x0) * (y1 - y0);
          const hidden = bl.reduce((s, b) => s + Math.max(0, Math.min(x1, b.x1) - Math.max(x0, b.x0)) * Math.max(0, Math.min(y1, b.y1) - Math.max(y0, b.y0)), 0);
          return { i, seen: 1 - hidden / area };
        })
        .sort((a, b) => b.seen - a.seen);
      // les pièces bien visibles, dans le désordre ; à défaut, les plus visibles
      const good = free.filter((r) => r.seen >= 0.55).map((r) => r.i).sort(() => Math.random() - 0.5);
      plan = (good.length ? good : free.map((r) => r.i)).slice(0, 3);
    };

    const setup = () => {
      const r = host.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      cs = W < 700 ? 7 : 10;
      model = buildModel(Math.floor(W / cs), Math.floor(H / cs), variant, lang, navRows());
      dim = blocked().filter((b) => b.y0 > 40); // texte et carte : pixels atténués derrière
      pickRooms();
      start = performance.now();
    };

    const label = (x: number, yBottom: number, text: string, sub: string, bg: string, ink: string) => {
      ctx.font = "700 13px 'Archivo Variable', system-ui, sans-serif";
      const w1 = ctx.measureText(text).width;
      ctx.font = "500 13px 'Archivo Variable', system-ui, sans-serif";
      const w2 = sub ? ctx.measureText(sub).width : 0;
      const w = Math.max(w1, w2) + 20, h = sub ? 44 : 26;
      const lx = Math.min(Math.max(8, x), W - w - 8), ly = Math.max(8, yBottom - h);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(lx, ly, w, h, 8);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.font = "700 13px 'Archivo Variable', system-ui, sans-serif";
      ctx.fillText(text, lx + 10, ly + 17);
      if (sub) {
        ctx.font = "500 13px 'Archivo Variable', system-ui, sans-serif";
        ctx.fillText(sub, lx + 10, ly + 35);
      }
    };

    const brackets = (x0: number, y0: number, x1: number, y1: number, color: string) => {
      const L = 14;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [cx, cy, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        ctx.moveTo(cx + dx * L, cy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx, cy + dy * L);
      }
      ctx.stroke();
    };

    const frame = (now: number) => {
      const t = reduced ? ASSEMBLE + 1600 : now - start;
      const scanEnd = ASSEMBLE + plan.length * ROOM;
      const total = scanEnd + DISSOLVE;
      if (!reduced && t > total) {
        variant++;
        model = buildModel(Math.floor(W / cs), Math.floor(H / cs), variant, lang, navRows());
        pickRooms();
        start = now;
        raf = requestAnimationFrame(frame);
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // pièce en cours d'inspection
      const si = t >= ASSEMBLE && t < scanEnd ? Math.floor((t - ASSEMBLE) / ROOM) : -1;
      const st = si >= 0 ? t - ASSEMBLE - si * ROOM : 0;
      const roomIdx = si >= 0 ? plan[si] : -1;
      const room = roomIdx >= 0 ? model.rooms[roomIdx] : null;
      // 0 → 1 → 0 : la pièce se déconstruit puis se reconstruit
      const broken = room ? (st < 500 ? 0 : st < 1300 ? ease((st - 500) / 800) : st < 2000 ? 1 : 1 - ease((st - 2000) / 700)) : 0;
      const fixed = room && st >= 2000;
      const dissolve = t > scanEnd ? ease((t - scanEnd) / DISSOLVE) : 0;
      const ps = cs - 3;

      for (let i = 0; i < model.cells.length; i++) {
        const c = model.cells[i];
        let x = c.x, y = c.y, a = ALPHA[c.k];
        let color = "220,227,236";
        if (t < ASSEMBLE) {
          const p = ease((t - c.d) / 900);
          x = c.sx + (c.x - c.sx) * p;
          y = c.sy + (c.y - c.sy) * p;
          a *= 0.25 + 0.75 * p;
        }
        const inRoom = room !== null && c.x >= room.x0 - 2 && c.x <= room.x1 + 2 && c.y >= room.y0 - 2 && c.y <= room.y1 + 1;
        if (!inRoom) for (const b of dim) if (x * cs > b.x0 && x * cs < b.x1 && y * cs > b.y0 && y * cs < b.y1) { a *= 0.4; break; }
        if (inRoom) {
          // la pièce se défait : les pixels s'écartent et clignotent
          const ang = c.r * Math.PI * 2;
          x += Math.cos(ang) * broken * (2 + c.r * 5);
          y += Math.sin(ang) * broken * (2 + c.r * 4);
          color = fixed ? "63,185,80" : "244,194,107";
          a = Math.min(1, a + 0.45) * (broken > 0.2 && Math.sin(now / 60 + c.r * 20) > 0.6 ? 0.45 : 1);
        }
        if (dissolve > 0) {
          x += (c.sx - c.x) * dissolve * 0.6;
          y += (c.sy - c.y) * dissolve * 0.6 - dissolve * 6;
          a *= 1 - dissolve;
        }
        ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
        ctx.fillRect(x * cs + 1.5, y * cs + 1.5, ps, ps);
      }

      if (room) {
        const x0 = room.x0 * cs - 4, x1 = (room.x1 + 1) * cs + 4, y0 = room.y0 * cs - 4, y1 = (room.y1 + 1) * cs + 4;
        const appear = ease(st / 400);
        const color = fixed ? "rgba(63,185,80,0.95)" : "rgba(244,194,107,0.95)";
        ctx.globalAlpha = appear;
        brackets(x0, y0, x1, y1, color);
        if (!fixed && st > 500) {
          // le point du défaut pulse
          const cx = x1 - 30, cy = y1 - 30;
          const pulse = (now % 1200) / 1200;
          ctx.fillStyle = `rgba(229,72,77,${1 - pulse})`;
          ctx.beginPath(); ctx.arc(cx, cy, 5 + pulse * 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#E5484D";
          ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
          label(x0 + 12, y1 - 12, room.name, room.defect, "rgba(244,194,107,0.96)", "#142740");
        } else if (fixed) {
          label(x0 + 12, y1 - 12, room.name, LABELS[lang].fixed, "rgba(63,185,80,0.96)", "#062a10");
        }
        ctx.globalAlpha = 1;
      }

      if (!reduced && visible) raf = requestAnimationFrame(frame);
    };

    setup();
    raf = requestAnimationFrame(frame);

    const ro = new ResizeObserver(() => {
      const r = host.getBoundingClientRect();
      if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 60) return; // la démo fait varier la hauteur de quelques px
      cancelAnimationFrame(raf);
      setup();
      raf = requestAnimationFrame(frame);
    });
    ro.observe(host);
    // pas d'animation hors de l'écran ou onglet caché
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting && !document.hidden;
      if (visible && !was && !reduced) raf = requestAnimationFrame(frame);
    });
    io.observe(canvas);
    const onVis = () => {
      const was = visible;
      visible = !document.hidden;
      if (visible && !was && !reduced) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [lang]);

  return <canvas ref={ref} className="vt-chantier" aria-hidden="true" />;
}
