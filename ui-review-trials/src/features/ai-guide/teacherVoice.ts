// Rio's voice in the AI Explorer: one sentence at a time. The first choice is
// the app's narration voice (the server's TTS_VOICE, an Indian-English female
// Kokoro voice, served by /tts/speech so every student hears the same audio,
// and recorded ahead of time for every experiment); while one sentence plays
// the next ones are fetched, so there's no gap between them. If the voice
// service isn't reachable, Rio falls back to the best female voice the
// browser has, slowed down.
import { fetchKokoroSpeech } from "@/api/client";
import { toSpokenMath } from "@/lib/mathSpeech";

/** The browser fallback's rate (1 = normal). */
const BROWSER_RATE = 0.82;
const MUTE_KEY = "ai-explorer:rai-muted";

// Female voices first, best quality first. Names differ by OS and browser.
const FEMALE_VOICES = [
  /(Aria|Jenny|Ava|Emma|Michelle|Sonia|Libby|Neerja).*(Natural|Online)/i,
  /Samantha/i,
  /Google US English/i,
  /Google UK English Female/i,
  /Microsoft (Zira|Heera)/i,
  /\b(Allison|Ava|Susan|Karen|Moira|Tessa|Fiona|Victoria|Serena|Kate)\b/i,
  /female/i,
];
const MALE_VOICE = /\b(male|Daniel|Alex|Fred|David|Mark|Guy|Ryan|George|Thomas|Rishi|Aaron|Arthur|Gordon|Oliver)\b/i;

function pickFemaleVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices().filter((v) => /^en/i.test(v.lang)) ?? [];
  for (const re of FEMALE_VOICES) {
    const v = voices.find((x) => re.test(x.name) && !/\bmale\b/i.test(x.name.replace(/female/i, "")));
    if (v) return v;
  }
  return voices.find((v) => !MALE_VOICE.test(v.name)) ?? voices[0] ?? null;
}

/** How long a sentence takes to read at a child's pace — used to move on when the voice is muted. */
export function readingMs(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1800, 700 + (words / 2.2) * 1000);
}

/** "blocked": the browser wouldn't play sound yet — the lesson waits for a tap, then says it again. */
export type SayResult = "done" | "stopped" | "blocked";

export class TeacherVoice {
  muted: boolean;
  /** The browser refused to play sound until the student taps the page. */
  blocked = false;
  onChange: () => void = () => {};

  private kokoroOk = true;
  private cache = new Map<string, Promise<Blob | null>>();
  private prefetching = false;
  private audio: HTMLAudioElement | null = null;
  private finish: ((r: SayResult) => void) | null = null;
  private timer: number | null = null;
  private browserVoice: SpeechSynthesisVoice | null = null;
  private onStart: () => void = () => {};
  /** Narration pace (the lesson canvas's Pace button): 1 is normal. */
  pace = 1;

  constructor() {
    let muted = false;
    try { muted = localStorage.getItem(MUTE_KEY) === "on"; } catch { /* per-device preference only */ }
    this.muted = muted;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const load = () => { this.browserVoice = pickFemaleVoice(); };
      load();
      window.speechSynthesis.addEventListener("voiceschanged", load);
    }
  }

  setMuted(on: boolean) {
    this.muted = on;
    try { localStorage.setItem(MUTE_KEY, on ? "on" : "off"); } catch { /* per-device preference only */ }
    if (on) this.stop();
    this.onChange();
  }

  /** Start fetching sentences that are coming up, so they play without a pause. */
  prefetch(lines: string[]) {
    if (this.muted || !this.kokoroOk || this.prefetching) return;
    const next = lines.find((line) => !this.cache.has(line));
    if (!next) return;
    this.prefetching = true;
    void this.fetch(next).finally(() => { this.prefetching = false; });
  }

  private fetch(text: string) {
    let p = this.cache.get(text);
    if (!p) {
      const ctl = new AbortController();
      const t = window.setTimeout(() => ctl.abort(), 20000);
      p = fetchKokoroSpeech(text, { voice: "app", signal: ctl.signal })
        .finally(() => window.clearTimeout(t));
      p.then((b) => { if (!b) this.cache.delete(text); });
      this.cache.set(text, p);
    }
    return p;
  }

  /** Speak one sentence. Resolves when it has been said (or read, when muted), or "stopped" if stop() came first.
   *  `onStart` fires when the sound actually begins, so the subtitle appears with the voice, not before it. */
  say(text: string, onStart: () => void = () => {}): Promise<SayResult> {
    this.stop();
    this.onStart = onStart;
    return new Promise<SayResult>((resolve) => {
      let settled = false;
      this.finish = (r) => {
        if (settled) return;
        settled = true;
        this.finish = null;
        resolve(r);
      };
      if (this.muted) { onStart(); this.wait(readingMs(text) / this.pace); return; }
      void this.speak(text);
    });
  }

  private wait(ms: number) {
    this.timer = window.setTimeout(() => this.finish?.("done"), ms);
  }

  private async speak(text: string) {
    const mine = this.finish;
    if (this.kokoroOk) {
      const blob = await this.fetch(text);
      if (this.finish !== mine) return; // stopped while fetching
      if (blob) { this.playBlob(blob, text); return; }
      this.kokoroOk = false; // not reachable here: use the browser's voice from now on
    }
    this.speakInBrowser(text);
  }

  private playBlob(blob: Blob, text: string) {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.playbackRate = this.pace;
    this.audio = audio;
    const done = () => { URL.revokeObjectURL(url); if (this.audio === audio) this.audio = null; this.finish?.("done"); };
    audio.onended = done;
    audio.onerror = () => { URL.revokeObjectURL(url); this.speakInBrowser(text); };
    audio.play().then(() => { if (this.audio === audio) this.onStart(); if (this.blocked) { this.blocked = false; this.onChange(); } }).catch((e: unknown) => {
      if (e instanceof DOMException && e.name === "NotAllowedError") { URL.revokeObjectURL(url); this.audio = null; this.blocked = true; this.onChange(); this.finish?.("blocked"); }
      else done();
    });
  }

  private speakInBrowser(text: string) {
    if (!("speechSynthesis" in window)) { this.onStart(); this.wait(readingMs(text) / this.pace); return; }
    const u = new SpeechSynthesisUtterance(toSpokenMath(text));
    const voice = this.browserVoice ?? pickFemaleVoice();
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "en-US";
    u.rate = BROWSER_RATE * this.pace;
    u.pitch = 1.08;
    const mine = this.finish;
    u.onstart = () => { if (this.finish === mine) this.onStart(); };
    u.onend = () => { if (this.finish === mine) this.finish?.("done"); };
    u.onerror = (e) => {
      if (this.finish !== mine || e.error === "interrupted" || e.error === "canceled") return;
      if (e.error === "not-allowed") { this.blocked = true; this.onChange(); this.finish?.("blocked"); return; }
      this.onStart();
      this.wait(readingMs(text) / this.pace);
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  /** Stop talking now; a pending say() resolves "stopped". */
  stop() {
    if (this.timer) { window.clearTimeout(this.timer); this.timer = null; }
    if (this.audio) { this.audio.onended = null; this.audio.onerror = null; this.audio.pause(); this.audio = null; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    this.finish?.("stopped");
  }

  /** From a tap: sound is allowed now. */
  unblock() {
    this.blocked = false;
    this.onChange();
  }
}
