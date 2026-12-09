// The MathLab and quiz guide's voice: the app's narration voice (recorded on
// the server, the same audio for every student), or the browser's built-in
// speech synthesis when asked for or when the voice service can't be reached,
// with maths turned into words a text-to-speech voice reads correctly
// ("3/5" -> "3 over 5", "−" -> "minus") — otherwise "3/5" is often read as a date.
import { useCallback, useEffect, useRef, useState } from "react";
import { voiceClip } from "@/features/generated/registry";

const PREFS = [
  /(Aria|Jenny|Ava|Emma|Michelle|Sonia|Libby|Neerja).*(Natural|Online)/i,
  /Natural|Premium|Enhanced/i,
  /Google UK English Female/i,
  /Google US English/i,
  /Samantha/i,
  /Microsoft (Zira|Heera)/i,
  /\b(Allison|Ava|Susan|Karen|Moira|Tessa|Fiona|Victoria|Serena|Kate)\b/i,
  /female/i,
];
const MALE_VOICE = /\b(male|Daniel|Alex|Fred|David|Mark|Guy|Ryan|George|Thomas|Rishi|Aaron|Arthur|Gordon|Oliver)\b/i;

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis?.getVoices().filter((v) => /^en/i.test(v.lang)) ?? [];
  for (const re of PREFS) {
    const v = voices.find((x) => re.test(x.name));
    if (v) return v;
  }
  return voices.find(v => !MALE_VOICE.test(v.name)) ?? voices[0] ?? null;
}

/** Rewrites maths notation into words for the speech engine. */
export function speakable(text: string) {
  return text
    .replace(/(\d+) (\d+)\/(\d+)/g, "$1 and $2 over $3")
    .replace(/(\d+)\/(\d+)/g, "$1 over $2")
    .replace(/−|(?<=\d)\s*-\s*(?=\d)/g, " minus ")
    .replace(/×/g, " times ")
    .replace(/÷/g, " divided by ")
    .replace(/≠/g, " is not equal to ")
    .replace(/≤/g, " is at most ")
    .replace(/</g, " is less than ")
    .replace(/>/g, " is greater than ")
    .replace(/=/g, " equals ")
    .replace(/°/g, " degrees")
    .replace(/→/g, ", then ")
    .replace(/\s+/g, " ")
    .trim();
}

const VOICE_KEY = "mathlab:voice";

/** Roughly how long a line takes to read, for moving on when the voice is off. */
function readingMs(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1500, 800 + (words / 2.6) * 1000);
}

type SayOptions = {
  /** Called once the lines have been spoken — or, with the voice off or
   *  blocked, once they've had time to be read — so a guide can move on by
   *  itself. Not called if something else is said first. */
  onEnd?: () => void;
};

/** Rai's voice: speaks a queue of lines in the background. `say` replaces
 *  whatever is being spoken. The line on screen (`caption`) updates even
 *  when the voice is off or unavailable, so the guide always works as text
 *  too. Browsers refuse to speak until the student has tapped the page;
 *  then `blocked` is true and `unblock()` (from a tap) replays the line. */
export function useGuideVoice({ appVoice = false }: { appVoice?: boolean } = {}) {
  // appVoice: speak with the app's recorded Kokoro voice (the same audio for
  // every student) instead of the browser's built-in voice.
  const supported = appVoice || (typeof window !== "undefined" && "speechSynthesis" in window);
  const audioRef = useRef<InstanceType<Window["DemoNarrationPlayer"]> | null>(null);
  const appVoiceRef = useRef(appVoice);
  appVoiceRef.current = appVoice;
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(VOICE_KEY) !== "off"; } catch { return true; }
  });
  const [caption, setCaption] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const tokenRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const lastRef = useRef<{ lines: string[]; opts: SayOptions }>({ lines: [], opts: {} });
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => { voiceRef.current = pickVoice(); };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => {
    const unlock = () => {
      if (!appVoiceRef.current || !enabledRef.current) return;
      audioRef.current ??= new window.DemoNarrationPlayer();
      audioRef.current.unlock();
    };
    document.addEventListener("click", unlock, true);
    return () => {
      document.removeEventListener("click", unlock, true);
      tokenRef.current++;
      audioRef.current?.stop();
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const clearTimer = () => { if (timerRef.current) { window.clearTimeout(timerRef.current); timerRef.current = null; } };

  const stop = useCallback(() => {
    tokenRef.current++;
    clearTimer();
    lastRef.current = { lines: [], opts: {} };
    audioRef.current?.stop();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const say = useCallback((lines: string[], opts: SayOptions = {}) => {
    const token = ++tokenRef.current;
    clearTimer();
    const queue = lines.filter(Boolean);
    audioRef.current?.stop();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    if (queue.length === 0) return;
    lastRef.current = { lines: queue, opts };
    setCaption(queue.join(" "));
    // Voice off, unavailable or not allowed yet: show the words and move on
    // after the time it takes to read them.
    let silent = false;
    const silently = () => {
      if (silent) return;
      silent = true;
      audioRef.current?.stop();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      setSpeaking(false);
      if (opts.onEnd) timerRef.current = window.setTimeout(() => { if (tokenRef.current === token) opts.onEnd!(); }, readingMs(queue.join(" ")));
    };
    if (!supported || !enabledRef.current) { silently(); return; }
    setSpeaking(true);
    const complete = () => {
      setBlocked(false);
      setSpeaking(false);
      opts.onEnd?.();
    };
    const speakInBrowser = (remaining: string[]) => {
      if (!("speechSynthesis" in window)) { silently(); return; }
      remaining.forEach((line, i) => {
        const u = new SpeechSynthesisUtterance(speakable(line));
        voiceRef.current ??= pickVoice();
        if (voiceRef.current) u.voice = voiceRef.current;
        u.lang = voiceRef.current?.lang ?? "en-IN";
        u.rate = 0.94;
        u.pitch = 1;
        u.volume = 0.9;
        u.onerror = (e) => {
          if (tokenRef.current !== token) return;
          if (e.error === "not-allowed") setBlocked(true);
          silently();
        };
        if (i === remaining.length - 1) u.onend = () => {
          if (tokenRef.current === token && !silent) complete();
        };
        window.speechSynthesis.speak(u);
      });
    };
    if (appVoiceRef.current && !(voiceRef.current ?? pickVoice())) {
      const audio = audioRef.current ??= new window.DemoNarrationPlayer();
      void (async () => {
        for (let i = 0; i < queue.length; i++) {
          const url = await voiceClip(speakable(queue[i]));
          if (tokenRef.current !== token || silent) return;
          if (!url) { speakInBrowser(queue.slice(i)); return; }
          try {
            if (!await audio.play(url)) return;
          } catch (e) {
            if (tokenRef.current !== token) return;
            if (e instanceof DOMException && e.name === "NotAllowedError") {
              setBlocked(true);
              silently();
            } else {
              speakInBrowser(queue.slice(i));
            }
            return;
          }
          if (tokenRef.current !== token) return;
        }
        complete();
      })();
      return;
    }
    speakInBrowser(queue);
  }, [supported]);

  /** From a tap: speak the current line again now that the browser allows it. */
  const unblock = useCallback(() => {
    setBlocked(false);
    const { lines, opts } = lastRef.current;
    if (lines.length) say(lines, opts);
  }, [say]);

  const toggle = useCallback(() => {
    setEnabled((on) => {
      const next = !on;
      try { localStorage.setItem(VOICE_KEY, next ? "on" : "off"); } catch { /* per-device preference only */ }
      return next;
    });
  }, []);
  // Switching the voice off mid-line finishes that line as text, so a guide
  // that moves on by itself doesn't stall; switching it on speaks the line.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    const { lines, opts } = lastRef.current;
    if (lines.length) say(lines, opts);
  }, [enabled, say]);

  return { supported, enabled, toggle, say, stop, caption, speaking, blocked, unblock };
}
