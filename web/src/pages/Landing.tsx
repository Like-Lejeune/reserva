import { useEffect, useRef, useState } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "../vitrine.css";
import { api } from "../lib/api";
import { go } from "../lib/nav";
import { BRAND, CONTACT_EMAIL, CONTACT_PHONES, TRUSTED, contactLink } from "../lib/site";
import { fcfa, type Plan } from "../lib/types";
import { ChantierCanvas } from "./ChantierCanvas";
import { PLAN_EN, TEXTS, initialLang, rememberLang, type Lang } from "../lib/vitrine-i18n";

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
      <div className="vt-top vt-grid">
        <ChantierCanvas lang={lang} />
        <div className="vt-wrap">
          <nav className="vt-nav" aria-label={lang === "fr" ? "Menu principal" : "Main menu"}>
            <a href="#/" className="vt-brand"><img src="/logo-blanc.svg" alt={BRAND} /></a>
            <div className="vt-links">
              <a href="#comment" onClick={(e) => scrollTo(e, "comment")}>{t.nav.how}</a>
              <a href="#pour-qui" onClick={(e) => scrollTo(e, "pour-qui")}>{t.nav.who}</a>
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
              <h1>{t.hero.h1}</h1>
              <p>{t.hero.lead}</p>
              <div className="vt-cta-row">
                <button className="vt-btn vt-btn-amber vt-big vt-shine" onClick={start}>{t.hero.cta}</button>
                <span className="vt-note">{t.hero.note[0]}<br />{t.hero.note[1]}</span>
              </div>
            </div>
            <Demo lang={lang} />
          </header>
        </div>
      </div>

      <div className="vt-marquee" aria-hidden="true">
        <div className="vt-track">
          {[...t.trades, ...t.trades].map((trade, i) => (
            <span key={i}>{trade}<i /></span>
          ))}
        </div>
      </div>

      <div className="vt-promises">
        <div className="vt-wrap vt-cols">
          {t.promises.map(([title, text], i) => (
            <div key={title} className="vt-promise">
              <PromiseIcon kind={i} />
              <div><strong>{title}</strong><span>{text}</span></div>
            </div>
          ))}
        </div>
      </div>

      <section id="comment" className="vt-wrap vt-section">
        <h2 className="vt-reveal">{t.steps.title}</h2>
        <ol className="vt-steps">
          {t.steps.items.map(([title, text], i) => (
            <li key={title} className="vt-card vt-reveal vt-lift">
              <span className="vt-num">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="vt-wrap vt-section vt-ai">
        <div className="vt-ai-text">
          <h2 className="vt-reveal">{t.ai.title}</h2>
          <p className="vt-lead">{t.ai.lead}</p>
          <ul className="vt-checks">
            {t.ai.items.map(([title, text]) => (
              <li key={title}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
                <div><strong>{title}</strong><span>{text}</span></div>
              </li>
            ))}
          </ul>
        </div>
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
      </section>

      <section className="vt-after">
        <div className="vt-wrap vt-section">
          <h2 className="vt-reveal">{t.after.title}</h2>
          <div className="vt-cols vt-after-cols">
            {t.after.items.map(([title, text]) => (
              <div key={title} className="vt-reveal"><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section id="pour-qui" className="vt-wrap vt-section">
        <h2 className="vt-reveal">{t.who.title}</h2>
        <div className="vt-who">
          {t.who.items.map(([title, text]) => (
            <div key={title} className="vt-card vt-reveal vt-lift vt-topline"><h3>{title}</h3><p>{text}</p></div>
          ))}
        </div>
      </section>

      {plans.length > 0 && (
        <div className="vt-pricing">
          <section id="offres" className="vt-wrap vt-section">
            <h2 className="vt-reveal">{t.pricing.title}</h2>
            <p className="vt-lead">{t.pricing.lead}</p>
            <div className="vt-plans">
              {plans.map((p) => {
                const tr = lang === "en" ? PLAN_EN[p.key] : undefined;
                const label = tr?.label ?? p.label;
                const contact = p.key === "entreprise" ? contactLink(t.pricing.contactMessage) : "";
                return (
                  <article key={p.key} className={`vt-plan vt-reveal vt-lift${p.recommended ? " featured" : ""}`}>
                    <div className="vt-plan-head">
                      <h3>{label}</h3>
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
          </section>
        </div>
      )}

      {TRUSTED.length > 0 && (
        <section className="vt-wrap vt-section">
          <h2 className="vt-reveal">{t.trusted}</h2>
          <ul className="vt-trusted">
            {TRUSTED.map((c) => <li key={c.name}>{c.logo ? <img src={c.logo} alt={c.name} /> : c.name}</li>)}
          </ul>
        </section>
      )}

      <section className="vt-faq">
        <div className="vt-wrap vt-narrow vt-section">
          <h2 className="vt-reveal">{t.faq.title}</h2>
          <div>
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
        <div className="vt-wrap vt-section">
          <h2 className="vt-reveal">{t.closing}</h2>
          <button className="vt-btn vt-btn-navy vt-big vt-shine" onClick={start}>{t.hero.cta}</button>
        </div>
      </section>

      <footer className="vt-foot">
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

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** La démonstration du haut de page : une dictée devient trois défauts complets, en boucle. */
function Demo({ lang }: { lang: Lang }) {
  const d = TEXTS[lang].demo;
  const full = d.sentence.length;
  const [chars, setChars] = useState(full);
  const [shown, setShown] = useState(3);
  const [stamp, setStamp] = useState(true);
  const timers = useRef<number[]>([]);

  const stop = () => {
    timers.current.forEach((id) => { clearInterval(id); clearTimeout(id); });
    timers.current = [];
  };

  const play = () => {
    stop();
    if (reducedMotion()) {
      setChars(full); setShown(3); setStamp(true);
      return;
    }
    setChars(0); setShown(0); setStamp(false);
    let n = 0;
    const tick = window.setInterval(() => {
      n = Math.min(full, n + 2);
      setChars(n);
      if (n >= full) {
        clearInterval(tick);
        [1, 2, 3].forEach((k) => timers.current.push(window.setTimeout(() => setShown(k), 500 + k * 450)));
        timers.current.push(window.setTimeout(() => setStamp(true), 3200));
        timers.current.push(window.setTimeout(play, 9500)); // la démonstration tourne en boucle
      }
    }, 38);
    timers.current.push(tick);
  };

  useEffect(() => {
    play();
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const typing = chars < full;
  return (
    <div className="vt-demo-wrap">
      <div className="vt-glow" aria-hidden="true" />
      <div className="vt-float vt-float-wa" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" /></svg>{TEXTS[lang].hero.sent}
      </div>
      <div className="vt-float vt-float-amber" aria-hidden="true">{TEXTS[lang].hero.many}</div>
      <div className="vt-demo">
        <div className="vt-demo-head">
          <div><strong>{d.site}</strong><span>{d.report}</span></div>
          <button onClick={play}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4" /></svg>
            {d.replay}
          </button>
        </div>
        <div className="vt-bubble" aria-live="off">
          <span className="vt-bubble-label">
            {d.dictation}
            {typing && <span className="vt-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
          </span>
          {d.sentence.slice(0, chars)}
          {typing && <span className="vt-caret" />}
        </div>
        {!typing && shown < 3 && <span className="vt-muted">{d.writing}</span>}
        {d.defects.map((x, i) =>
          i < shown ? (
            <div key={x.title} className="vt-defect vt-pop">
              {i === 0 && stamp && <span className="vt-stamp">{d.fixed}</span>}
              <span className="vt-dot">{i + 1}</span>
              <div>
                <strong>{x.title}</strong>
                <div className="vt-chips">
                  <span>{x.lot}</span><span>{x.place}</span>
                  <span className={x.major ? "major" : ""}>{x.sev}</span>
                  <em>{d.due} {x.due}</em>
                </div>
                <small>{d.todo} {x.action}</small>
              </div>
            </div>
          ) : (
            <div key={x.title} className="vt-slot" aria-hidden="true"><i /><span><b /><b /></span></div>
          ),
        )}
        {stamp && (
          <div className="vt-progress"><div><i /></div>{d.progress}</div>
        )}
      </div>
    </div>
  );
}

function PromiseIcon({ kind }: { kind: number }) {
  const paths = [
    "M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 5.2-2.8M19 13a10 10 0 0 0-2-1.6M12 20h.01",
    "M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z",
    "M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  ];
  return <svg className="vt-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[kind]} /></svg>;
}
