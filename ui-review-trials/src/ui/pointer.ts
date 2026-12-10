// Where the pointer is on the screen, shared by every Rio so she can look at it
// wherever it is (not only while it is over her). One set of window listeners
// for the whole app; touch counts too (a tap is where the finger is).
//
//   pointer.x / pointer.y — the last position in viewport pixels (null until it moves)
//   pointer.at            — when it last moved (performance.now())
//   onPointer(fn)         — call fn on each move (at most once a frame); returns unsubscribe
//   lookFrom(rect)        — direction from the centre of rect to the pointer, each axis in
//                           -1…1 (x right, y up), easing back to 0 when the pointer rests

type Listener = () => void;

export const pointer: { x: number | null; y: number | null; at: number } = { x: null, y: null, at: 0 };
const listeners = new Set<Listener>();
let started = false;
let queued = false;

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const move = (e: PointerEvent) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now();
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; listeners.forEach((f) => f()); });
  };
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", move, { passive: true });
}

export function onPointer(fn: Listener) {
  start();
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/** How long the pointer may rest before Rio slowly looks back to the front. */
const REST_MS = 6000;

export function lookFrom(rect: { left: number; top: number; width: number; height: number }) {
  start();
  if (pointer.x === null || pointer.y === null) return { x: 0, y: 0 };
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  // Distances are measured against roughly half the screen, so she turns fully
  // only for a pointer far away, and gently for one nearby.
  const sx = Math.max(240, window.innerWidth * 0.45);
  const sy = Math.max(200, window.innerHeight * 0.45);
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  const rest = performance.now() - pointer.at;
  const fade = rest < REST_MS ? 1 : Math.max(0, 1 - (rest - REST_MS) / 2500);
  return { x: clamp((pointer.x - cx) / sx) * fade, y: clamp((cy - pointer.y) / sy) * fade };
}
