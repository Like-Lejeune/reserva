/**
 * Français et anglais, dans toute l'application.
 *
 * Le texte français écrit dans le code sert de clé : `tr("Mes rapports")` rend « My reports » en anglais
 * (dictionnaire : i18n-en.ts). Les valeurs se glissent entre accolades : `tr("Bonjour {name}", { name })`.
 * Un texte sans traduction s'affiche en français ; `npm run langues` (lancé par le build) le signale avant.
 */
import { useSyncExternalStore } from "react";
import { EN } from "./i18n-en";

export type Lang = "fr" | "en";
type Values = Record<string, string | number>;

const KEY = "reserva.lang";
const listeners = new Set<() => void>();

/** Choix mémorisé, sinon langue du téléphone ou du navigateur. */
function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "fr" || saved === "en") return saved;
  } catch {
    /* stockage indisponible : on suit le navigateur */
  }
  return (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
}

let current: Lang = initialLang();
document.documentElement.lang = current;

export const currentLang = () => current;
/** Pour les dates, les nombres et la dictée vocale. */
export const locale = () => (current === "en" ? "en-GB" : "fr-FR");

export function setLang(lang: Lang): void {
  current = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* sans importance */
  }
  document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

export const useLang = (): Lang =>
  useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), currentLang);

export function tr(text: string, values?: Values): string {
  const out = current === "en" ? EN[text] ?? text : text;
  return values ? out.replace(/\{(\w+)\}/g, (all, name: string) => String(values[name] ?? all)) : out;
}

/** Singulier ou pluriel. En français, zéro est au singulier ; en anglais, au pluriel. */
export const trn = (n: number, one: string, many: string, values?: Values) =>
  tr(n === 1 || (n === 0 && current === "fr") ? one : many, { n, ...values });

/** Table de libellés (corps de métier, statuts…) toujours lue dans la langue du moment. */
export const labels = <T extends Record<string, string>>(table: T): T =>
  new Proxy(table, { get: (t, key) => (typeof key === "string" && key in t ? tr(t[key]) : Reflect.get(t, key)) });

/** Le bouton FR | EN. */
export function LangSwitch({ className = "lang-switch" }: { className?: string }) {
  const lang = useLang();
  return (
    <div className={className} role="group" aria-label="Langue / Language">
      {(["fr", "en"] as Lang[]).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}
