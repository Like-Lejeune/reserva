import { useEffect, useRef, useState } from "react";
import { getSession } from "../lib/api";
import { back } from "../lib/nav";
import { PhotoView } from "../lib/PhotoView";
import { addPhoto, getDefect, listPhotos, saveDefect, useLive } from "../lib/store";
import { isDone, isLate, LOTS, SEVERITIES, shortDate, STATUS_LABELS, type Defect, type Severity } from "../lib/types";
import { tr } from "../lib/i18n";

/** Détail d'un défaut : le corriger (avec photo « après »), ou ajuster ce que l'IA a rempli. */
export function DefectPage({ defectId }: { defectId: string }) {
  const data = useLive(async () => ({ defect: await getDefect(defectId), photos: await listPhotos(defectId) }), [defectId]);
  const [form, setForm] = useState<Defect | null>(null);
  const [editing, setEditing] = useState(false);
  const after = useRef<HTMLInputElement>(null);
  const before = useRef<HTMLInputElement>(null);

  const defect = data?.defect;
  useEffect(() => {
    if (defect && !editing) setForm(defect);
  }, [defect, editing]);

  if (!data) return null;
  if (!defect || !form || defect.deleted)
    return (
      <main>
        <p className="empty">{tr("Défaut introuvable.")}</p>
        <button className="btn" onClick={() => back("/")}>{tr("Retour")}</button>
      </main>
    );

  const home = `/r/${defect.project_id}`;
  const avant = data.photos.filter((p) => p.kind === "photo_avant");
  const apres = data.photos.filter((p) => p.kind === "photo_apres");
  // Seul, ou ingénieur dans une équipe : « corrigé » est définitif. Technicien d'équipe : à vérifier.
  const role = getSession()?.user.role ?? "admin";
  const doneStatus = role === "technicien" ? "levee_declaree" : "levee";
  const waiting = defect.status === "levee_declaree";

  async function markFixed(file?: File) {
    if (!file || !defect) return;
    await addPhoto(defect.id, "photo_apres", file);
    await saveDefect({ ...defect, status: doneStatus });
  }

  async function saveEdit() {
    await saveDefect({ ...form!, needs_ai: false });
    setEditing(false);
  }

  async function remove() {
    if (!window.confirm(tr("Supprimer ce défaut du rapport ?"))) return;
    await saveDefect({ ...defect!, deleted: true });
    back(home);
  }

  const set = <K extends keyof Defect>(key: K, value: Defect[K]) => setForm({ ...form, [key]: value });

  return (
    <main>
      <header className="top">
        <button className="back" onClick={() => back(home)} aria-label={tr("Retour")}>‹</button>
        <div className="grow">
          <h1>{defect.number ? tr("Défaut n° {number}", { number: defect.number }) : tr("Défaut")}</h1>
          <span className={`chip s-${defect.status}`}>{STATUS_LABELS[defect.status]}</span>
        </div>
      </header>

      <div className="photos">
        <figure>
          {avant[0] ? <PhotoView photo={avant[0]} /> : <button className="ph add" onClick={() => before.current?.click()}>{tr("+ Photo")}</button>}
          <figcaption>{tr("Avant")}</figcaption>
        </figure>
        {apres[0] && (
          <figure>
            <PhotoView photo={apres[0]} />
            <figcaption>{tr("Après")}</figcaption>
          </figure>
        )}
      </div>
      <input ref={before} type="file" accept="image/*" capture="environment" hidden
             onChange={(e) => e.target.files?.[0] && void addPhoto(defect.id, "photo_avant", e.target.files[0])} />
      <input ref={after} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void markFixed(e.target.files?.[0])} />

      {editing ? (
        <div className="card stack">
          <label>
            {tr("Description")}
            <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </label>
          <label>
            {tr("Lieu")}
            <input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder={tr("Ex. Cuisine")} />
          </label>
          <label>
            {tr("Corps de métier")}
            <select value={form.lot} onChange={(e) => set("lot", e.target.value)}>
              {Object.entries(LOTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <div>
            {tr("Gravité")}
            <div className="seg">
              {(Object.keys(SEVERITIES) as Severity[]).map((s) => (
                <button key={s} className={form.severity === s ? "on" : ""} onClick={() => set("severity", s)}>{SEVERITIES[s]}</button>
              ))}
            </div>
          </div>
          <label>
            {tr("Travail à faire")}
            <textarea rows={2} value={form.action} onChange={(e) => set("action", e.target.value)} />
          </label>
          <label>
            {tr("À corriger avant le")}
            <input type="date" value={(form.due_date ?? "").slice(0, 10)} onChange={(e) => set("due_date", e.target.value || null)} />
          </label>
          <div className="row">
            <button className="btn" onClick={() => setEditing(false)}>{tr("Annuler")}</button>
            <button className="btn primary" onClick={saveEdit}>{tr("Enregistrer")}</button>
          </div>
        </div>
      ) : (
        <div className="card stack">
          <p className="desc">{defect.description || (defect.needs_photo_ai ? tr("Description en attente : l'IA lira la photo une fois envoyée") : tr("Sans description"))}</p>
          <dl>
            <dt>{tr("Corps de métier")}</dt><dd>{defect.needs_ai ? tr("Classement en attente de connexion") : LOTS[defect.lot] ?? defect.lot}</dd>
            {defect.location && (<><dt>{tr("Lieu")}</dt><dd>{defect.location}</dd></>)}
            <dt>{tr("Gravité")}</dt><dd>{SEVERITIES[defect.severity]}</dd>
            {defect.action && (<><dt>{tr("Travail à faire")}</dt><dd>{defect.action}</dd></>)}
            {defect.due_date && !isDone(defect.status) && (
              <><dt>{tr("À corriger avant le")}</dt><dd className={isLate(defect) ? "error" : ""}>{isLate(defect) ? tr("{date}, en retard", { date: shortDate(defect.due_date)! }) : shortDate(defect.due_date)}</dd></>
            )}
          </dl>
          <button className="btn" onClick={() => setEditing(true)}>{tr("Modifier")}</button>
        </div>
      )}

      {!editing && (
        <div className="stack">
          {isDone(defect.status) ? (
            <button className="btn" onClick={() => saveDefect({ ...defect, status: "ouverte" })}>{tr("Rouvrir : ce n'est pas corrigé")}</button>
          ) : waiting && role === "technicien" ? (
            <p className="muted">{tr("En attente de vérification par l'ingénieur.")}</p>
          ) : waiting ? (
            <>
              <button className="btn primary big" onClick={() => saveDefect({ ...defect, status: "levee" })}>{tr("✓ Valider la correction")}</button>
              <button className="btn" onClick={() => saveDefect({ ...defect, status: "refusee" })}>{tr("Refuser : à reprendre")}</button>
            </>
          ) : (
            <>
              <button className="btn primary big" onClick={() => after.current?.click()}>{tr("✓ C'est corrigé : prendre la photo")}</button>
              <p className="muted small">{tr("La photo « après » sert de preuve dans le rapport.")}</p>
            </>
          )}
          <button className="link danger" onClick={remove}>{tr("Supprimer ce défaut")}</button>
        </div>
      )}
    </main>
  );
}
