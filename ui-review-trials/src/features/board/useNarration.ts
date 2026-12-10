// Plays a scene's beats one after another in the app's narration voice
// (Kokoro on the server: the same recorded audio for every student), moving
// the board along with them. While one beat plays the next ones are fetched,
// so there is no gap. With the voice off (or unavailable) each beat stays up
// for as long as it takes to read.
import { useCallback, useEffect, useRef, useState } from "react";
import { voiceClip } from "@/features/generated/registry";
import { stepsOf, type Beat, type BoardVisual } from "./types";

const MUTE_KEY = "rai:board-muted";

export function readingMs(text: string) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(2200, 900 + (words / 2.4) * 1000);
}

export type Narration = {
  /** The beat being said (or last said). */
  index: number;
  speaking: boolean;
  playing: boolean;
  /** Every beat of the scene has been said. */
  done: boolean;
  /** The browser won't play sound until the student taps. */
  blocked: boolean;
  muted: boolean;
  /** How far through the current sentence the voice is (0–1), for word-by-word subtitles. */
  progress: number;
  play: () => void;
  pause: () => void;
  replay: () => void;
  setMuted: (m: boolean) => void;
};

/** `sceneKey` changes when a new scene starts; `autoplay` starts it straight away. */
export function useNarration(beats: Beat[], sceneKey: string, { autoplay = true, onDone }: { autoplay?: boolean; onDone?: () => void } = {}): Narration {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [speaking, setSpeaking] = useState(false);
  const [done, setDone] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [progress, setProgress] = useState(0);
  const clock = useRef<{ start: number; dur: number } | null>(null);
  const [muted, setMutedState] = useState(() => { try { return localStorage.getItem(MUTE_KEY) === "1"; } catch { return false; } });
  const audio = useRef<HTMLAudioElement | null>(null);
  const timer = useRef<number | null>(null);
  const run = useRef(0);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const stop = useCallback(() => {
    run.current++;
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (audio.current) { audio.current.onended = null; audio.current.pause(); audio.current = null; }
    setSpeaking(false);
  }, []);

  // A new scene starts from its first beat.
  useEffect(() => {
    stop();
    setIndex(0);
    setDone(false);
    setPlaying(autoplay);
    beats.slice(0, 3).forEach((b) => voiceClip(b.say));
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  // Say the current beat, then move on.
  useEffect(() => {
    if (!playing || done || !beats.length) return;
    const my = ++run.current;
    const beat = beats[Math.min(index, beats.length - 1)];
    const next = () => {
      if (my !== run.current) return;
      setSpeaking(false);
      if (index < beats.length - 1) setIndex(index + 1);
      else { setDone(true); setPlaying(false); onDoneRef.current?.(); }
    };
    beats.slice(index + 1, index + 3).forEach((b) => voiceClip(b.say));
    setProgress(0);
    clock.current = null;
    const silent = () => {
      const dur = readingMs(beat.say);
      clock.current = { start: performance.now(), dur };
      setSpeaking(true);
      timer.current = window.setTimeout(next, dur);
    };
    if (muted) { silent(); return; }
    voiceClip(beat.say).then((url) => {
      if (my !== run.current) return;
      if (!url) { silent(); return; }
      const a = new Audio(url);
      audio.current = a;
      a.onplaying = () => my === run.current && setSpeaking(true);
      a.onended = () => window.setTimeout(next, 350);
      a.onerror = () => silent();
      a.play().then(() => setBlocked(false)).catch((e: unknown) => {
        if (my !== run.current) return;
        if (e instanceof DOMException && e.name === "NotAllowedError") { setBlocked(true); setPlaying(false); }
        else silent();
      });
    });
    return () => { if (my === run.current) stop(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, index, done, muted, sceneKey]);

  // While a sentence is being said, follow how far through it the voice is.
  useEffect(() => {
    if (!speaking) return;
    let raf = 0;
    const tick = () => {
      const a = audio.current;
      if (a && a.duration > 0 && Number.isFinite(a.duration)) setProgress(Math.min(1, a.currentTime / a.duration));
      else if (clock.current) setProgress(Math.min(1, (performance.now() - clock.current.start) / clock.current.dur));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [speaking]);

  const setMuted = useCallback((m: boolean) => {
    try { localStorage.setItem(MUTE_KEY, m ? "1" : "0"); } catch { /* private mode */ }
    setMutedState(m);
  }, []);

  return {
    index, speaking, playing, done, blocked, muted, setMuted, progress: speaking ? progress : done ? 1 : progress,
    play: () => { setBlocked(false); if (done) { setIndex(0); setDone(false); } setPlaying(true); },
    pause: () => { stop(); setPlaying(false); },
    replay: () => { stop(); setIndex(0); setDone(false); setPlaying(true); },
  };
}

/** Where the board stands at beat `index`: the last `step` and `hl` set so far.
 *  A scene whose beats never set `step` shows everything at once. The board is
 *  never empty (at least the first item shows; a "sort" already has its things
 *  waiting at step 0), never goes back, and an item in focus is always
 *  revealed. The server repairs content the same way (board.py). */
export function boardAt(beats: Beat[], index: number, visual: BoardVisual): { step: number; hl: number | null } {
  const total = stepsOf(visual), floor = visual.kind === "sort" ? 0 : 1;
  if (!beats.some((b) => b.step != null)) {
    let hl: number | null = null;
    for (let i = 0; i <= Math.min(index, beats.length - 1); i++) if (beats[i].hl !== undefined) hl = beats[i].hl ?? null;
    return { step: total, hl };
  }
  let step = Math.min(total, floor);
  let hl: number | null = null;
  for (let i = 0; i <= Math.min(index, beats.length - 1); i++) {
    if (beats[i].step != null) step = Math.max(step, Math.min(total, beats[i].step!));
    if (beats[i].hl !== undefined) hl = beats[i].hl ?? null;
  }
  // Scatter points all appear at step 1; other visuals reveal item i at step i + 1.
  if (hl != null) step = Math.max(step, Math.min(total, visual.kind === "scatter" ? 1 : hl + 1));
  return { step, hl };
}
