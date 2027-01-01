import { useEffect, useMemo, useRef, useState } from "react";
import { tr, trn } from "../lib/i18n";
import { go } from "../lib/nav";
import { canDictate, canSpeak, hush, listen, speak, type Listening } from "../lib/speech";
import { dropVisit, keepVisit, loadVisit, saveVisit, shrink } from "../lib/store";
import { LOTS, SEVERITIES, type Severity } from "../lib/types";
import { analyzeVisit, emptyRemark, readAloudText, type Remark, type Shot, type VisitDraft } from "../lib/visit";

type Step = "ready" | "live" | "thinking" | "review" | "saving";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Visite parlée. On démarre, on marche, on dit ce qui ne va pas ; les photos sont facultatives.
 * À la fin, l'IA sépare les remarques, y rattache les photos prises au même moment, et relit tout à voix haute.
 * Deux entrées : « Visite » (caméra ouverte) et « Voix » (voix seule, photos ajoutées ensuite si on veut).
 */
export function Visit({ projectId, withCamera }: { projectId: string; withCamera: boolean }) {
  const visit = useRef<VisitDraft>({ project_id: projectId, started_at: 0, segments: [], shots: [] });
  const [, redraw] = useState(0);
  const [step, setStep] = useState<Step>("ready");
  const [found, setFound] = useState(false); // une visite inachevée attend sur ce téléphone
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [typed, setTyped] = useState("");
  const [message, setMessage] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [flash, setFlash] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const mic = useRef<Listening | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const target = useRef<string | null>(null); // remarque qui attend la photo choisie
  const gone = useRef(false);

  const v = visit.current;
  const remarks = v.remarks ?? [];
  const now = () => (Date.now() - visit.current.started_at) / 1000;

  function update(patch: Partial<VisitDraft>) {
    visit.current = { ...visit.current, ...patch };
    void keepVisit(visit.current);
    redraw((n) => n + 1);
  }

  useEffect(() => {
    gone.current = false;
    void loadVisit(projectId).then((saved) => {
      if (!saved || gone.current) return;
      visit.current = saved;
      setFound(true);
    });
    return () => {
      gone.current = true;
      void mic.current?.stop();
      closeCamera();
      hush();
    };
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step !== "live") return;
    const t = setInterval(() => setSeconds(now()), 500);
    // L'écran reste allumé pendant la visite, quand le téléphone le permet.
    let lock: { release(): Promise<void> } | undefined;
    void (navigator as unknown as { wakeLock?: { request(k: "screen"): Promise<typeof lock> } }).wakeLock
      ?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
      clearInterval(t);
      void lock?.release().catch(() => {});
    };
  }, [step]);

  // La vidéo n'existe à l'écran qu'une fois la visite démarrée : on y branche alors la caméra.
  useEffect(() => {
    if (step === "live" && cameraOn && video.current) video.current.srcObject = stream.current;
  }, [step, cameraOn]);

  function closeCamera() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }

  async function openCamera() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } });
      if (gone.current) return s.getTracks().forEach((t) => t.stop());
      stream.current = s;
      setCameraOn(true);
    } catch {
      setCameraOn(false); // refusée ou absente : le bouton photo ouvre l'appareil du téléphone
    }
  }

  function startMic() {
    if (!canDictate) return;
    hush();
    setListening(true);
    setMessage("");
    mic.current = listen({
      text: (text, startedAt) => {
        const start = Math.max(0, (startedAt - visit.current.started_at) / 1000);
        update({ segments: [...visit.current.segments, { text, start, end: now() }] });
      },
      partial: setPartial,
      denied: (reason) => {
        setListening(false);
        setMessage(
          reason === "network"
            ? tr("La dictée a besoin du réseau sur ce téléphone. Écrivez vos remarques en attendant.")
            : tr("Le micro n'est pas autorisé. Autorisez-le dans le navigateur, ou écrivez vos remarques."),
        );
      },
    });
  }

  async function pauseMic() {
    await mic.current?.stop();
    mic.current = null;
    setListening(false);
    setPartial("");
  }

  async function begin(fresh: boolean) {
    if (fresh) {
      visit.current = { project_id: projectId, started_at: Date.now(), segments: [], shots: [] };
    } else if (visit.current.remarks) return setStep("review");
    setFound(false);
    if (withCamera) await openCamera();
    if (gone.current) return;
    setStep("live");
    startMic();
  }

  function addTyped() {
    const text = typed.trim();
    if (!text) return;
    update({ segments: [...v.segments, { text, start: now(), end: now() }] });
    setTyped("");
  }

  async function keepShot(file: Blob) {
    const shot: Shot = { id: crypto.randomUUID(), at: now(), blob: await shrink(file) };
    const key = target.current;
    target.current = null;
    const current = visit.current;
    update({
      shots: [...current.shots, shot],
      remarks: key ? current.remarks?.map((r) => (r.key === key ? { ...r, photos: [...r.photos, shot.id] } : r)) : current.remarks,
    });
  }

  function shoot() {
    const el = video.current;
    if (!cameraOn || !el?.videoWidth) return picker.current?.click();
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext("2d")!.drawImage(el, 0, 0);
    canvas.toBlob((b) => b && void keepShot(b), "image/jpeg", 0.9);
    navigator.vibrate?.(40);
    setFlash(true);
    setTimeout(() => setFlash(false), 160);
  }

  async function finish() {
    setStep("thinking");
    await pauseMic();
    closeCamera();
    setCameraOn(false);
    const { remarks, ignored, notice } = await analyzeVisit(visit.current);
    if (gone.current) return;
    update({ remarks, ignored });
    setMessage(notice);
    setStep("review");
    if (remarks.length) aloud(remarks);
  }

  function aloud(list: Remark[]) {
    if (!canSpeak) return;
    setSpeaking(true);
    speak(readAloudText(list), () => setSpeaking(false));
  }

  const patch = (key: string, p: Partial<Remark>) => update({ remarks: remarks.map((r) => (r.key === key ? { ...r, ...p } : r)) });

  /** Déplace une photo vers une autre remarque ; « nouvelle » en crée une ; « retirer » l'enlève. */
  function move(shotId: string, to: string) {
    let list = remarks.map((r) => ({ ...r, photos: r.photos.filter((id) => id !== shotId) }));
    if (to === "new") list = [...list, emptyRemark({ photos: [shotId] })];
    else if (to !== "none") list = list.map((r) => (r.key === to ? { ...r, photos: [...r.photos, shotId] } : r));
    update({ remarks: list });
  }

  async function save() {
    setStep("saving");
    hush();
    await saveVisit(projectId, remarks.filter((r) => r.description.trim() || r.photos.length), visit.current.shots);
    go(`/r/${projectId}`);
  }

  async function discard() {
    if (!window.confirm(tr("Effacer cette visite ? Les remarques et les photos non enregistrées seront perdues."))) return;
    hush();
    await mic.current?.stop();
    await dropVisit(projectId);
    go(`/r/${projectId}`);
  }

  const filePicker = (
    <input ref={picker} type="file" accept="image/*" capture="environment" hidden
           onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void keepShot(f); }} />
  );
  const title = withCamera ? tr("Visite") : tr("Voix");

  if (step === "live") {
    return (
      <main className={`visit-live ${withCamera ? "cam" : ""}`}>
        {filePicker}
        <header className="visit-top">
          <span className={`dot ${listening ? "on" : ""}`} />
          <strong>{listening ? tr("Je vous écoute") : tr("Micro en pause")}</strong>
          <span className="grow" />
          <span>{clock(seconds)}</span>
        </header>
        {withCamera && cameraOn && (
          <div className="visit-video">
            <video ref={video} autoPlay playsInline muted />
            {flash && <div className="flash" />}
          </div>
        )}
        {message && <p className="error">{message}</p>}
        <div className="visit-said" aria-live="polite">
          {v.segments.length === 0 && !partial && (
            <p className="muted">{tr("Dites la pièce, puis ce qui ne va pas. Par exemple : « Cuisine. Fuite sous l'évier. Carreau cassé près de la porte. »")}</p>
          )}
          {v.segments.slice(-4).map((s, i) => <p key={`${s.start}-${i}`}><small>{clock(s.start)}</small> {s.text}</p>)}
          {partial && <p className="muted">{partial}…</p>}
        </div>
        <form className="row visit-type" onSubmit={(e) => { e.preventDefault(); addTyped(); }}>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={tr("Ou écrivez une remarque")} aria-label={tr("Ou écrivez une remarque")} />
          {typed.trim() && <button className="btn">{tr("Ajouter")}</button>}
        </form>
        <div className="visit-actions">
          {canDictate && (
            <button className="btn" onClick={() => (listening ? void pauseMic() : startMic())}>{listening ? tr("Pause") : tr("Reprendre")}</button>
          )}
          <button className="shutter" onClick={shoot} aria-label={tr("Prendre une photo")}><span>📷</span>{v.shots.length > 0 && <b>{v.shots.length}</b>}</button>
          <button className="btn primary" onClick={() => void finish()} disabled={!v.segments.length && !v.shots.length && !partial}>{tr("Terminer")}</button>
        </div>
      </main>
    );
  }

  return (
    <main>
      {filePicker}
      <header className="top">
        <button className="back" onClick={() => go(`/r/${projectId}`)} aria-label={tr("Retour")}>‹</button>
        <h1>{step === "review" || step === "saving" ? tr("Relire la visite") : title}</h1>
      </header>

      {step === "ready" && (
        <div className="stack">
          {found && (
            <div className="card stack">
              <strong>{tr("Une visite n'est pas terminée")}</strong>
              <span className="muted">{tr("{phrases} phrase(s) et {photos} photo(s) sont gardées sur ce téléphone.", { phrases: v.segments.length, photos: v.shots.length })}</span>
              <button className="btn primary" onClick={() => void begin(false)}>{tr("La reprendre")}</button>
              <button className="link danger" onClick={() => void discard()}>{tr("L'effacer")}</button>
            </div>
          )}
          {!found && (
            <>
              <ol className="card visit-how">
                <li>{withCamera ? tr("Marchez et dites la pièce, puis ce qui ne va pas.") : tr("Dites la pièce, puis ce qui ne va pas.")}</li>
                <li>{withCamera ? tr("Prenez une photo quand vous voulez : elle sera jointe à la remarque du moment.") : tr("Parlez aussi longtemps que vous voulez, sans rien toucher.")}</li>
                <li>{tr("À la fin, l'IA sépare vos remarques et vous les relit. Vous corrigez et ajoutez des photos si besoin.")}</li>
              </ol>
              {!canDictate && <p className="error">{tr("Ce navigateur ne propose pas la dictée : vous pourrez écrire vos remarques. Utilisez Chrome pour parler.")}</p>}
              <button className="btn primary big" onClick={() => void begin(true)}>{withCamera ? tr("Démarrer la visite") : tr("Commencer à parler")}</button>
            </>
          )}
        </div>
      )}

      {step === "thinking" && <p className="empty" role="status">{tr("L'IA analyse votre visite…")}</p>}

      {(step === "review" || step === "saving") && (
        <>
          <div className="row between">
            <strong>{trn(remarks.length, "{n} remarque", "{n} remarques")}</strong>
            {canSpeak && remarks.length > 0 && (
              <button className="btn" onClick={() => (speaking ? (hush(), setSpeaking(false)) : aloud(remarks))}>{speaking ? tr("■ Arrêter la lecture") : tr("🔊 Écouter")}</button>
            )}
          </div>
          {message && <p className="muted small">{message}</p>}
          {remarks.length === 0 && <p className="empty">{tr("Aucun défaut reconnu dans cette visite.")}</p>}
          <ul className="list">
            {remarks.map((r, i) => (
              <li key={r.key} className="card stack">
                <div className="row between">
                  <strong>{tr("Remarque {n}", { n: i + 1 })}</strong>
                  <button className="link danger" onClick={() => update({ remarks: remarks.filter((x) => x.key !== r.key) })}>{tr("Retirer")}</button>
                </div>
                <div className="visit-shots">
                  {r.photos.map((id) => {
                    const shot = v.shots.find((s) => s.id === id);
                    return shot && (
                      <figure key={id}>
                        <ShotView shot={shot} />
                        <select value={r.key} onChange={(e) => move(id, e.target.value)} aria-label={tr("Déplacer la photo")}>
                          {remarks.map((x, k) => <option key={x.key} value={x.key}>{tr("Remarque {n}", { n: k + 1 })}</option>)}
                          <option value="new">{tr("Nouvelle remarque")}</option>
                          <option value="none">{tr("Enlever la photo")}</option>
                        </select>
                      </figure>
                    );
                  })}
                  <button className="add" onClick={() => { target.current = r.key; picker.current?.click(); }}>{tr("+ Photo")}</button>
                </div>
                <label>{tr("Description")}
                  <textarea rows={2} value={r.description} onChange={(e) => patch(r.key, { description: e.target.value })}
                            placeholder={r.photos.length ? tr("Sans texte, l'IA lira la photo") : ""} />
                </label>
                <label>{tr("Lieu")}
                  <input value={r.location} onChange={(e) => patch(r.key, { location: e.target.value })} placeholder={tr("Ex. Cuisine")} />
                </label>
                {r.needs_ai ? <p className="muted small">{tr("Classement en attente de connexion")}</p> : (
                  <>
                    <div className="row">
                      <label>{tr("Corps de métier")}
                        <select value={r.lot} onChange={(e) => patch(r.key, { lot: e.target.value })}>
                          {Object.entries(LOTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                        </select>
                      </label>
                      <label>{tr("Gravité")}
                        <select value={r.severity} onChange={(e) => patch(r.key, { severity: e.target.value as Severity })}>
                          {Object.entries(SEVERITIES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                        </select>
                      </label>
                    </div>
                    {r.action && <p className="muted small">{tr("Travail à faire")} : {r.action}</p>}
                  </>
                )}
              </li>
            ))}
          </ul>

          {!!v.ignored?.length && (
            <div className="card stack">
              <strong>{tr("Phrases non retenues")}</strong>
              {v.ignored.map((text, i) => (
                <div key={i} className="row between">
                  <span className="grow muted">{text}</span>
                  <button className="link" onClick={() => update({
                    remarks: [...remarks, emptyRemark({ description: text, transcript: text, needs_ai: true })],
                    ignored: v.ignored!.filter((_, k) => k !== i),
                  })}>{tr("Ajouter")}</button>
                </div>
              ))}
            </div>
          )}

          <div className="stack">
            <button className="btn primary big" disabled={step === "saving" || remarks.length === 0} onClick={() => void save()}>{trn(remarks.length, "Enregistrer {n} remarque", "Enregistrer {n} remarques")}</button>
            <button className="btn" disabled={step === "saving"} onClick={() => update({ remarks: [...remarks, emptyRemark()] })}>{tr("+ Ajouter une remarque")}</button>
            <button className="link danger" disabled={step === "saving"} onClick={() => void discard()}>{tr("Effacer la visite")}</button>
          </div>
        </>
      )}
    </main>
  );
}

function ShotView({ shot }: { shot: Shot }) {
  const url = useMemo(() => URL.createObjectURL(shot.blob), [shot.blob]);
  return <img src={url} alt="" />;
}
