// Rio, drawn for each grade band's look (Rio3D picks one by `variant`). None has a face: talking shows in how
// they move and glow, and all share the moods (idle, talk, wave, cheer, think).
//   gum    Grades 5–6  — a glossy, squishy gum drop that stretches: every word pulls it a new way (up and down,
//                        side to side, along either diagonal), it twists, and it pulls like taffy.
//   gem    Grades 7–8  — an amethyst geode split in two: rough rock outside, crystals inside; the top half lifts
//                        like a lid with every syllable and the crystals glow.
//   stones Grades 9–10 — seven real cut gemstones: a round brilliant in the middle and six others (marquise, oval,
//                        pear, step cut, princess, cushion) that drift round it, orbit fast while it speaks, burst
//                        outward to cheer, sweep in a wave, and circle slowly while it thinks.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ConvexGeometry } from "three/examples/jsm/geometries/ConvexGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { lookFrom } from "@/ui/pointer";
import type { RioMood } from "./Rio3D";
import { BRAND } from "@/theme/brand";

type Props = { mood: RioMood; dark: boolean };
const damp = (a: number, b: number, k: number, d: number) => a + (b - a) * (1 - Math.exp(-k * d));

/** How strongly Rio is "saying something" right now (0–1): a syllable-like rhythm while talking. */
const voice = (t: number, talking: boolean) => (talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) : 0);

/** Turns gently toward the pointer (a faceless Rio still pays attention), spinning to cheer. */
function useTurn(group: React.RefObject<THREE.Group>, mood: RioMood, strength = 0.5) {
  useFrame((state, dt) => {
    const g = group.current; if (!g) return;
    const d = Math.min(dt, 0.05), p = lookFrom(state.gl.domElement.getBoundingClientRect());
    g.rotation.y = mood === "cheer" ? g.rotation.y + d * 3.2 : damp(g.rotation.y % (Math.PI * 2), p.x * strength, 5, d);
    g.rotation.x = damp(g.rotation.x, -p.y * strength * 0.5, 5, d);
  });
}

// ── Grades 5–6: gum ──────────────────────────────────────────────────────────────────────────────────────────────
// Directions the gum is pulled, one per word: vertical, horizontal, both diagonals, and a little toward and away.
const PULLS = [
  new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(1, 1, 0).normalize(), new THREE.Vector3(-1, 1, 0).normalize(),
  new THREE.Vector3(0, 1, 0.6).normalize(), new THREE.Vector3(1, -0.3, 0.4).normalize(),
];
export function GumCharacter({ mood, dark }: Props) {
  const root = useRef<THREE.Group>(null), spin = useRef<THREE.Group>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(1, 96, 72), []);
  const base = useMemo(() => {
    const b = Float32Array.from(geo.attributes.position.array as Float32Array);
    const col = new Float32Array(b.length), c = new THREE.Color();
    const low = new THREE.Color("#d42f7e"), mid = new THREE.Color("#ff69b0"), high = new THREE.Color("#ff9fd0"), sugar = new THREE.Color("#ffe6f3");
    for (let i = 0; i < b.length; i += 3) {
      const x = b[i], y = b[i + 1], z = b[i + 2];
      const dents = 1 + 0.03 * Math.sin(x * 2.4 + 0.6) * Math.sin(z * 2.2 + 1.3) + 0.015 * Math.sin(x * 5.7 + y * 4.3 + z * 3.9);
      const spread = 1 + 0.17 * Math.max(0, -y) - 0.08 * Math.max(0, y);   // wider at the bottom, narrower on top
      let yy = y < 0 ? y * 0.76 : y * 1.02;                                  // a soft, settled base
      // The swirl: the top draws up into a soft peak, with three gentle ridges winding round it.
      const top = Math.max(0, (y - 0.35) / 0.65), ang = Math.atan2(z, x);
      yy += 0.28 * top * top;
      const ridge = 1 + 0.2 * top * Math.sin(ang * 3 + y * 7);
      const narrow = 1 - 0.32 * top * top;
      b[i] = x * spread * dents * ridge * narrow; b[i + 1] = (yy + 0.06) * dents; b[i + 2] = z * spread * dents * ridge * narrow;
      // Colour: base to tip, darker in the swirl's grooves, and the odd sparkle of sugar.
      const h = (y + 1) / 2;
      c.copy(low).lerp(mid, Math.min(1, h * 1.6)).lerp(high, Math.max(0, h - 0.55) * 1.6);
      c.multiplyScalar(1 - 0.22 * top * Math.max(0, -Math.sin(ang * 3 + y * 7)));
      const n = Math.sin(x * 91.7 + y * 47.3) * Math.sin(z * 83.1 - x * 29.9) * Math.sin(y * 61.3 + z * 17.7);
      if (n > 0.86) c.lerp(sugar, 0.7);
      col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return b;
  }, [geo]);
  // Glossy candy: a clear, wet-looking coat over a soft, slightly velvety pink, glowing a touch from inside.
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    vertexColors: true, color: "#ffffff", roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.1,
    sheen: 0.35, sheenColor: new THREE.Color("#ffc6e3"), sheenRoughness: 0.5,
    iridescence: 0.18, iridescenceIOR: 1.3, iridescenceThicknessRange: [180, 420],
    emissive: new THREE.Color("#ff4fa3"), emissiveIntensity: dark ? 0.18 : 0.04, envMapIntensity: 0.8,
  }), [dark]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  useTurn(spin, mood, 0.35);
  // The current pull (direction and amount), eased so one word's stretch flows into the next.
  const pull = useRef({ dir: new THREE.Vector3(0, 1, 0), amt: 0, twist: 0, tug: 0, vel: 0 });
  const tmp = useMemo(() => new THREE.Vector3(), []), drift = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime, d = Math.min(dt, 0.05), talking = mood === "talk", cheer = mood === "cheer", P = pull.current;
    // Which way to pull, and how hard.
    let target = PULLS[0], amt = 0.04 + Math.sin(t * 1.4) * 0.03, twist = 0, tug = 0;
    if (talking) {
      const word = Math.floor(t * 2.6);              // a new direction every word or so
      target = PULLS[word % PULLS.length];
      amt = 0.12 + voice(t, true) * 0.32;
      twist = Math.sin(t * 3.1) * 0.35;
      tug = Math.max(0, Math.sin(t * 5.3)) * 0.18;   // a taffy pull now and then
    } else if (mood === "wave") {
      target = PULLS[1]; amt = 0.18 + Math.sin(t * 6) * 0.12; twist = Math.sin(t * 6) * 0.15;
    } else if (cheer) {
      const ph = (t * 2.5) % 1, land = ph > 0.85 || ph < 0.05;
      target = PULLS[0]; amt = land ? -0.28 : 0.18 * Math.sin(ph * Math.PI); twist = 0.2;
    } else if (mood === "think") {
      target = PULLS[3]; amt = 0.1 + Math.sin(t * 0.9) * 0.05; twist = Math.sin(t * 0.8) * 0.9;
    } else {
      target = drift.set(Math.sin(t * 0.35), 1, 0).normalize(); // a lazy, drifting stretch at rest
    }
    P.dir.lerp(target, 1 - Math.exp(-6 * d)).normalize();
    // A spring rather than a plain ease, so every stretch overshoots a little and jiggles as it settles.
    P.vel += ((amt - P.amt) * (talking ? 160 : 90) - P.vel * (talking ? 14 : 9)) * d;
    P.amt += P.vel * d;
    P.twist = damp(P.twist, twist, 5, d);
    P.tug = damp(P.tug, tug, 8, d);

    // Shape every vertex: stretch along the pull (volume kept: thinner across it), twist around the vertical, a
    // taffy tug on the side the pull points to, and a soft gooey ripple over the surface.
    const s = 1 + P.amt, across = 1 / Math.sqrt(Math.max(0.3, s)), u = P.dir;
    const pos = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < pos.length; i += 3) {
      let x = base[i], y = base[i + 1], z = base[i + 2];
      const ripple = 1 + 0.025 * Math.sin(x * 3 + t * 2.2) * Math.sin(y * 2.6 - t * 1.8) + 0.018 * Math.sin(z * 4.2 + t * 2.7);
      x *= ripple; y *= ripple; z *= ripple;
      const ang = P.twist * y, c = Math.cos(ang), sn = Math.sin(ang);
      const tx = x * c - z * sn, tz = x * sn + z * c; x = tx; z = tz;
      const along = x * u.x + y * u.y + z * u.z;
      tmp.set(x - along * u.x, y - along * u.y, z - along * u.z).multiplyScalar(across);
      let nx = tmp.x + along * s * u.x, ny = tmp.y + along * s * u.y, nz = tmp.z + along * s * u.z;
      if (along > 0.3) { const k = P.tug * (along - 0.3) * (along - 0.3) * 2.2; nx += u.x * k; ny += u.y * k; nz += u.z * k; }
      pos[i] = nx; pos[i + 1] = ny; pos[i + 2] = nz;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();

    if (root.current) {
      const hop = cheer ? Math.abs(Math.sin(t * 2.5 * Math.PI)) * 0.45 : 0;
      root.current.position.y = Math.sin(t * 1.5) * 0.05 + hop;
      root.current.rotation.z = damp(root.current.rotation.z, mood === "wave" ? Math.sin(t * 6) * 0.2 : mood === "think" ? 0.12 : 0, 6, d);
    }
    mat.emissiveIntensity = (dark ? 0.16 : 0.05) + voice(t, talking) * 0.1;
  });
  return (
    <group ref={root}>
      <group ref={spin}><mesh geometry={geo} material={mat} scale={0.95} castShadow /></group>
    </group>
  );
}

/// ── Grades 7–8: the geode ─────────────────────────────────────────────────────────────────────────────────────────
// A real amethyst geode, split in two: a rough, lumpy rock outside; a cut edge banded with grey and milky agate; and
// inside, a crust of crystal points, deep violet at the heart and pale lilac towards the rim. The top half is a lid
// hinged at the back: it always rests a little open so the crystals show, and while Rio talks it lifts with every
// syllable (like a mouth, with no face) as the crystals glow brighter. Cheering throws it wide open; thinking lets it
// settle almost closed and rock slowly; waving rocks it side to side.

/** Smooth-ish noise from a few sine waves: enough for lumpy rock and a jagged break, with no texture to download. */
function rockNoise(x: number, y: number, z: number) {
  return Math.sin(x * 3.1 + y * 1.7) * Math.sin(z * 2.9 - x * 1.3) * 0.5
    + Math.sin(x * 7.3 - z * 5.1 + y * 2.3) * Math.sin(y * 6.7 + z * 3.3) * 0.28
    + Math.sin(x * 15.1 + y * 13.7) * Math.sin(z * 14.3 - y * 11.9) * 0.12;
}
/** How far the break line wanders above and below the equator, around the geode. */
const breakAt = (a: number) => 0.09 * Math.sin(a * 3 + 0.7) + 0.05 * Math.sin(a * 7 + 2.1) + 0.025 * Math.sin(a * 17);

/** One half of the geode as a single closed shell: the rock outside, across the broken edge, and the hollow inside.
 *  `up` is +1 for the top half and -1 for the bottom. Vertex colours carry the rock, the agate bands and the crust. */
function geodeHalf(up: 1 | -1) {
  const U = 120, OUT = 26, RIM = 6, IN = 18, rows = OUT + RIM + IN;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  const ROCK = [new THREE.Color("#5e5146"), new THREE.Color("#7a6a58"), new THREE.Color("#3f362f")];
  const BANDS = [new THREE.Color("#7d7a80"), new THREE.Color("#c9c6cf"), new THREE.Color("#eeeaf2"), new THREE.Color("#a9a0c4"), new THREE.Color("#5b3f8f")];
  const inner = (dx: number, dy: number, dz: number) => 0.8 + 0.03 * rockNoise(dx * 2, dy * 2, dz * 2);
  const outer = (dx: number, dy: number, dz: number) => 1 + 0.07 * rockNoise(dx, dy, dz) + (up < 0 ? -0.04 * Math.max(0, -dy) : 0);
  for (let v = 0; v <= rows; v++) {
    for (let u = 0; u <= U; u++) {
      const a = (u / U) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const rimPolar = Math.PI / 2 + up * breakAt(a);   // the break, as an angle from this half's pole
      let polar: number, r: number;
      if (v <= OUT) {                                   // outside: pole to the break
        polar = (v / OUT) * rimPolar;
        const dx = Math.sin(polar) * ca, dy = Math.cos(polar) * up, dz = Math.sin(polar) * sa;
        r = outer(dx, dy, dz);
        const n = rockNoise(dx * 2.3, dy * 2.3, dz * 2.3);
        c.copy(ROCK[0]).lerp(n > 0 ? ROCK[1] : ROCK[2], Math.min(1, Math.abs(n) * 1.6));
      } else if (v <= OUT + RIM) {                      // the broken edge: agate bands, outside in
        const f = (v - OUT) / RIM; polar = rimPolar;
        const dx = Math.sin(polar) * ca, dy = Math.cos(polar) * up, dz = Math.sin(polar) * sa;
        const o = outer(dx, dy, dz);
        r = o + (inner(dx, dy, dz) - o) * f;
        const band = Math.floor(f * (BANDS.length - 1) + 0.3 + 0.2 * Math.sin(a * 9));
        c.copy(BANDS[Math.max(0, Math.min(BANDS.length - 1, band))]);
      } else {                                          // inside: the crystal crust, back to the pole
        const f = (v - OUT - RIM) / IN; polar = rimPolar * (1 - f);
        const dx = Math.sin(polar) * ca, dy = Math.cos(polar) * up, dz = Math.sin(polar) * sa;
        r = inner(dx, dy, dz);
        c.set("#4a2a7a").lerp(new THREE.Color("#2a1450"), f);
      }
      pos.push(Math.sin(polar) * ca * r, Math.cos(polar) * up * r, Math.sin(polar) * sa * r);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let v = 0; v < rows; v++) for (let u = 0; u < U; u++) {
    const i = v * (U + 1) + u, j = i + U + 1;
    if (up > 0) idx.push(i, i + 1, j, i + 1, j + 1, j); else idx.push(i, j, i + 1, i + 1, j, j + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A crystal point as it grows in a geode: a six-sided prism from the wall ending in a pyramid tip (base 0, tip +y). */
function crystalPoint() {
  const prism = new THREE.CylinderGeometry(0.5, 0.55, 1, 6, 1, false).translate(0, 0.5, 0);
  const tip = new THREE.ConeGeometry(0.5, 0.75, 6, 1).translate(0, 1.375, 0);
  const m = mergeGeometries([prism.toNonIndexed(), tip.toNonIndexed()]);
  prism.dispose(); tip.dispose(); m.computeVertexNormals();
  return m;
}

/** The crystals lining one half: crowded points of every size, aimed roughly at the middle; dark violet deep inside
 *  and pale lilac near the broken edge. Seeded, so the geode looks the same on every visit. */
function crust(mesh: THREE.InstancedMesh, up: 1 | -1, count: number) {
  let seed = up > 0 ? 7 : 19;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), d = new THREE.Vector3(), sc = new THREE.Vector3(), aim = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), deep = new THREE.Color("#4c1d95"), pale = new THREE.Color("#b88ae8");
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, rim = Math.PI / 2 + up * breakAt(a);
    const polar = Math.acos(1 - rnd() * (1 - Math.cos(rim - 0.08)));   // evenly over the hollow, just short of the edge
    d.set(Math.sin(polar) * Math.cos(a), Math.cos(polar) * up, Math.sin(polar) * Math.sin(a));
    p.copy(d).multiplyScalar(0.79);
    aim.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.8).sub(d).normalize();
    q.setFromUnitVectors(Y, aim);
    const len = 0.1 + rnd() * rnd() * 0.24, w = 0.05 + rnd() * 0.05;
    m.compose(p, q, sc.set(w, len, w)); mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.copy(deep).lerp(pale, Math.min(1, Math.pow(polar / rim, 4) * 0.85 + rnd() * 0.1)));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

const CRYSTALS = 170;
export function GemCharacter({ mood, dark }: Props) {
  const root = useRef<THREE.Group>(null), turn = useRef<THREE.Group>(null), lid = useRef<THREE.Group>(null), glow = useRef<THREE.PointLight>(null);
  const topC = useRef<THREE.InstancedMesh>(null), botC = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => ({ top: geodeHalf(1), bottom: geodeHalf(-1), point: crystalPoint() }), []);
  const mats = useMemo(() => ({
    rock: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, envMapIntensity: 0.35 }),
    crystal: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.1, metalness: 0.1, ior: 1.54, specularIntensity: 0.8,
      clearcoat: 0.3, clearcoatRoughness: 0.05, flatShading: true, envMapIntensity: 0.9,
      emissive: new THREE.Color("#7c3aed"), emissiveIntensity: dark ? 0.35 : 0.18 }),
  }), [dark]);
  useEffect(() => () => { Object.values(geo).forEach((g) => g.dispose()); Object.values(mats).forEach((m) => m.dispose()); }, [geo, mats]);
  useEffect(() => { if (topC.current) crust(topC.current, 1, CRYSTALS); if (botC.current) crust(botC.current, -1, CRYSTALS); }, [mats]);
  useTurn(turn, mood === "cheer" ? "idle" : mood, 0.35); // it cheers by hopping with its lid wide, not spinning round
  const open = useRef(0.4);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime, d = Math.min(dt, 0.05), talking = mood === "talk", cheer = mood === "cheer", amp = voice(t, talking);
    // The lid: resting a little open, lifting with each syllable, thrown wide to cheer, nearly shut to think.
    const target = talking ? 0.34 + amp * 0.5 : cheer ? 1.05 : mood === "think" ? 0.16 + Math.sin(t * 0.9) * 0.05 : mood === "wave" ? 0.5 : 0.42 + Math.sin(t * 1.3) * 0.04;
    open.current = damp(open.current, target, talking ? 16 : 5, d);
    if (lid.current) lid.current.rotation.x = -open.current;
    mats.crystal.emissiveIntensity = (dark ? 0.35 : 0.18) + amp * 0.9 + (cheer ? 0.5 : 0);
    if (glow.current) glow.current.intensity = (dark ? 1.4 : 0.8) + amp * 3 + (cheer ? 2 : 0);
    if (root.current) {
      root.current.position.y = Math.sin(t * 1.4) * 0.05 + (cheer ? Math.abs(Math.sin(t * 5)) * 0.25 : 0);
      root.current.rotation.z = damp(root.current.rotation.z, mood === "wave" ? Math.sin(t * 6) * 0.22 : mood === "think" ? Math.sin(t * 0.8) * 0.1 : 0, 6, d);
    }
  });
  // Tipped toward the viewer so the crystals in the bottom half are in view; the lid hinges on the back edge.
  return (
    <group ref={root}>
      <group ref={turn}>
        <group rotation={[0.42, 0, 0]} position={[0, -0.2, 0]}>
          <pointLight ref={glow} color="#b98cff" distance={2.6} decay={1.6} position={[0, 0.15, 0]} />
          <mesh geometry={geo.bottom} material={mats.rock} castShadow />
          <instancedMesh ref={botC} args={[geo.point, mats.crystal, CRYSTALS]} />
          <group position={[0, 0, -0.95]}>
            <group ref={lid}>
              <group position={[0, 0, 0.95]}>
                <mesh geometry={geo.top} material={mats.rock} castShadow />
                <instancedMesh ref={topC} args={[geo.point, mats.crystal, CRYSTALS]} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

// ── Grades 9–10: the stones ──────────────────────────────────────────────────────────────────────────────────────
// Seven real cut gemstones. Each is the convex hull of a jeweller's cut (table, crown, girdle, pavilion, culet or
// keel), so every facet is flat and sharp, and each is cut differently: a round brilliant in the middle (in the
// app's colour), and round it an amethyst marquise, a sapphire oval, a ruby pear, an emerald step cut, a yellow
// princess and an aquamarine cushion. The material bends light (index of refraction), splits it into colour
// (dispersion), takes its colour from depth (attenuation) and mirrors the studio light; a few glints flash on the
// centre stone's facets as it turns. All built in code: nothing to download.

type Outline = (a: number) => [number, number];
const round: Outline = (a) => [Math.cos(a), Math.sin(a)];
const oval: Outline = (a) => [1.3 * Math.cos(a), Math.sin(a)];
const superEllipse = (n: number, sx = 1, sz = 1): Outline => (a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [sx * Math.sign(c) * Math.pow(Math.abs(c), n), sz * Math.sign(s) * Math.pow(Math.abs(s), n)];
};
const marquise: Outline = (a) => [1.6 * Math.cos(a), 0.78 * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 1.5)];
const pear: Outline = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1.35 * c, s * (0.32 + 0.68 * (1 - c) / 2) * 1.25]; };

/** A faceted stone from its outline: table, star ring, girdle, pavilion ring, and a culet (or a keel for long shapes). */
function cut(outline: Outline, o: { n?: number; table?: number; crown?: number; star?: number; pav?: number; depth?: number; keel?: number } = {}) {
  const n = o.n ?? 16, table = o.table ?? 0.56, crown = o.crown ?? 0.33, star = o.star ?? 0.8, pav = o.pav ?? 0.55, depth = o.depth ?? 0.86;
  const pts: THREE.Vector3[] = [];
  const at = (a: number, k: number, y: number) => { const [x, z] = outline(a); pts.push(new THREE.Vector3(x * k, y, z * k)); };
  const half = n / 2, step = (Math.PI * 2) / half;
  for (let i = 0; i < half; i++) {
    at((i + 0.5) * step, table, crown);                 // table edge
    at(i * step, star, crown * 0.6);                    // star / bezel points on the crown
    at((i + 0.5) * step, pav, -depth * 0.42);           // pavilion mains
  }
  for (let i = 0; i < n; i++) { at((i / n) * Math.PI * 2, 1, 0.025); at((i / n) * Math.PI * 2, 1, -0.025); } // girdle
  if (o.keel) { at(0, o.keel, -depth); at(Math.PI, o.keel, -depth); } else pts.push(new THREE.Vector3(0, -depth, 0)); // culet
  const g = new ConvexGeometry(pts);
  g.computeVertexNormals();
  return g;
}

type Stone = { name: string; color: string; ior: number; geo: () => THREE.BufferGeometry; size: number };
const STONES: Stone[] = [
  { name: "amethyst marquise", color: "#9b5de5", ior: 1.54, size: 0.18, geo: () => cut(marquise, { n: 20, keel: 0.35 }) },
  { name: "sapphire oval", color: "#2554c7", ior: 1.77, size: 0.2, geo: () => cut(oval, { n: 20 }) },
  { name: "ruby pear", color: "#d1173c", ior: 1.77, size: 0.2, geo: () => cut(pear, { n: 20, keel: 0.2 }) },
  { name: "emerald step cut", color: "#14a35a", ior: 1.58, size: 0.19, geo: () => cut(superEllipse(0.35, 1.3, 1), { n: 16, table: 0.68, star: 0.88, pav: 0.6, depth: 0.7, keel: 0.45 }) },
  { name: "yellow princess", color: "#f2c200", ior: 2.0, size: 0.19, geo: () => cut(superEllipse(0.2), { n: 16, table: 0.62, star: 0.86, depth: 0.8 }) },
  { name: "aquamarine cushion", color: "#2fc4d8", ior: 1.58, size: 0.19, geo: () => cut(superEllipse(0.6), { n: 20 }) },
];

/** A gem drawn as two shells of the same cut: the far facets, seen through the stone, in deep saturated colour; and
 *  the near facets, clear and mirror-bright, catching the studio light with a rainbow sheen (the stone's fire). This
 *  reads as a real cut stone on any background (a see-through material shows nothing when the page behind the
 *  canvas is transparent) and costs far less to draw. */
function gemMaterials(color: string, ior: number, dark: boolean) {
  const c = new THREE.Color(color);
  return {
    back: new THREE.MeshPhysicalMaterial({
      color: c.clone().multiplyScalar(0.9), side: THREE.BackSide, metalness: 0.45, roughness: 0.04, ior,
      emissive: c.clone().multiplyScalar(0.8), emissiveIntensity: dark ? 0.5 : 0.3, envMapIntensity: 1.4, flatShading: true,
    }),
    front: new THREE.MeshPhysicalMaterial({
      color: c, metalness: 0, roughness: 0, ior, specularIntensity: 1,
      transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 3.2, clearcoat: 1, clearcoatRoughness: 0,
      iridescence: 0.45, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 600], emissive: c, emissiveIntensity: 0.04,
      flatShading: true,
    }),
  };
}

/** A four-pointed glint, drawn once to a small canvas. */
function glintTexture() {
  const cv = document.createElement("canvas"); cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)"); grad.addColorStop(0.2, "rgba(255,255,255,0.5)"); grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.beginPath(); g.moveTo(32, 0); g.lineTo(34, 30); g.lineTo(64, 32); g.lineTo(34, 34); g.lineTo(32, 64); g.lineTo(30, 34); g.lineTo(0, 32); g.lineTo(30, 30); g.closePath(); g.fill();
  return new THREE.CanvasTexture(cv);
}
const GLINTS: [number, number, number][] = [[0.35, 0.3, 0.55], [-0.45, 0.22, 0.5], [0.6, 0.02, 0.45], [-0.2, 0.32, 0.6], [0.1, -0.35, 0.7]];

export function StonesCharacter({ mood, dark }: Props) {
  const root = useRef<THREE.Group>(null), turn = useRef<THREE.Group>(null), gem = useRef<THREE.Group>(null), halo = useRef<THREE.Mesh>(null), ring = useRef<THREE.Mesh>(null);
  const stones = useRef<(THREE.Group | null)[]>([]), glints = useRef<(THREE.Sprite | null)[]>([]);
  const geos = useMemo(() => ({ centre: cut(round, { n: 16 }), stones: STONES.map((s) => s.geo()) }), []);
  const tex = useMemo(glintTexture, []);
  const mats = useMemo(() => ({
    gem: gemMaterials(BRAND.brand, 2.4, dark),
    halo: new THREE.MeshBasicMaterial({ color: BRAND.brandD, transparent: true, opacity: 0.03, depthWrite: false, blending: THREE.AdditiveBlending }),
    ring: new THREE.MeshBasicMaterial({ color: BRAND.brand, transparent: true, opacity: 0, depthWrite: false }),
    stones: STONES.map((s) => gemMaterials(s.color, s.ior, dark)),
    glint: new THREE.SpriteMaterial({ map: tex, color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  }), [dark, tex]);
  const glintMats = useMemo(() => GLINTS.map(() => mats.glint.clone()), [mats]);
  useEffect(() => () => {
    geos.centre.dispose(); geos.stones.forEach((g) => g.dispose()); tex.dispose();
    [mats.gem.back, mats.gem.front, mats.halo, mats.ring, mats.glint, ...mats.stones.flatMap((m) => [m.back, m.front]), ...glintMats].forEach((m) => m.dispose());
  }, [geos, mats, tex, glintMats]);
  useTurn(turn, mood, 0.4);
  const phase = useRef(0), radius = useRef(1.55), speed = useRef(0.25);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime, d = Math.min(dt, 0.05), talking = mood === "talk", cheer = mood === "cheer", amp = voice(t, talking);
    if (root.current) root.current.position.y = Math.sin(t * 1.2) * 0.07;
    if (gem.current) {
      gem.current.rotation.y += d * (0.35 + amp * 0.9);
      gem.current.scale.setScalar(1 + amp * 0.05 + (cheer ? Math.sin(t * 10) * 0.03 : 0));
    }
    mats.gem.back.emissiveIntensity = (dark ? 0.55 : 0.35) + amp * 0.6 + (cheer ? 0.3 : 0);
    // Glints: each flashes briefly in turn as the facets catch the light (more often while it talks).
    glints.current.forEach((g, i) => {
      if (!g) return;
      const rate = talking ? 1.6 : 0.7, ph = (t * rate + i * 0.37) % 1;
      const flash = ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
      glintMats[i].opacity = flash * (0.9 + amp * 0.3);
      g.scale.setScalar(0.18 + flash * 0.22);
      glintMats[i].rotation = t * 0.6 + i;
    });
    if (halo.current) { halo.current.scale.setScalar(1.22 + amp * 0.18 + Math.sin(t * 2) * 0.03); mats.halo.opacity = 0.025 + amp * 0.06; }
    speed.current = damp(speed.current, talking ? 2.4 + amp * 1.5 : cheer ? 4.5 : mood === "think" ? 0.4 : mood === "wave" ? 1.2 : 0.25, 3, d);
    radius.current = damp(radius.current, cheer ? 1.95 : talking ? 1.55 + amp * 0.12 : 1.5, 4, d);
    // A faint orbit ring shows while the stones are moving fast.
    if (ring.current) { ring.current.scale.setScalar(radius.current); mats.ring.opacity = damp(mats.ring.opacity, talking || cheer ? 0.18 : 0, 4, d); ring.current.visible = mats.ring.opacity > 0.01 && mood !== "think" && mood !== "wave"; }
    phase.current += d * speed.current;
    const tilt = 0.42;
    stones.current.forEach((s, i) => {
      if (!s) return;
      const a = phase.current + (i / STONES.length) * Math.PI * 2;
      let x: number, y: number, z: number;
      if (mood === "think") { y = Math.sin(a) * radius.current * 0.9; z = Math.cos(a) * 0.4; x = Math.cos(a) * radius.current * 0.35 + 0.9; }
      else if (mood === "wave") { x = -1.5 + i * 0.6; y = 0.9 + Math.sin(t * 6 - i * 0.8) * 0.25; z = 0.5; }
      else { x = Math.cos(a) * radius.current; y = Math.sin(a) * radius.current * Math.sin(tilt) + Math.sin(t * 1.4 + i) * 0.06; z = Math.sin(a) * radius.current * Math.cos(tilt); }
      s.position.set(damp(s.position.x, x, 8, d), damp(s.position.y, y, 8, d), damp(s.position.z, z, 8, d));
      // Each tumbles slowly, table toward the light now and then, so its facets flash.
      s.rotation.set(0.5 + 0.4 * Math.sin(t * 0.7 + i), t * 0.9 + i * 0.7, 0.3 * Math.sin(t * 0.5 + i * 2));
      const pulse = talking ? Math.max(0, Math.sin(t * 6 - i * 1.05)) : 0;
      s.scale.setScalar(STONES[i].size * (1 + pulse * 0.3 + (cheer ? 0.2 : 0)));
      mats.stones[i].back.emissiveIntensity = (dark ? 0.55 : 0.35) + pulse * 0.8;
    });
  });
  return (
    <group ref={root}>
      <group ref={turn}>
        {dark && <mesh ref={halo} material={mats.halo}><sphereGeometry args={[1, 32, 32]} /></mesh>}
        {/* The centre stone, tipped so its table and crown face the viewer. */}
        <group rotation={[0.38, 0, 0]}>
          <group ref={gem} scale={0.95}>
            <mesh geometry={geos.centre} material={mats.gem.back} />
            <mesh geometry={geos.centre} material={mats.gem.front} />
          </group>
          {GLINTS.map((p, i) => <sprite key={i} ref={(el) => { glints.current[i] = el; }} material={glintMats[i]} position={p} />)}
        </group>
      </group>
      <mesh ref={ring} material={mats.ring} rotation={[Math.PI / 2 - 0.42, 0, 0]}><torusGeometry args={[1, 0.006, 6, 96]} /></mesh>
      {STONES.map((s, i) => (
        <group key={s.name} ref={(el) => { stones.current[i] = el; }} scale={s.size}>
          <mesh geometry={geos.stones[i]} material={mats.stones[i].back} />
          <mesh geometry={geos.stones[i]} material={mats.stones[i].front} />
        </group>
      ))}
    </group>
  );
}
