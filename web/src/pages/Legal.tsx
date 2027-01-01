import { GlyphBackground } from "./GlyphBackground";
import { go } from "../lib/nav";
import { LangSwitch, tr, useLang } from "../lib/i18n";
import { PRIVACY, TERMS } from "../lib/legal-textes";
import { BRAND, LEGAL_DRAFT } from "../lib/site";

export function Legal({ doc }: { doc: "cgu" | "confidentialite" }) {
  const terms = doc === "cgu";
  const lang = useLang();
  const sections = terms ? TERMS[lang] : PRIVACY[lang];
  return (
    <div className="site">
      <GlyphBackground fixed />
      <nav className="site-nav">
        <a href="#/" className="brand"><img src="/logo.svg" alt={BRAND} className="wordmark" /></a>
        <div className="site-links">
          <button className="link" onClick={() => go(terms ? "/confidentialite" : "/cgu")}>{terms ? tr("Confidentialité") : tr("Conditions d'utilisation")}</button>
          <LangSwitch />
        </div>
      </nav>
      <article className="legal">
        <h1>{terms ? tr("Conditions d'utilisation") : tr("Politique de confidentialité")}</h1>
        {LEGAL_DRAFT && (
          <p className="notice">
            {tr("Modèle provisoire. Ce texte doit être complété et relu par un juriste avant l'ouverture du service au public.")}
          </p>
        )}
        {sections.map(([title, paragraphs], i) => (
          <section key={title}>
            <h2>{i + 1}. {title}</h2>
            {paragraphs.map((p) => <p key={p}>{p}</p>)}
          </section>
        ))}
      </article>
    </div>
  );
}
