import { locale } from "./i18n";

/**
 * Dictée vocale gratuite : on utilise la reconnaissance vocale du téléphone (Chrome Android, Safari).
 * Si le navigateur ne la propose pas, le bouton micro n'apparaît pas et on tape la note.
 */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
}

const Ctor: (new () => Recognition) | undefined =
  (window as unknown as Record<string, new () => Recognition>).SpeechRecognition ??
  (window as unknown as Record<string, new () => Recognition>).webkitSpeechRecognition;

export const canDictate = !!Ctor;

/** Démarre l'écoute. Renvoie la fonction qui l'arrête. */
export function dictate(onText: (text: string) => void, onStop: () => void): () => void {
  if (!Ctor) return () => {};
  const rec = new Ctor();
  rec.lang = locale();
  rec.continuous = true;
  rec.interimResults = false;
  rec.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
    }
  };
  rec.onend = onStop;
  rec.onerror = onStop;
  rec.start();
  return () => rec.stop();
}

export interface Listening {
  /** Arrête l'écoute et attend la dernière phrase. */
  stop(): Promise<void>;
}

/**
 * Écoute longue, pour une visite entière. Le téléphone coupe la reconnaissance à chaque silence :
 * on la relance aussitôt. `onText` reçoit chaque phrase avec le moment où elle a commencé (ms).
 */
export function listen(on: { text(text: string, startedAt: number): void; partial(text: string): void; denied(reason: string): void }): Listening {
  let active = true;
  let done: () => void = () => {};
  const finished = new Promise<void>((r) => (done = r));
  let rec: Recognition;

  function start() {
    if (!Ctor) return done();
    rec = new Ctor();
    rec.lang = locale();
    // Chrome Android répète les phrases en mode continu : une phrase par écoute, puis on relance.
    rec.continuous = !/Android/i.test(navigator.userAgent);
    rec.interimResults = true;
    let startedAt = 0;
    rec.onresult = (e) => {
      startedAt ||= Date.now();
      let partial = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript.trim();
        if (!e.results[i].isFinal) partial += ` ${text}`;
        else if (text) {
          on.text(text, startedAt);
          startedAt = 0;
        }
      }
      on.partial(partial.trim());
    };
    rec.onerror = (e) => {
      // Silence ou coupure brève : on relance. Micro refusé ou pas de réseau : on prévient et on s'arrête.
      if (e.error && !["no-speech", "aborted"].includes(e.error)) {
        active = false;
        on.denied(e.error);
      }
    };
    rec.onend = () => {
      on.partial("");
      if (active) setTimeout(() => (active ? start() : done()), 150);
      else done();
    };
    rec.start();
  }
  start();
  return {
    stop() {
      active = false;
      try {
        rec?.stop();
      } catch {
        done();
      }
      return Promise.race([finished, new Promise<void>((r) => setTimeout(r, 1500))]);
    },
  };
}

export const canSpeak = "speechSynthesis" in window;

/** Lit un texte à voix haute avec la voix du téléphone (gratuit, sans réseau). */
export function speak(text: string, onEnd: () => void): void {
  speechSynthesis.cancel();
  // Phrase par phrase : Chrome coupe les lectures de plus de 15 secondes.
  const parts = text.match(/[^.!?]+[.!?]*/g) ?? [text];
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part.trim());
    u.lang = locale();
    if (i === parts.length - 1) u.onend = u.onerror = () => onEnd();
    speechSynthesis.speak(u);
  });
}

export const hush = () => canSpeak && speechSynthesis.cancel();
