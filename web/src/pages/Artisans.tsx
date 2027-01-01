import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { go } from "../lib/nav";
import { sync } from "../lib/store";
import { LOTS } from "../lib/types";
import { tr, trn } from "../lib/i18n";

interface Company { id: string; name: string; lot: string; contact_name: string; phone: string }
interface Outgoing { company_id: string; company: string; reserve_count: number; message: string; whatsapp_link: string | null }

/**
 * Artisans d'un chantier. Chaque défaut va à l'artisan du même corps de métier ;
 * « Préparer l'envoi » rédige pour chacun le message WhatsApp avec ses défauts et le lien de son PDF.
 */
export function Artisans({ projectId }: { projectId: string }) {
  const [name, setName] = useState("");
  const [companies, setCompanies] = useState<Company[]>([]);
  const [form, setForm] = useState({ name: "", lot: "plomberie", phone: "" });
  const [outgoing, setOutgoing] = useState<Outgoing[] | null>(null);
  const [error, setError] = useState("");
  const [upgrade, setUpgrade] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = await api<{ name: string; companies: Company[] }>(`/projects/${projectId}`);
      setName(p.name);
      setCompanies(p.companies);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 0 ? tr("Les artisans se gèrent avec une connexion.") : e instanceof Error ? e.message : tr("Chargement impossible"));
    }
  }, [projectId]);
  useEffect(() => {
    void sync().then(load); // le rapport doit exister sur le serveur
  }, [load]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setUpgrade(false);
    try {
      await action();
    } catch (e) {
      setUpgrade(e instanceof ApiError && e.status === 402);
      setError(e instanceof Error ? e.message : tr("Action impossible"));
    } finally {
      setBusy(false);
    }
  }

  const add = (e: FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await api(`/projects/${projectId}/companies`, { json: form });
      setForm({ name: "", lot: form.lot, phone: "" });
      setOutgoing(null);
      await load();
    });
  };

  const remove = (c: Company) => {
    if (!window.confirm(tr("Retirer {name} de ce chantier ? Ses défauts restent dans le rapport.", { name: c.name }))) return;
    void run(async () => {
      await api(`/companies/${c.id}`, { method: "DELETE" });
      setOutgoing(null);
      await load();
    });
  };

  const prepare = () =>
    run(async () => {
      await sync(); // les défauts saisis à l'instant doivent partir avec
      setOutgoing(await api<Outgoing[]>(`/projects/${projectId}/dispatch`, { json: { send: false } }));
    });

  return (
    <main>
      <header className="top">
        <button className="back" onClick={() => go(`/r/${projectId}`)} aria-label={tr("Retour")}>‹</button>
        <div className="grow"><h1>{tr("Artisans")}</h1><p className="muted">{name}</p></div>
      </header>

      {companies.length === 0 && !error && (
        <p className="empty">{tr("Ajoutez les artisans du chantier. Chacun recevra les défauts de son corps de métier.")}</p>
      )}
      <ul className="list">
        {companies.map((c) => (
          <li key={c.id} className="card item">
            <div className="grow">
              <strong>{c.name}</strong>
              <span className="muted">{LOTS[c.lot] ?? c.lot}, {c.phone || tr("sans numéro")}</span>
            </div>
            <button className="link danger" onClick={() => remove(c)} disabled={busy}>{tr("Retirer")}</button>
          </li>
        ))}
      </ul>

      {companies.length > 0 && <button className="btn primary big" onClick={() => void prepare()} disabled={busy}>{tr("Préparer l'envoi des défauts")}</button>}
      {error && (
        <p className="error">{error} {upgrade && <button className="inline" onClick={() => go("/compte")}>{tr("Voir les offres")}</button>}</p>
      )}

      {outgoing && (
        <div className="card stack">
          <h2>{tr("Messages prêts")}</h2>
          {outgoing.length === 0 && <p className="muted">{tr("Aucun défaut à corriger pour ces artisans. Vérifiez que le corps de métier de chaque défaut correspond.")}</p>}
          {outgoing.map((o) => (
            <div key={o.company_id} className="offer">
              <div className="row between"><strong>{o.company}</strong><span>{trn(o.reserve_count, "{n} défaut", "{n} défauts")}</span></div>
              <details><summary>{tr("Voir le message")}</summary><pre className="message">{o.message}</pre></details>
              {o.whatsapp_link
                ? <a className="btn primary" href={o.whatsapp_link} target="_blank" rel="noreferrer">{tr("Envoyer par WhatsApp")}</a>
                : <span className="muted small">{tr("Ajoutez son numéro pour l'envoyer par WhatsApp.")}</span>}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={add} className="card stack">
        <h2>{tr("Ajouter un artisan")}</h2>
        <label>{tr("Nom")}<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder={tr("Ex. Ets Plomberie Nkolo")} /></label>
        <label>
          {tr("Corps de métier")}
          <select value={form.lot} onChange={(e) => setForm({ ...form, lot: e.target.value })}>
            {Object.entries(LOTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>
          {tr("Numéro WhatsApp")}
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" placeholder={"237 6XX XX XX XX"} />
          <small className="muted">{tr("Avec l'indicatif du pays (237 pour le Cameroun).")}</small>
        </label>
        <button className="btn" disabled={busy}>{tr("Ajouter")}</button>
      </form>
    </main>
  );
}
