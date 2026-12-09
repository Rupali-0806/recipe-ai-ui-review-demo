// Plays Rai's lesson (lesson.ts) as a voice-over: beat by beat, one sentence
// at a time, with short pauses in between. While a beat plays, Rai points at
// part of the game and, for explanations, holds the game still; when the
// queue runs out Rai lets go, points at what to do next, and waits for the
// student — whose next move in the game brings the next beats.
import { dueBeats, focusedTarget, isFocusedExperiment, type Beat, type ExplorerState, type Target } from "./lesson";
import { TeacherVoice } from "./teacherVoice";
import type { AIModuleGuide } from "./types";

/** Pause between sentences, and a slightly longer one between beats — time for a child to take it in. */
const SENTENCE_GAP = 450;
const BEAT_GAP = 800;

export type RunnerView = {
  /** The sentence Rai is saying, or said last. */
  line: string;
  introCue?: number;
  introReplay?: number;
  introSession?: number;
  introDone?: boolean;
  /** What the generic intro film shows with this sentence (see IntroRole in lesson.ts). */
  introRole?: string;
  /** Focused experiments: what the game demonstrates with the sentence now being said; demoSeq changes per sentence. */
  demoCue?: string | null;
  demoSeq?: number;
  speaking: boolean;
  paused: boolean;
  /** Rai has finished and is waiting for the student to do something. */
  yourTurn: boolean;
  /** Rai is explaining and the game is held. */
  holding: boolean;
  blocked: boolean;
  muted: boolean;
  /** Narration pace: 1, 1.15 or 0.85. */
  pace: number;
};

export class LessonRunner {
  readonly voice: TeacherVoice;
  private queue: Beat[] = [];
  private seen = new Set<string>();
  private lineIndex = 0;
  private introReplay = 0;
  private demoSeq = 0;
  private running = false;
  /** run() was asked for while already running (e.g. Repeat cut a sentence short): go round again once it stops. */
  private again = false;
  private paused = false;
  private disposed = false;
  private state: ExplorerState | null = null;
  private last: Beat | null = null;
  private view: RunnerView = { line: "", speaking: false, paused: false, yourTurn: false, holding: false, blocked: false, muted: false, pace: 1 };

  constructor(
    private guide: AIModuleGuide,
    /** Tells the game what to point at and whether to hold its controls. */
    private point: (at: Target | null, lock: boolean, rows: number[]) => void,
    private onView: (v: RunnerView) => void,
  ) {
    this.voice = new TeacherVoice();
    this.voice.onChange = () => this.emit({});
    this.emit({});
  }

  /** The game moved on: queue whatever is newly due and play it. */
  update(state: ExplorerState) {
    if (isFocusedExperiment(state.id) && state.phase === "intro" && this.state && this.state.phase !== "intro") {
      this.voice.stop();
      this.queue = [];
      this.seen.clear();
      this.lineIndex = 0;
      this.last = null;
    }
    this.state = state;
    if (isFocusedExperiment(state.id) && state.phase !== "intro") this.emit({ introCue: undefined, introDone: false });
    for (const b of dueBeats(this.guide, state)) {
      if (this.seen.has(b.id)) continue;
      this.seen.add(b.id);
      this.queue.push(b);
      this.voice.prefetch(b.lines.slice(0, 1)); // the first sentence of each new step starts generating now
    }
    void this.run();
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    this.voice.stop();
    this.point(this.queue[0]?.at ?? this.last?.then ?? null, false, this.queue[0]?.rows ?? this.last?.rows ?? []);
    this.emit({ speaking: false });
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this.emit({});
    void this.run();
  }

  /** Say the current beat again from the start (or the last one, if Rai is waiting). */
  repeat() {
    const beat = this.queue[0] ?? this.last;
    if (!beat) return;
    if (isFocusedExperiment(this.state?.id) && this.state?.phase === "intro") this.introReplay++;
    this.voice.stop();
    if (this.queue[0] !== beat) this.queue.unshift(beat);
    this.lineIndex = 0;
    this.paused = false;
    void this.run();
  }

  /** Skip the rest of what Rai is explaining and go straight to the student's turn. */
  skip() {
    if (!this.queue.length) return;
    this.voice.stop();
    const final = this.queue[this.queue.length - 1];
    this.queue = [];
    this.lineIndex = 0;
    this.last = final;
    this.paused = false;
    this.idle(final.lines[final.lines.length - 1] ?? "");
  }

  setMuted(on: boolean) {
    const talking = this.view.speaking;
    this.voice.setMuted(on);
    if (talking) this.repeatLine(); // carry on with the same sentence, now aloud or silent
  }

  /** The next narration pace (1 → 1.15 → 0.85, like the lesson canvas's Pace button); the sentence carries on at it. */
  cyclePace() {
    const v = this.voice;
    v.pace = v.pace === 1 ? 1.15 : v.pace === 1.15 ? 0.85 : 1;
    if (this.view.speaking) this.repeatLine();
    else this.emit({});
  }

  /** From a tap after the browser blocked sound: say the current sentence again, out loud. */
  unblock() {
    this.voice.unblock();
    this.paused = false;
    void this.run();
  }

  dispose() {
    this.disposed = true;
    this.voice.stop();
    this.point(null, false, []);
  }

  private repeatLine() {
    this.voice.stop();
    void this.run();
  }

  private async run() {
    if (this.running) { this.again = true; return; }
    this.running = true;
    this.again = false;
    try {
      while (this.queue.length && !this.paused && !this.disposed && !this.voice.blocked) {
        const beat = this.queue[0];
        if (this.lineIndex === 0 && beat.valid && this.state && !beat.valid(this.state)) { this.queue.shift(); continue; }
        this.point(beat.at ?? this.last?.then ?? null, !!beat.lock, beat.rows ?? []);
        this.emit({ holding: !!beat.lock, yourTurn: false });
        let stopped = false;
        while (this.lineIndex < beat.lines.length) {
          const line = beat.lines[this.lineIndex];
          if (isFocusedExperiment(this.state?.id)) this.point(focusedTarget(line, beat.at) ?? "scene", true, beat.rows ?? []);
          this.voice.prefetch(beat.lines.slice(this.lineIndex + 1, this.lineIndex + 3).concat(this.lineIndex + 1 >= beat.lines.length ? this.queue[1]?.lines.slice(0, 1) ?? [] : []));
          const r = await this.voice.say(line, () => this.emit({ line, speaking: true,
            ...(beat.id.startsWith("intro-film-") ? { introCue: Number(beat.id.slice(11)), introRole: beat.role, introReplay: this.introReplay, introSession: this.state?.introSession, introDone: false } : {}),
            ...(beat.cues ? { demoCue: beat.cues[this.lineIndex] ?? null, demoSeq: ++this.demoSeq } : {}),
          }));
          if (r !== "done" || this.disposed) { stopped = true; break; }
          this.lineIndex++;
          if (this.lineIndex < beat.lines.length) await this.sleep(SENTENCE_GAP);
          if (this.paused || this.disposed) { stopped = true; break; }
        }
        this.emit({ speaking: false });
        if (stopped) break;
        this.queue.shift();
        this.lineIndex = 0;
        this.last = beat;
        if (this.queue.length) await this.sleep(BEAT_GAP);
      }
      if (!this.queue.length && !this.disposed && this.last) this.idle(this.view.line);
    } finally {
      this.running = false;
      if (this.again) { this.again = false; void this.run(); }
    }
  }

  /** Rai has said everything due: let go of the game and point at the student's next move. */
  private idle(line: string) {
    this.point(isFocusedExperiment(this.state?.id) ? null : this.last?.then ?? null, false, this.last?.rows ?? []);
    const introDone = isFocusedExperiment(this.state?.id) && this.state?.phase === "intro" && !!this.last?.id.startsWith("intro-film-");
    this.emit({ line, speaking: false, holding: introDone, yourTurn: !!this.last?.then,
      introDone, introSession: this.state?.introSession });
  }

  private sleep(ms: number) {
    return new Promise<void>((r) => window.setTimeout(r, ms));
  }

  private emit(patch: Partial<RunnerView>) {
    this.view = { ...this.view, ...patch, paused: this.paused, blocked: this.voice.blocked, muted: this.voice.muted, pace: this.voice.pace };
    this.onView(this.view);
  }
}
