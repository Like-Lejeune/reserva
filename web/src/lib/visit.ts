/** Mode visite : ce qui est dit et photographié sur le chantier, puis rangé en remarques. */
import { api } from "./api";
import { trn, tr } from "./i18n";
import { LOTS, SEVERITIES, type Severity } from "./types";

/** Une phrase dite, avec son moment en secondes depuis le début de la visite. */
export interface Spoken { text: string; start: number; end: number }
export interface Shot { id: string; blob: Blob; at: number }
export interface Remark {
  key: string;
  location: string; lot: string; description: string; action: string; severity: Severity; due_in_days: number;
  transcript: string; start: number; end: number;
  /** Sans réseau : la phrase est gardée telle quelle, l'IA la classera à l'envoi. */
  needs_ai: boolean;
  photos: string[];
}
export interface VisitDraft {
  project_id: string;
  started_at: number;
  segments: Spoken[];
  shots: Shot[];
  /** Présent une fois la visite analysée : on reprend alors à la relecture. */
  remarks?: Remark[];
  ignored?: string[];
}

export const emptyRemark = (patch: Partial<Remark> = {}): Remark => ({
  key: crypto.randomUUID(), location: "", lot: "autre", description: "", action: "", severity: "mineure", due_in_days: 15,
  transcript: "", start: 0, end: 0, needs_ai: false, photos: [], ...patch,
});

/**
 * Chaque photo va à la remarque dite au même moment, sinon à la plus proche dans le temps :
 * on photographie souvent juste avant ou juste après avoir parlé. À égalité, la remarque déjà dite l'emporte.
 */
export function placeShots(remarks: Remark[], shots: Shot[]): Remark[] {
  // Rien n'a été dit : une remarque par photo.
  if (!remarks.length) return shots.map((s) => emptyRemark({ start: s.at, end: s.at, photos: [s.id] }));
  const out = remarks.map((r) => ({ ...r, photos: [...r.photos] }));
  for (const shot of shots) {
    let best = 0;
    let gap = Infinity;
    out.forEach((r, i) => {
      const d = shot.at < r.start ? r.start - shot.at : Math.max(0, shot.at - r.end);
      if (d < gap) (gap = d), (best = i);
    });
    out[best].photos.push(shot.id);
  }
  return out;
}

type Draft = Omit<Remark, "key" | "needs_ai" | "photos">;

/** L'IA sépare et rédige les remarques. Sans réseau, chaque phrase devient une remarque, classée plus tard. */
export async function analyzeVisit(v: VisitDraft): Promise<{ remarks: Remark[]; ignored: string[]; notice: string }> {
  if (!v.segments.length) return { remarks: placeShots([], v.shots), ignored: [], notice: "" };
  try {
    const res = await api<{ drafts: Draft[]; ignored: string[]; notice: string }>("/ai/visit", { json: { segments: v.segments } });
    return { remarks: placeShots(res.drafts.map((d) => emptyRemark(d)), v.shots), ignored: res.ignored, notice: res.notice };
  } catch {
    const raw = v.segments.map((s) => emptyRemark({ ...s, description: s.text, transcript: s.text, needs_ai: true }));
    return {
      remarks: placeShots(raw, v.shots), ignored: [],
      notice: tr("Analyse impossible pour le moment : vos phrases sont gardées telles quelles. L'IA les classera à l'envoi."),
    };
  }
}

/** Ce que l'assistant dit à voix haute : ce qu'il a compris, et ce qui manque. */
export function readAloudText(remarks: Remark[]): string {
  const lines = [remarks.length ? trn(remarks.length, "J'ai noté {n} remarque.", "J'ai noté {n} remarques.") : tr("Je n'ai noté aucune remarque.")];
  remarks.forEach((r, i) => {
    const parts = [tr("Remarque {n}.", { n: i + 1 })];
    if (r.location) parts.push(`${r.location}.`);
    parts.push(`${(r.description || tr("Photo sans commentaire")).replace(/[.\s]+$/, "")}.`);
    if (!r.needs_ai && r.description) {
      if (r.lot !== "autre") parts.push(`${LOTS[r.lot]}.`);
      if (r.severity !== "mineure") parts.push(`${SEVERITIES[r.severity]}.`);
    }
    lines.push(parts.join(" "));
  });
  const where = (test: (r: Remark) => boolean) => remarks.flatMap((r, i) => (test(r) ? [i + 1] : [])).join(", ");
  const noPlace = where((r) => !r.location && !r.needs_ai);
  const noPhoto = where((r) => !r.photos.length);
  if (noPlace) lines.push(tr("Il manque le lieu pour : {list}.", { list: noPlace }));
  if (noPhoto) lines.push(tr("Sans photo : {list}. Vous pouvez en ajouter.", { list: noPhoto }));
  return lines.join(" ");
}
