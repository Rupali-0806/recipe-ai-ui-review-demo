// Glossy 3D shapes floating slowly behind the junior pages: spheres, rings
// (tori), rounded cubes and a capsule in the look's pastel colours. They sit
// around the edges of the screen so the content in the middle stays clear,
// bob and turn gently, and lean a little towards the pointer for depth.
// Loaded lazily by ui/junior/Backdrop.tsx only where there is room for them
// (not behind full-screen lessons), and never for reduced motion.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Kind = "sphere" | "torus" | "cube" | "capsule";
type Shape = { kind: Kind; pos: [number, number, number]; scale: number; color: string; speed: number; phase: number; spin: [number, number, number] };

// x/y in "viewport units" (-1…1, scaled to the canvas aspect), z for depth.
const SHAPES: Shape[] = [
  { kind: "sphere", pos: [-0.92, 0.62, -1], scale: 0.62, color: "#8b7bff", speed: 0.5, phase: 0.0, spin: [0, 0, 0] },
  { kind: "torus", pos: [0.9, 0.7, -2], scale: 0.55, color: "#ffb38a", speed: 0.4, phase: 1.3, spin: [0.25, 0.35, 0] },
  { kind: "cube", pos: [0.95, -0.35, -0.5], scale: 0.42, color: "#7cc4ff", speed: 0.45, phase: 2.1, spin: [0.2, 0.3, 0.1] },
  { kind: "sphere", pos: [-0.78, -0.62, -1.5], scale: 0.4, color: "#7fe0b5", speed: 0.6, phase: 3.4, spin: [0, 0, 0] },
  { kind: "capsule", pos: [-0.98, 0.0, -2.5], scale: 0.36, color: "#ff9ec4", speed: 0.5, phase: 4.2, spin: [0.1, 0, 0.3] },
  { kind: "torus", pos: [0.55, -0.8, -2.8], scale: 0.34, color: "#ffd36b", speed: 0.55, phase: 5.0, spin: [0.3, 0.2, 0] },
  { kind: "sphere", pos: [0.25, 0.92, -3.5], scale: 0.26, color: "#ffb38a", speed: 0.7, phase: 0.8, spin: [0, 0, 0] },
  { kind: "cube", pos: [-0.35, -0.95, -3.2], scale: 0.24, color: "#8b7bff", speed: 0.6, phase: 2.7, spin: [0.3, 0.2, 0.2] },
];

function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.75;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return null;
}

function Floater({ s, dark, geos }: { s: Shape; dark: boolean; geos: Record<Kind, THREE.BufferGeometry> }) {
  const ref = useRef<THREE.Mesh>(null);
  const { viewport, pointer } = useThree();
  const mat = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: s.color, roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12,
    sheen: 0.5, sheenColor: new THREE.Color("#ffffff"), transparent: true, opacity: dark ? 0.9 : 0.95,
    emissive: new THREE.Color(s.color), emissiveIntensity: dark ? 0.32 : 0.04,
  }), [s.color, dark]);
  useEffect(() => () => mat.dispose(), [mat]);

  useFrame((state) => {
    const m = ref.current;
    if (!m) return;
    const t = state.clock.elapsedTime * s.speed + s.phase;
    const depth = 1 + s.pos[2] * -0.12;
    const vw = viewport.getCurrentViewport(state.camera, new THREE.Vector3(0, 0, s.pos[2])).width;
    const vh = viewport.getCurrentViewport(state.camera, new THREE.Vector3(0, 0, s.pos[2])).height;
    m.position.set(
      s.pos[0] * vw * 0.5 + Math.sin(t * 0.7) * 0.12 + pointer.x * 0.12 / depth,
      s.pos[1] * vh * 0.5 + Math.sin(t) * 0.18 + pointer.y * 0.1 / depth,
      s.pos[2],
    );
    m.rotation.x = s.spin[0] * state.clock.elapsedTime + Math.sin(t * 0.5) * 0.2;
    m.rotation.y = s.spin[1] * state.clock.elapsedTime;
    m.rotation.z = s.spin[2] * state.clock.elapsedTime;
  });

  return <mesh ref={ref} geometry={geos[s.kind]} material={mat} scale={s.scale} />;
}

export default function Shapes3D({ dark = false }: { dark?: boolean }) {
  const geos = useMemo<Record<Kind, THREE.BufferGeometry>>(() => ({
    sphere: new THREE.SphereGeometry(1, 48, 48),
    torus: new THREE.TorusGeometry(0.8, 0.32, 32, 72),
    cube: new RoundedBoxGeometry(1.3, 1.3, 1.3, 6, 0.28),
    capsule: new THREE.CapsuleGeometry(0.5, 0.9, 12, 24),
  }), []);
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos]);

  return (
    <Canvas dpr={[1, 1.25]} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} camera={{ position: [0, 0, 6], fov: 45 }}
      style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      <Environment />
      <ambientLight intensity={dark ? 0.35 : 0.6} />
      <directionalLight position={[4, 5, 6]} intensity={dark ? 1.2 : 1.6} />
      <directionalLight position={[-5, -2, 3]} intensity={dark ? 1.6 : 0.6} color={dark ? "#8f7bff" : "#ffd9c2"} />
      {SHAPES.map((s, i) => <Floater key={i} s={s} dark={dark} geos={geos} />)}
    </Canvas>
  );
}
