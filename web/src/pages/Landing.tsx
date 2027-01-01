import { useEffect, useRef, useState } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "../vitrine.css";
import { api } from "../lib/api";
import { go } from "../lib/nav";
import { BRAND, CONTACT_EMAIL, CONTACT_PHONES, TRUSTED, contactLink } from "../lib/site";
import { fcfa, type Plan } from "../lib/types";
import { ChantierCanvas } from "./ChantierCanvas";
import { DictationDemo } from "./DictationDemo";
import { GlyphBackground } from "./GlyphBackground";
import { PLAN_EN, TEXTS, initialLang, rememberLang, type Lang } from "../lib/vitrine-i18n";

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Page d'accueil, sur le modèle de Superlog : fond vivant, titre sur deux tons, quatre temps illustrés, entonnoir. */
export function Landing() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [plans, setPlans] = useState<Plan[]>([]);
  const t = TEXTS[lang];

  useEffect(() => {
    api<Plan[]>("/plans").then(setPlans).catch(() => setPlans([]));
  }, []);
  useEffect(() => {
    rememberLang(lang);
    document.title = t.title;
  }, [lang, t.title]);

  const start = () => go("/inscription");
  const signIn = () => go("/connexion");

  return (
    <div className="vt">
      <div className="vt-top">
        <ChantierCanvas lang={lang} />
        <div className="vt-wrap">
          <nav className="vt-nav" aria-label={lang === "fr" ? "Menu principal" : "Main menu"}>
            <a href="#/" className="vt-brand"><img src="/logo-blanc.svg" alt={BRAND} /></a>
            <div className="vt-links">
              <a href="#comment" onClick={(e) => scrollTo(e, "comment")}>{t.nav.how}</a>
              <a href="#entreprises" onClick={(e) => scrollTo(e, "entreprises")}>{t.nav.business}</a>
              <a href="#offres" onClick={(e) => scrollTo(e, "offres")}>{t.nav.pricing}</a>
              <button className="vt-link" onClick={signIn}>{t.nav.signIn}</button>
              <div className="vt-lang" role="group" aria-label="Langue / Language">
                {(["fr", "en"] as Lang[]).map((l) => (
                  <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
                ))}
              </div>
              <button className="vt-btn vt-btn-amber" onClick={start}>{t.nav.start}</button>
            </div>
          </nav>

          <header className="vt-hero">
            <div className="vt-hero-text">
              <button className="vt-news" onClick={start}>
                <span className="vt-news-badge">{t.news.badge}</span>{t.news.text}
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
              </button>
              <h1><span>{t.hero.h1a}</span> <span className="vt-h1-dim">{t.hero.h1b}</span></h1>
              <div className="vt-cta-row">
                <button className="vt-btn vt-btn-amber vt-big vt-shine" onClick={start}>{t.hero.cta}</button>
                <a className="vt-btn vt-btn-ghost vt-big" href={contactLink(t.hero.whatsappMessage)}>{t.hero.whatsapp}</a>
              </div>
              <span className="vt-note">{t.hero.note}</span>
            </div>
          </header>

          <ul className="vt-facts">
            {t.facts.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </div>
      </div>

      <section id="comment" className="vt-section">
        <GlyphBackground />
        <div className="vt-wrap">
          <div className="vt-head">
            <h2 className="vt-reveal">{t.how.title}</h2>
            <p className="vt-lead">{t.how.lead}</p>
          </div>
          <ol className="vt-how">
            {t.how.items.map(([title, text], i) => (
              <li key={title} className="vt-reveal">
                <Glyph kind={i} lang={lang} />
                <div className="vt-how-text">
                  <span className="vt-step">{i + 1}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="vt-section vt-band">
        <GlyphBackground />
        <div className="vt-wrap vt-split">
          <div className="vt-split-text">
            <h2 className="vt-reveal">{t.message.title}</h2>
            <p className="vt-lead">{t.message.lead}</p>
          </div>
          <div className="vt-chat vt-reveal" role="img" aria-label={`${t.message.example} : ${t.message.body}`}>
            <div className="vt-chat-head">
              <img src="/icon.svg" alt="" />
              <div><strong>{t.message.to}</strong><span>{t.message.example}</span></div>
            </div>
            <div className="vt-chat-bubble">
              <b>{t.message.from}</b>
              <p>{t.message.body}</p>
              <ul>{t.message.lines.map((l) => <li key={l}>{l}</li>)}</ul>
              <span className="vt-chat-link">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" /></svg>
                {t.message.link}
              </span>
              <time>{t.message.time}</time>
            </div>
          </div>
        </div>
      </section>

      <Funnel lang={lang} />

      <section className="vt-section vt-band">
        <GlyphBackground />
        <div className="vt-wrap vt-split">
          <div className="vt-split-text">
            <h2 className="vt-reveal">{t.ai.title}</h2>
            <p className="vt-lead">{t.ai.lead}</p>
            <ul className="vt-checks">
              {t.ai.items.slice(0, -1).map(([title, text]) => <Check key={title} title={title} text={text} />)}
            </ul>
          </div>
          <DictationDemo lang={lang} />
        </div>
        <div className="vt-wrap vt-split vt-split-next">
          <div className="vt-paper vt-reveal" aria-hidden="true">
            <div className="vt-paper-head">
              <div><strong>{t.ai.sheet.title}</strong><span>{t.ai.sheet.meta}</span></div>
              <img src="/icon.svg" alt="" />
            </div>
            <b className="vt-paper-label">{t.ai.sheet.summary}</b>
            <p>{t.ai.sheet.p1}</p>
            <p><span className="vt-hl">{t.ai.sheet.p2}</span></p>
            <div className="vt-paper-rows">
              {t.ai.sheet.rows.map(([label, state, kind], i) => (
                <div key={label}>
                  <b>{i + 1}</b><span>{label}</span>
                  <span className={`vt-state ${kind}`}>{kind === "urgent" && <i className="vt-ping" />}{state}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="vt-split-text">
            <ul className="vt-checks">
              {t.ai.items.slice(-1).map(([title, text]) => <Check key={title} title={title} text={text} />)}
            </ul>
          </div>
        </div>
      </section>

      <section id="entreprises" className="vt-section">
        <GlyphBackground />
        <div className="vt-wrap">
          <div className="vt-head">
            <h2 className="vt-reveal">{t.business.title}</h2>
            <p className="vt-lead">{t.business.lead}</p>
          </div>
          <div className="vt-grid6">
            {t.business.items.map(([title, text]) => (
              <div key={title} className="vt-reveal"><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
          <p className="vt-who">{t.business.who}</p>
        </div>
      </section>

      <div className="vt-marquee" aria-hidden="true">
        <div className="vt-track">
          {[0, 1, 2, 3].flatMap((k) => t.trades.map((trade) => <span key={k + trade}>{trade}<i /></span>))}
        </div>
      </div>

      {plans.length > 0 && (
        <section id="offres" className="vt-section vt-band">
          <GlyphBackground />
          <div className="vt-wrap">
            <div className="vt-head">
              <h2 className="vt-reveal">{t.pricing.title}</h2>
              <p className="vt-lead">{t.pricing.lead}</p>
            </div>
            <div className="vt-plans">
              {plans.map((p) => {
                const tr = lang === "en" ? PLAN_EN[p.key] : undefined;
                const contact = p.key === "entreprise" ? contactLink(t.pricing.contactMessage) : "";
                return (
                  <article key={p.key} className={`vt-plan vt-reveal${p.recommended ? " featured" : ""}`}>
                    <div className="vt-plan-head">
                      <h3>{tr?.label ?? p.label}</h3>
                      {p.recommended && <span className="vt-badge">{t.pricing.recommended}</span>}
                    </div>
                    <div>
                      <span className="vt-price">{p.price_fcfa === 0 ? "0 FCFA" : fcfa(p.price_fcfa)}</span>
                      <span className="vt-per">
                        {p.price_fcfa > 0 ? t.pricing.per(fcfa(p.price_year_fcfa ?? p.price_fcfa * 10)) : t.pricing.free}
                      </span>
                    </div>
                    <p className="vt-per">{tr?.tagline ?? p.tagline}</p>
                    <ul>{(tr?.features ?? p.features).map((f) => <li key={f}>{f}</li>)}</ul>
                    {contact ? (
                      <a className="vt-btn vt-plan-btn" href={contact}>{t.pricing.ctaContact}</a>
                    ) : (
                      <button className="vt-btn vt-plan-btn" onClick={start}>
                        {p.price_fcfa === 0 ? t.pricing.ctaFree : t.pricing.ctaTrial}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
            <p className="vt-small">{t.pricing.foot}</p>
          </div>
        </section>
      )}

      {TRUSTED.length > 0 && (
        <section className="vt-section">
          <GlyphBackground />
          <div className="vt-wrap">
            <h2 className="vt-reveal">{t.trusted}</h2>
            <ul className="vt-trusted">
              {TRUSTED.map((c) => <li key={c.name}>{c.logo ? <img src={c.logo} alt={c.name} /> : c.name}</li>)}
            </ul>
          </div>
        </section>
      )}

      <section className="vt-section">
        <GlyphBackground />
        <div className="vt-wrap vt-narrow">
          <h2 className="vt-reveal">{t.faq.title}</h2>
          <div className="vt-faq">
            {t.faq.items.map(([q, a]) => (
              <details key={q}>
                <summary>{q}<span className="vt-plus" aria-hidden="true">+</span></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="vt-closing">
        <GlyphBackground />
        <div className="vt-wrap">
          <h2 className="vt-reveal"><span>{t.closing.a}</span> <span className="vt-h1-dim">{t.closing.b}</span></h2>
          <div className="vt-cta-row">
            <button className="vt-btn vt-btn-amber vt-big vt-shine" onClick={start}>{t.hero.cta}</button>
            <a className="vt-btn vt-btn-ghost vt-big" href={contactLink(t.hero.whatsappMessage)}>{t.hero.whatsapp}</a>
          </div>
        </div>
      </section>

      <footer className="vt-foot">
        <GlyphBackground />
        <div className="vt-wrap">
          <div className="vt-foot-about">
            <img src="/logo-blanc.svg" alt={BRAND} />
            <span>{t.foot.about}</span>
          </div>
          <div className="vt-foot-cols">
            <div>
              <strong>{t.foot.whatsapp}</strong>
              {CONTACT_PHONES.map((p) => <a key={p.number} href={`https://wa.me/${p.whatsapp}`}>{p.label} {p.number}</a>)}
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </div>
            <div>
              <strong>{t.foot.info}</strong>
              <a href="#/cgu">{t.foot.terms}</a>
              <a href="#/confidentialite">{t.foot.privacy}</a>
              <button className="vt-link" onClick={signIn}>{t.nav.signIn}</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function scrollTo(e: React.MouseEvent, id: string) {
  e.preventDefault(); // l'adresse (#/...) sert déjà à la navigation de l'application
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

function Check({ title, text }: { title: string; text: string }) {
  return (
    <li>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
      <div><strong>{title}</strong><span>{text}</span></div>
    </li>
  );
}

/* ---------- Les illustrations en glyphes des quatre temps ---------- */

const GLYPHS = [
  // Photographier : un viseur d'appareil sur un mur
  "┌─────────────────┐\n│ ·   ·   ·   ·   │\n│   ┌─────────┐   │\n│ · │ ░░▒▒░░  │ · │\n│   │ ░▒▓▓▒░  │   │\n│ · │ ░░▒▒░░  │ · │\n│   └─────────┘   │\n│ ·   ·  (◉)  ·   │\n└─────────────────┘",
  // Dicter : onde sonore animée (dessinée par le composant)
  "",
  // L'IA rédige : la note devient une liste classée (texte selon la langue, voir WRITE)
  "",
  // Envoyer : la bulle WhatsApp avec le PDF
  "┌─────────────────┐\n│ ━━━━━━━━━━━     │\n│ ━━━━━━━         │\n│ ┌─────────────┐ │\n│ │  PDF    ⬇   │ │\n│ └─────────────┘ │\n└──────────────╲──┘\n         ✓✓  14:32",
];

const BARS = "▁▂▃▄▅▆▇█";

/** Les mots dessinés dans les illustrations, dans la langue de la page. */
const GLYPH_WORDS: Record<Lang, { quote: string; write: string }> = {
  fr: {
    quote: " « fuite sous l'évier… »",
    write: "« fuite évier,\n  carreau cassé »\n        │\n        ▼\n ① Plomberie ▣▣▣\n ② Carrelage ▣\n   ⟶ avant le 28/12",
  },
  en: {
    quote: " “leak under the sink…”",
    write: "“sink leak,\n  cracked tile”\n        │\n        ▼\n ① Plumbing  ▣▣▣\n ② Tiling    ▣\n   ⟶ due 28/12",
  },
};

function Glyph({ kind, lang }: { kind: number; lang: Lang }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (kind !== 1 || reducedMotion()) return;
    const id = window.setInterval(() => setTick((n) => n + 1), 140);
    return () => clearInterval(id);
  }, [kind]);

  if (kind === 1) {
    const cols = 19;
    const line = Array.from({ length: cols }, (_, i) => {
      const v = Math.abs(Math.sin((i + tick) * 0.7) * Math.cos((i - tick) * 0.31));
      return BARS[Math.min(BARS.length - 1, Math.floor(v * BARS.length))];
    }).join("");
    return (
      <pre className="vt-glyph" aria-hidden="true">
        {"   ( ●  REC )\n\n"}
        <span className="vt-glyph-amber">{line}</span>
        {"\n" + "─".repeat(cols) + "\n\n" + GLYPH_WORDS[lang].quote}
      </pre>
    );
  }
  return <pre className="vt-glyph" aria-hidden="true">{kind === 2 ? GLYPH_WORDS[lang].write : GLYPHS[kind]}</pre>;
}

/* ---------- L'entonnoir d'une visite ---------- */

function Funnel({ lang }: { lang: Lang }) {
  const f = TEXTS[lang].funnel;
  const box = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(reducedMotion() ? 1 : 0);

  useEffect(() => {
    if (reducedMotion() || !box.current) return;
    let raf = 0;
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now();
      const run = (now: number) => {
        const k = Math.min(1, (now - t0) / 1400);
        setProgress(1 - Math.pow(1 - k, 3));
        if (k < 1) raf = requestAnimationFrame(run);
      };
      raf = requestAnimationFrame(run);
    }, { threshold: 0.35 });
    obs.observe(box.current);
    return () => { obs.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const max = Math.max(...f.steps.map(([n]) => n));
  return (
    <section className="vt-section">
      <GlyphBackground />
      <div className="vt-wrap">
        <div className="vt-head">
          <h2 className="vt-reveal">{f.title}</h2>
          <p className="vt-lead">{f.lead}</p>
        </div>
        <div className="vt-funnel" ref={box}>
          {f.steps.map(([n, label], i) => (
            <div key={label} className={`vt-funnel-step${i === f.steps.length - 1 ? " last" : ""}`}>
              <span className="vt-funnel-n">{Math.round(n * progress)}</span>
              <span className="vt-funnel-bar"><i style={{ width: `${(n / max) * 100 * progress}%` }} /></span>
              <span className="vt-funnel-label">{label}</span>
            </div>
          ))}
        </div>
        <p className="vt-small">{f.note}</p>
      </div>
    </section>
  );
}
