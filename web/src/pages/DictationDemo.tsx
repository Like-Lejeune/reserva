import { useEffect, useRef, useState } from "react";
import type { Lang } from "../lib/i18n";
import { TEXTS } from "../lib/vitrine-i18n";

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * La démonstration de ce que fait l'IA : une dictée devient trois défauts complets, en boucle.
 * Elle démarre quand on arrive dessus et s'arrête hors de l'écran. La place de chaque élément est
 * réservée d'avance : la carte garde la même hauteur et la page ne bouge pas pendant l'animation.
 */
export function DictationDemo({ lang }: { lang: Lang }) {
  const d = TEXTS[lang].demo;
  const full = d.sentence.length;
  const box = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const [chars, setChars] = useState(full);
  const [shown, setShown] = useState(3);
  const [stamp, setStamp] = useState(true);

  const stop = () => {
    timers.current.forEach((id) => { clearInterval(id); clearTimeout(id); });
    timers.current = [];
  };
  const finish = () => { setChars(full); setShown(3); setStamp(true); };

  const play = () => {
    stop();
    if (reducedMotion()) return finish();
    setChars(0); setShown(0); setStamp(false);
    let n = 0;
    const later = (f: () => void, ms: number) => timers.current.push(window.setTimeout(f, ms));
    const tick = window.setInterval(() => {
      n = Math.min(full, n + 2);
      setChars(n);
      if (n < full) return;
      clearInterval(tick);
      [1, 2, 3].forEach((k) => later(() => setShown(k), 500 + k * 450));
      later(() => setStamp(true), 3200);
      later(play, 9500);
    }, 38);
    timers.current.push(tick);
  };

  useEffect(() => {
    finish();
    if (!box.current || reducedMotion()) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.25 });
    io.observe(box.current);
    return () => { io.disconnect(); stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const typing = chars < full;
  return (
    <div className="vt-demo-wrap" ref={box}>
      <div className="vt-glow" aria-hidden="true" />
      <div className="vt-float vt-float-wa" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7" /></svg>{d.sent}
      </div>
      <div className="vt-float vt-float-amber" aria-hidden="true">{d.many}</div>
      <div className="vt-demo">
        <div className="vt-demo-head">
          <div><strong>{d.site}</strong><span>{d.report}</span></div>
          <button onClick={play}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4" /></svg>
            {d.replay}
          </button>
        </div>
        <div className="vt-bubble">
          <span className="vt-bubble-label">
            {d.dictation}
            {typing && <span className="vt-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
          </span>
          {/* la phrase entière, invisible, réserve la place ; ce qui est déjà dit s'écrit par-dessus */}
          <div className="vt-said">
            <span className="vt-unsaid" aria-hidden="true">{d.sentence}</span>
            <span>{d.sentence.slice(0, chars)}{typing && <span className="vt-caret" />}</span>
          </div>
        </div>
        <span className={`vt-writing${!typing && shown < 3 ? "" : " off"}`}>{d.writing}</span>
        {d.defects.map((x, i) => (
          <div key={x.title} className="vt-defect-box">
            {i >= shown && <div className="vt-slot" aria-hidden="true"><i /><span><b /><b /></span></div>}
            <div className={`vt-defect ${i < shown ? "vt-pop" : "off"}`}>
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
          </div>
        ))}
        <div className={`vt-progress${stamp ? "" : " off"}`}><div>{stamp && <i />}</div>{d.progress}</div>
      </div>
    </div>
  );
}
