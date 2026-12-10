// The sign-in page's 3D scene: the Rai school campus (ported from the Recipe AI
// pitch site's SchoolScene) as an architect's study model, with a small Rio
// hovering over the plaza as the students' guide.
//
// Each building is one step of the learning journey: Curiosity the library,
// Computational Thinking the lab block, AI Foundations the classroom wing,
// Future-ready the entrance hall. The steps take turns: that building's glass
// lights in its colour, a marker glides to its roof, and a label follows it.
//
// Colours: white walls and slabs (the architect's-model look) with dark glass
// and timber fins, dark green lawns and trees, on a soft grey-lavender plinth.
// The sign-in page draws a grid behind it so the white model stands out.
//
// Built from boxes and a few shapes merged into a handful of meshes, so there
// are no models to download. Plain three.js only (no drei): the room light Rio
// already uses, three's RoundedBoxGeometry for the plinth, real shadows and no
// blurred contact shadow. The campus turns gently and towards the pointer; Rio
// looks at it. Rendering pauses while the scene is off screen.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { motion } from "framer-motion";
import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lookFrom } from "@/ui/pointer";
import { StudioEnvironment, type RioMood } from "./Rio3D";
import { GumCharacter } from "./RioVariants";

export const JOURNEY_COLORS = ["#EF8A92", "#4FAF80", "#5B6EE8", "#9A86E6"];

const C = {
  plinth: "#E9EBF5", path: "#FFFFFF", grass: "#3E8A57", frame: "#FAFAFC", mullion: "#E6E9F1",
  glass: "#46527C", timber: "#D6BB97", solar: "#2C3762", track: "#E9A79C", field: "#4C9A64",
  crown: "#245F3B", crownLight: "#2F7549", trunk: "#6E5338",
};

// Where each step's marker stands: on the roof of its building.
const ZONES: { color: string; at: [number, number, number] }[] = [
  { color: JOURNEY_COLORS[0], at: [-1.45, 0.6, -0.35] }, // Curiosity — the library
  { color: JOURNEY_COLORS[1], at: [1.15, 1.76, -1.1] }, // Computational Thinking — the lab block
  { color: JOURNEY_COLORS[2], at: [-1.5, 0.92, -1.6] }, // AI Foundations — the classroom wing
  { color: JOURNEY_COLORS[3], at: [-0.15, 0.92, -0.75] }, // Future-ready — the entrance hall
];

const FH = 0.42; // storey height
const TX = 1.05, TZ = 1.25; // the running track's centre
const HALF = 2.3; // half the plinth's width and depth

/** The roofs the bubble-gum Rio hops between (x, roof top, z): the library's green roof, the entrance hall's canopy,
 *  the lab block, back to the canopy, the classroom wing, and round again (clear of the step beacons). */
const ROOFS: [number, number, number][] = [
  [-1.8, 0.585, -0.1], [-0.6, 0.9, -0.2], [0.85, 1.74, -0.45], [0.25, 0.9, -0.25], [-1.9, 0.9, -1.6],
];
const RIO_SCALE = 0.17;
/** How far the gum's base sits below its centre, so it stands on the roof rather than in it. */
const RIO_FOOT = 0.62 * RIO_SCALE;

// ── Geometry helpers ─────────────────────────────────────────────────────────

type V3 = [number, number, number];
type Box = { p: V3; s: V3; r?: V3 };
const box = (p: V3, s: V3, r?: V3): Box => ({ p, s, r });

function merge(parts: THREE.BufferGeometry[]) {
  const g = mergeGeometries(parts)!;
  parts.forEach((x) => x.dispose());
  return g;
}

function boxes(list: Box[]) {
  return merge(list.map(({ p, s, r }) => {
    const g = new THREE.BoxGeometry(s[0], s[1], s[2]);
    if (r) g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);
    return g.translate(p[0], p[1], p[2]);
  }));
}

/** A stadium (a rectangle with round ends), long along x, centred on the origin. */
function stadium(w: number, h: number) {
  const r = h / 2, l = (w - h) / 2, s = new THREE.Shape();
  s.moveTo(-l, -r); s.lineTo(l, -r);
  s.absarc(l, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-l, r);
  s.absarc(-l, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return s;
}

/** A point u (0–1) of the way round a stadium lane, on the ground plane. */
function lane(u: number, w: number, h: number): [number, number] {
  const r = h / 2, L = w - h, per = 2 * L + 2 * Math.PI * r;
  let d = (((u % 1) + 1) % 1) * per;
  if (d < L) return [-L / 2 + d, r];
  d -= L;
  if (d < Math.PI * r) { const a = Math.PI / 2 - d / r; return [L / 2 + r * Math.cos(a), r * Math.sin(a)]; }
  d -= Math.PI * r;
  if (d < L) return [L / 2 - d, -r];
  d -= L;
  const a = -Math.PI / 2 - d / r;
  return [-L / 2 + r * Math.cos(a), r * Math.sin(a)];
}

function flat(shape: THREE.Shape, x: number, y: number, z: number) {
  return new THREE.ShapeGeometry(shape, 24).rotateX(-Math.PI / 2).translate(x, y, z);
}

// ── The buildings ────────────────────────────────────────────────────────────

type Spec = {
  x: number; z: number; w: number; d: number; floors: number; fh?: number;
  /** Solid end walls instead of glazing on the short sides. */
  ends?: boolean;
  /** Vertical timber fins across the front. */
  fins?: boolean;
  /** Mullion spacing. */
  step?: number;
  /** A horizontal glazing bar halfway up (tall single storeys). */
  transom?: boolean;
};
type Parts = { frame: Box[]; mull: Box[]; fin: Box[] };

/** One building: floor slabs, a ribbon of glass per storey, a roof with a parapet. Returns its glass. */
function building(s: Spec, out: Parts): Box[] {
  const fh = s.fh ?? FH, H = s.floors * fh, step = s.step ?? 0.16;
  const { x, z, w, d } = s;
  const glass: Box[] = [];
  for (let f = 0; f < s.floors; f++) {
    const y = f * fh;
    out.frame.push(box([x, y + 0.025, z], [w + 0.05, 0.05, d + 0.05]));
    glass.push(box([x, y + fh / 2 + 0.02, z], [w - 0.04, fh - 0.04, d - 0.04]));
  }
  // Roof slab and parapet.
  const rw = w + 0.06, rd = d + 0.06, pw = 0.03, ph = 0.05, py = H + 0.06 + ph / 2;
  out.frame.push(
    box([x, H + 0.03, z], [rw, 0.06, rd]),
    box([x, py, z + (rd - pw) / 2], [rw, ph, pw]), box([x, py, z - (rd - pw) / 2], [rw, ph, pw]),
    box([x + (rw - pw) / 2, py, z], [pw, ph, rd]), box([x - (rw - pw) / 2, py, z], [pw, ph, rd]),
  );
  if (s.ends) for (const sd of [-1, 1]) out.frame.push(box([x + sd * (w / 2 - 0.05), H / 2, z], [0.12, H, d + 0.012]));

  // Mullions: front and back, and the sides when they're glazed.
  const across = s.ends ? w - 0.2 : w - 0.04;
  const n = Math.max(1, Math.round(across / step));
  for (let i = 0; i <= n; i++) {
    const mx = x - across / 2 + (i * across) / n;
    for (const sd of [-1, 1]) out.mull.push(box([mx, H / 2, z + sd * (d / 2 - 0.012)], [0.014, H, 0.02]));
  }
  if (!s.ends) {
    const deep = d - 0.04, nd = Math.max(1, Math.round(deep / step));
    for (let i = 0; i <= nd; i++) {
      const mz = z - deep / 2 + (i * deep) / nd;
      for (const sd of [-1, 1]) out.mull.push(box([x + sd * (w / 2 - 0.012), H / 2, mz], [0.02, H, 0.014]));
    }
  }
  if (s.transom) {
    for (const sd of [-1, 1]) {
      out.mull.push(box([x, H / 2 + 0.02, z + sd * (d / 2 - 0.012)], [w - 0.04, 0.014, 0.02]));
      out.mull.push(box([x + sd * (w / 2 - 0.012), H / 2 + 0.02, z], [0.02, 0.014, d - 0.04]));
    }
  }
  if (s.fins) {
    const span = w - 0.06, nf = Math.round(span / 0.075);
    for (let i = 0; i <= nf; i++) out.fin.push(box([x - span / 2 + (i * span) / nf, H / 2 + 0.01, z + d / 2 + 0.03], [0.022, H - 0.02, 0.06]));
  }
  return glass;
}

function buildCampus() {
  const parts: Parts = { frame: [], mull: [], fin: [] };

  // Glass, one set per journey step so each can light up on its own.
  const library = building({ x: -1.45, z: -0.35, w: 1.2, d: 0.9, floors: 1, fh: 0.5, step: 0.13 }, parts);
  const lab = building({ x: 1.15, z: -1.1, w: 1.2, d: 1.8, floors: 4, fins: true }, parts);
  const wing = building({ x: -0.75, z: -1.6, w: 2.6, d: 0.8, floors: 2, ends: true }, parts);
  const hall = building({ x: -0.15, z: -0.875, w: 1.2, d: 0.65, floors: 1, fh: 2 * FH, step: 0.2, transom: true }, parts);

  // The library's deep roof overhang; the entrance hall's canopy on slender columns.
  parts.frame.push(box([-1.45, 0.53, -0.35], [1.46, 0.05, 1.16]));
  parts.frame.push(box([-0.15, 2 * FH + 0.03, -0.55], [1.4, 0.06, 1.3]));
  for (const cx of [-0.8, -0.15, 0.5]) parts.frame.push(box([cx, FH, 0.04], [0.035, 2 * FH, 0.035]));
  // Plant on the lab block's roof.
  parts.frame.push(box([0.95, 4 * FH + 0.12, -1.6], [0.42, 0.12, 0.3]), box([1.4, 4 * FH + 0.1, -0.65], [0.24, 0.08, 0.24]));
  // Benches on the plaza.
  for (const [bx, bz] of [[-0.85, 0.5], [0.25, 0.45]]) parts.frame.push(box([bx, 0.035, bz], [0.32, 0.03, 0.09]));

  // Solar arrays on the classroom wing, behind the hall.
  const solar: Box[] = [];
  for (const sz of [-1.8, -1.45]) for (let i = 0; i < 4; i++) solar.push(box([-0.6 + i * 0.32, 2 * FH + 0.11, sz], [0.27, 0.012, 0.2], [-0.32, 0, 0]));

  // Ground: lawns, the path to the entrance, the green roof.
  const grass = [
    box([-1.4, 0.006, 1.3], [1.6, 0.012, 1.8]),
    box([2.05, 0.006, -1.05], [0.4, 0.012, 1.9]),
    box([0, 0.006, -2.17], [4.4, 0.012, 0.22]),
    box([-1.45, 0.57, -0.35], [1.12, 0.03, 0.82]),
  ];
  const path = [box([-0.3, 0.008, 1.2], [0.4, 0.016, 2.2])];

  // The running track and pitch, in front of the lab block.
  const outer = stadium(2.1, 1.15), inner = stadium(1.88, 0.93);
  outer.holes.push(new THREE.Path(inner.getPoints(48)));
  const track = flat(outer, TX, 0.012, TZ);
  const field = flat(inner, TX, 0.01, TZ);
  const lines = merge([
    boxes([
      box([TX, 0.016, TZ - 0.28], [1.1, 0.004, 0.012]), box([TX, 0.016, TZ + 0.28], [1.1, 0.004, 0.012]),
      box([TX - 0.55, 0.016, TZ], [0.012, 0.004, 0.572]), box([TX + 0.55, 0.016, TZ], [0.012, 0.004, 0.572]),
      box([TX, 0.016, TZ], [0.012, 0.004, 0.56]),
    ]),
    new THREE.RingGeometry(0.09, 0.102, 40).rotateX(-Math.PI / 2).translate(TX, 0.017, TZ),
  ]);

  // Trees, in the model-maker's style: a ball on a stick.
  const trees: [number, number, number][] = [
    [-1.9, -2.17, 0.12], [-1.2, -2.17, 0.12], [-0.5, -2.17, 0.12], [0.2, -2.17, 0.12], [0.9, -2.17, 0.12], [1.6, -2.17, 0.12],
    [2.05, -1.7, 0.15], [2.06, -1.0, 0.14], [2.07, -0.35, 0.15],
    [-2.0, 0.6, 0.16], [-1.95, 1.42, 0.17], [-1.35, 0.92, 0.15], [-1.0, 1.62, 0.18], [-1.6, 2.02, 0.14], [-0.82, 0.72, 0.12],
    [0.12, 2.06, 0.12], [2.1, 2.08, 0.12],
  ];
  const crowns: THREE.BufferGeometry[] = [], crownsLight: THREE.BufferGeometry[] = [], trunks: THREE.BufferGeometry[] = [];
  trees.forEach(([tx, tz, r], i) => {
    const h = 0.16 + r * 0.6;
    trunks.push(new THREE.CylinderGeometry(0.012, 0.016, h, 6).translate(tx, h / 2, tz));
    (i % 3 === 1 ? crownsLight : crowns).push(new THREE.SphereGeometry(r, 18, 12).scale(1, 1.12, 1).translate(tx, h + r * 0.9, tz));
  });

  return {
    frame: boxes(parts.frame), mull: boxes(parts.mull), fin: boxes(parts.fin), solar: boxes(solar),
    glass: [library, lab, wing, hall].map(boxes),
    grass: boxes(grass), path: boxes(path), track, field, lines,
    crowns: merge(crowns), crownsLight: merge(crownsLight), trunks: merge(trunks),
  };
}

// ── People ───────────────────────────────────────────────────────────────────

type Walker = { at: (t: number) => [number, number]; color: string };

// Out past the library and round into the courtyard behind it.
const stroll = new THREE.CatmullRomCurve3(
  [[-0.55, 0.3], [-1.4, 0.32], [-2.16, 0.28], [-2.18, -0.5], [-2.12, -1.0], [-1.2, -1.02]]
    .map(([x, z]) => new THREE.Vector3(x, 0, z)),
);
const tmp = new THREE.Vector3();
const ping = (t: number) => { const f = ((t % 2) + 2) % 2; return f < 1 ? f : 2 - f; };

const WALKERS: Walker[] = [
  // Up and down the path to the entrance.
  ...[0, 0.37, 0.71, 1.2, 1.55].map((o, i): Walker => ({
    at: (t) => { const u = ping(t * 0.04 + o); return [-0.39 + (i % 2) * 0.17, 2.2 - u * 2.05]; },
    color: i === 1 ? "#5B6EE8" : i === 3 ? "#EF8A92" : "#FFFFFF",
  })),
  ...[0, 0.45, 0.5, 1.3].map((o, i): Walker => ({
    at: (t) => { stroll.getPointAt(ping(t * 0.03 + o), tmp); return [tmp.x, tmp.z]; },
    color: i === 2 ? "#9A86E6" : "#FFFFFF",
  })),
  // Laps of the track.
  ...[0, 0.08, 0.5].map((o, i): Walker => ({
    at: (t) => { const [x, z] = lane(t * 0.035 + o, 1.99, 1.04); return [TX + x, TZ + z]; },
    color: i === 0 ? "#4FAF80" : "#FFFFFF",
  })),
  // Standing about on the plaza.
  ...([[-0.75, 0.3, "#FFFFFF"], [-0.68, 0.36, "#EF8A92"], [-0.78, 0.4, "#FFFFFF"], [0.05, 0.32, "#FFFFFF"], [0.13, 0.26, "#5B6EE8"], [1.85, 0.3, "#FFFFFF"]] as const)
    .map(([x, z, color]): Walker => ({ at: () => [x, z], color })),
];

function People({ still }: { still: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.CapsuleGeometry(0.028, 0.085, 4, 10), []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => {
    const im = mesh.current;
    if (!im) return;
    const c = new THREE.Color();
    WALKERS.forEach((w, i) => im.setColorAt(i, c.set(w.color)));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const im = mesh.current;
    if (!im) return;
    const t = still ? 8 : clock.elapsedTime;
    WALKERS.forEach((w, i) => {
      const [x, z] = w.at(t);
      im.setMatrixAt(i, m.makeTranslation(x, 0.085 + Math.abs(Math.sin(t * 6 + i)) * (still ? 0 : 0.006), z));
    });
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[geo, undefined, WALKERS.length]} castShadow frustumCulled={false}>
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}

// ── The campus and its journey ───────────────────────────────────────────────

export const STEPS = [
  { title: "Curiosity", sub: "Ask questions about the world" },
  { title: "Computational Thinking", sub: "Patterns, steps and algorithms" },
  { title: "AI Foundations", sub: "How AI learns from data" },
  { title: "Future-ready", sub: "Skills for what comes next" },
];


function Campus({ active, anchor, mood }: { active: number; anchor: (o: THREE.Object3D | null) => void; mood: RioMood }) {
  const g = useMemo(buildCampus, []);
  const plinth = useMemo(() => new RoundedBoxGeometry(HALF * 2, 0.22, HALF * 2, 4, 0.06), []);
  useEffect(() => () => { Object.values(g).flat().forEach((x) => x.dispose()); plinth.dispose(); }, [g, plinth]);

  const glass = useMemo(() => ZONES.map((z) => new THREE.MeshPhysicalMaterial({
    color: C.glass, roughness: 0.1, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3,
    emissive: new THREE.Color(z.color), emissiveIntensity: 0,
  })), []);
  useEffect(() => () => glass.forEach((m) => m.dispose()), [glass]);

  // The lit building's glass glows in its step's colour; the others fade back.
  useFrame(() => glass.forEach((m, i) => {
    m.emissiveIntensity += ((i === active ? 0.95 : 0) - m.emissiveIntensity) * 0.06;
  }));

  return (
    <group>
      <mesh geometry={plinth} position={[0, -0.11, 0]} receiveShadow><meshStandardMaterial color={C.plinth} roughness={0.95} /></mesh>
      <mesh geometry={g.grass} receiveShadow><meshStandardMaterial color={C.grass} roughness={1} /></mesh>
      <mesh geometry={g.path} receiveShadow><meshStandardMaterial color={C.path} roughness={0.9} /></mesh>
      <mesh geometry={g.field} receiveShadow><meshStandardMaterial color={C.field} roughness={1} /></mesh>
      <mesh geometry={g.track} receiveShadow><meshStandardMaterial color={C.track} roughness={0.95} /></mesh>
      <mesh geometry={g.lines}><meshStandardMaterial color="#FFFFFF" roughness={0.8} /></mesh>

      <mesh geometry={g.frame} castShadow receiveShadow><meshStandardMaterial color={C.frame} roughness={0.85} /></mesh>
      <mesh geometry={g.mull} castShadow><meshStandardMaterial color={C.mullion} roughness={0.5} /></mesh>
      <mesh geometry={g.fin} castShadow receiveShadow><meshStandardMaterial color={C.timber} roughness={0.8} /></mesh>
      <mesh geometry={g.solar} castShadow><meshStandardMaterial color={C.solar} roughness={0.25} metalness={0.6} /></mesh>
      {g.glass.map((geo, i) => <mesh key={i} geometry={geo} material={glass[i]} receiveShadow />)}

      <mesh geometry={g.trunks} castShadow><meshStandardMaterial color={C.trunk} roughness={0.9} /></mesh>
      <mesh geometry={g.crowns} castShadow receiveShadow><meshStandardMaterial color={C.crown} roughness={0.9} /></mesh>
      <mesh geometry={g.crownsLight} castShadow receiveShadow><meshStandardMaterial color={C.crownLight} roughness={0.9} /></mesh>

      <People still={false} />
      <Marker active={active} anchor={anchor} />

      {/* The bubble-gum Rio, hopping from roof to roof. */}
      <Hopper mood={mood} />
    </group>
  );
}

/** The gum Rio's hops: it rests on a roof for a moment, crouches (squashes), springs up stretched tall, sails over
 *  in an arc to the next roof, lands with a squash and wobbles back into shape. */
function Hopper({ mood }: { mood: RioMood }) {
  const hop = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null);
  const REST = 1.3, CROUCH = 0.2, FLY = 0.7, LAND = 0.35, LEG = REST + CROUCH + FLY + LAND;
  const from = useMemo(() => new THREE.Vector3(), []), to = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const g = hop.current, b = body.current; if (!g || !b) return;
    const t = clock.elapsedTime, leg = Math.floor(t / LEG), u = t - leg * LEG;
    const a = ROOFS[leg % ROOFS.length], c = ROOFS[(leg + 1) % ROOFS.length];
    from.set(a[0], a[1] + RIO_FOOT, a[2]); to.set(c[0], c[1] + RIO_FOOT, c[2]);
    let sy = 1, k = 0, lift = 0;
    if (u < REST) sy = 1 + Math.sin(u * 5) * 0.03;                                  // resting, breathing
    else if (u < REST + CROUCH) sy = 1 - 0.3 * Math.sin(((u - REST) / CROUCH) * Math.PI * 0.5); // crouch
    else if (u < REST + CROUCH + FLY) {
      const f = (u - REST - CROUCH) / FLY;
      k = f;                                                                           // across at a steady pace
      lift = 4 * Math.max(0.3, to.y - from.y + 0.25) * f * (1 - f);                     // the arc above the straight line
      sy = 1 + 0.28 * Math.cos(f * Math.PI);                                          // stretched rising, squashing coming down
    } else { k = 1; const f = (u - REST - CROUCH - FLY) / LAND; sy = 1 - 0.32 * Math.exp(-f * 4) * Math.cos(f * 9); } // land and wobble
    g.position.lerpVectors(from, to, k); g.position.y += lift;
    // Face the way it is going, turning the short way round.
    const yaw = Math.atan2(to.x - from.x, to.z - from.z);
    let dy = yaw - g.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    g.rotation.y += dy * 0.08;
    const sx = 1 / Math.sqrt(Math.max(0.4, sy));
    b.scale.set(sx * RIO_SCALE, sy * RIO_SCALE, sx * RIO_SCALE);
    b.position.y = -RIO_FOOT * (1 - sy);  // squash from the feet, not the middle
  });
  return (
    <group ref={hop}>
      <group ref={body}><GumCharacter mood={mood === "wave" ? "wave" : "idle"} dark={false} /></group>
    </group>
  );
}

/** A beacon over the active building: a stem, a head, and rings pulsing out across its roof. */
function Marker({ active, anchor }: { active: number; anchor: (o: THREE.Object3D | null) => void }) {
  const group = useRef<THREE.Group>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const color = useMemo(() => new THREE.Color(ZONES[0].color), []);
  const mats = useMemo(() => ({
    stem: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, toneMapped: false }),
    head: new THREE.MeshBasicMaterial({ color, toneMapped: false }),
    rings: [0, 1].map(() => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })),
  }), [color]);
  useEffect(() => () => { [mats.stem, mats.head, ...mats.rings].forEach((m) => m.dispose()); }, [mats]);
  const target = useMemo(() => new THREE.Color(), []);
  const placed = useRef(false);

  useFrame(({ clock }) => {
    const gr = group.current;
    if (!gr) return;
    const z = ZONES[active];
    if (!placed.current) { gr.position.set(...z.at); placed.current = true; }
    else gr.position.lerp(tmp.set(...z.at), 0.07);
    color.lerp(target.set(z.color), 0.08);
    [mats.stem, mats.head, ...mats.rings].forEach((m) => m.color.copy(color));
    if (head.current) head.current.position.y = 0.56 + Math.sin(clock.elapsedTime * 2) * 0.025;
    rings.current.forEach((r, i) => {
      if (!r) return;
      const p = (clock.elapsedTime * 0.6 + i * 0.5) % 1;
      r.scale.setScalar(1 + p * 4);
      mats.rings[i].opacity = (1 - p) * 0.7;
    });
  });

  return (
    <group ref={group}>
      {[0, 1].map((i) => (
        <mesh key={i} ref={(el) => { rings.current[i] = el; }} rotation-x={-Math.PI / 2} position-y={0.012} material={mats.rings[i]}>
          <ringGeometry args={[0.05, 0.062, 48]} />
        </mesh>
      ))}
      <mesh position-y={0.27} material={mats.stem}><cylinderGeometry args={[0.005, 0.005, 0.54, 6]} /></mesh>
      <group ref={head} position-y={0.56}>
        <mesh material={mats.head}><sphereGeometry args={[0.042, 24, 16]} /></mesh>
        <object3D ref={anchor} position-y={0.08} />
      </group>
    </group>
  );
}

// ── Framing and stage ────────────────────────────────────────────────────────

const VIEW = new THREE.Vector3(0, 0.8, 1).normalize();
const MARGIN = 0.94; // of the canvas's half-width and half-height

// The model's extremes: the plinth's corners, top and bottom, and the lab
// block's roof with the marker standing on it — at both ends of the sway.
const EXTREMES = [-0.62, -0.3, 0.02].flatMap((a) => [
  ...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [-0.22, 0].map((y) => new THREE.Vector3(sx * HALF, y, sz * HALF)))),
  ...[[0.55, -2.0], [1.75, -2.0], [0.55, -0.2], [1.75, -0.2]].map(([x, z]) => new THREE.Vector3(x, 4 * FH + 0.12, z)),
  new THREE.Vector3(1.15, 4 * FH + 0.75, -1.1),
  new THREE.Vector3(ROOFS[2][0], ROOFS[2][1] + 0.75, ROOFS[2][2]),
].map((p) => p.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a)));

/** Frame the model in the canvas, whatever its shape: centre it, then back off until it all fits. */
type Framing = { margin?: number; shiftX?: number; shiftY?: number };
function Fit({ margin = MARGIN, shiftX = 0, shiftY = 0 }: Framing) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    camera.clearViewOffset();
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    const look = new THREE.Vector3(0, 0.4, 0), q = new THREE.Vector3();
    const place = (d: number) => {
      camera.position.copy(VIEW).multiplyScalar(d).add(look);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      EXTREMES.forEach((p) => {
        q.copy(p).project(camera);
        x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
      });
      return { x0, x1, y0, y1 };
    };
    const fits = (d: number) => { const b = place(d); return Math.max(-b.x0, b.x1) < margin && Math.max(-b.y0, b.y1) < margin; };
    const solve = () => {
      let lo = 2, hi = 80;
      for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
      return hi;
    };
    // Twice: fit, re-centre the look point on the model's projected middle, fit again.
    let d = solve();
    const b = place(d), tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    look.addScaledVector(right, ((b.x0 + b.x1) / 2) * tan * camera.aspect * d)
      .addScaledVector(up, ((b.y0 + b.y1) / 2) * tan * d);
    d = solve();
    place(d);
    // Slide the picture across (and down) without moving the camera: a positive shift puts the model left of centre.
    if (shiftX || shiftY) camera.setViewOffset(size.width, size.height, size.width * shiftX, -size.height * shiftY, size.width, size.height);
  }, [camera, size, margin, shiftX, shiftY]);
  return null;
}

/** A slow sway, and a turn towards the pointer wherever it is on the page. In a tour, it also turns the campus so
 *  the building being shown faces the viewer (part way, never all the way round) and the camera moves in on it. */
function Rig({ children, tour, active }: { children: ReactNode; tour?: boolean; active: number }) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((st) => st.camera) as THREE.PerspectiveCamera;
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const p = lookFrom(state.gl.domElement.getBoundingClientRect());
    let yaw = -0.3 + Math.sin(t * 0.15) * 0.16 + p.x * 0.14;
    if (tour) {
      const [x, , z] = ZONES[active].at;
      yaw = THREE.MathUtils.clamp(-Math.atan2(x, z + 2.2) * 0.55, -0.75, 0.55) + Math.sin(t * 0.2) * 0.05 + p.x * 0.08;
      const zoom = THREE.MathUtils.lerp(camera.zoom, 1.12, 0.03);
      if (Math.abs(zoom - camera.zoom) > 1e-4) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
    }
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, yaw, tour ? 0.025 : 0.04);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, -p.y * 0.04, 0.04);
  });
  return <group ref={group} rotation={[0, -0.3, 0]}>{children}</group>;
}

/** Keeps the HTML label over the marker. */
function LabelTracker({ anchor, label }: { anchor: MutableRefObject<THREE.Object3D | null>; label: MutableRefObject<HTMLDivElement | null> }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const a = anchor.current, el = label.current;
    if (!a || !el) return;
    a.getWorldPosition(v).project(camera);
    el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -100%)`;
    el.style.opacity = "1";
  });
  return null;
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function SchoolCampus3D({ className = "", step: picked, onStep, framing, tour = false, label: showLabel = true, every = 3600 }: {
  /** Must position the box (e.g. "absolute inset-0"); the label sits inside it. */
  className?: string;
  /** Jump to a journey step (e.g. from a legend); the steps carry on taking turns from there. */
  step?: number;
  /** Told whenever the lit step changes. */
  onStep?: (i: number) => void;
  /** How much of the canvas the model fills and where it sits in it (for a full-bleed campus behind other things). */
  framing?: Framing;
  /** A slow tour: the campus turns towards each building in turn and the camera moves in a little. */
  tour?: boolean;
  /** The step's name over its building (on by default). */
  label?: boolean;
  /** How long each step stays lit, in ms. */
  every?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [active, setActive] = useState(1);
  const [mood, setMood] = useState<RioMood>("wave");
  const anchor = useRef<THREE.Object3D | null>(null);
  const label = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // The journey steps take turns; Rio waves hello, then settles.
  // A picked step restarts the turn-taking from there.
  useEffect(() => { if (picked != null) setActive(picked); }, [picked]);
  useEffect(() => { const id = setInterval(() => setActive((a) => (a + 1) % ZONES.length), every); return () => clearInterval(id); }, [picked, every]);
  useEffect(() => { onStep?.(active); }, [active, onStep]);
  useEffect(() => { const id = setTimeout(() => setMood("idle"), 3200); return () => clearTimeout(id); }, []);

  const step = STEPS[active];
  return (
    <div ref={wrap} className={className || "relative"}>
      <Boundary>
        <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 2]} shadows="soft" camera={{ fov: 30, near: 0.1, far: 60 }}
          gl={{ antialias: true, alpha: true, toneMapping: THREE.NeutralToneMapping, powerPreference: "low-power" }}
          style={{ position: "absolute", inset: 0 }} aria-hidden="true">
          <Fit {...framing} />
          <StudioEnvironment />
          <ambientLight intensity={0.45} />
          <hemisphereLight args={["#ffffff", "#dfe3f0", 0.6]} />
          <directionalLight position={[5, 9, 6]} intensity={2.1} castShadow
            shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
            shadow-camera-left={-4.5} shadow-camera-right={4.5} shadow-camera-top={4.5} shadow-camera-bottom={-4.5}
            shadow-camera-near={1} shadow-camera-far={25} />
          <directionalLight position={[-6, 4, -2]} intensity={0.35} color="#cdd6f6" />
          <Rig tour={tour} active={active}>
            <Campus active={active} mood={mood} anchor={(o) => { anchor.current = o; }} />
          </Rig>
          <LabelTracker anchor={anchor} label={label} />
        </Canvas>
      </Boundary>
      <div ref={label} className={`pointer-events-none absolute left-0 top-0 pb-2 opacity-0 transition-opacity duration-500 will-change-transform ${showLabel ? "" : "hidden"}`}>
        <motion.div key={active} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}
          className="flex items-center gap-2.5 whitespace-nowrap rounded-full border border-[#e6e5f2] bg-white py-1.5 pl-2 pr-3.5 shadow-[0_10px_24px_-14px_rgb(21_18_59/0.4)]">
          <span className="h-3 w-3 rounded-full" style={{ background: ZONES[active].color }} />
          <span className="leading-tight">
            <span className="block text-meta font-bold text-[#15123b]">{step.title}</span>
            <span className="block text-cap font-medium text-[#6b6a8a]">{step.sub}</span>
          </span>
        </motion.div>
      </div>
    </div>
  );
}
