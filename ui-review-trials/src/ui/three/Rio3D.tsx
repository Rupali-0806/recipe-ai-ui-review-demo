// Rio, the app's learning guide, as a real-time 3D character (three.js via
// react-three-fiber). Built from geometry rather than a downloaded model, so
// it weighs a few kilobytes, needs no licence, works offline in schools and
// matches the 2D Rio exactly: a glossy indigo orb with a friendly face and the
// little yellow spark of an idea on her antenna.
//
// Moods: idle (bobs, blinks), talk (mouth moves, a soft
// glow), cheer (jumps, spins, both hands up), think (eyes up, hand to chin),
// wave (waves hello). Tapping her makes her giggle-bounce. In every mood she
// turns to look at the pointer, wherever it is on the screen (ui/pointer; when
// thinking, tilted a little up), and looks back to the front when it rests.
//
// Loaded lazily through ui/junior/Rio.tsx, which falls back to the 2D avatar
// when WebGL is unavailable or the device asks for reduced motion.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { lookFrom } from "@/ui/pointer";
import { GemCharacter, GumCharacter, StonesCharacter } from "./RioVariants";

export type RioMood = "idle" | "talk" | "cheer" | "think" | "wave";

const BODY = "#5a44ee";
const BODY_DEEP = "#3b2fb0";

/** A soft studio light for reflections, generated on the GPU — no HDR download. */
export function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.6;
    scene.environment = env;
    return () => { scene.environment = null; env.dispose(); pmrem.dispose(); };
  }, [gl, scene]);
  return null;
}

function starShape(outer: number, inner: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/** A soft round shadow on the floor under Rio (a radial-gradient texture on a plane). */
function FloorShadow({ dark }: { dark: boolean }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, -1.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.6, 2.6]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} opacity={dark ? 0.55 : 0.28} color={dark ? "#000000" : "#2e2482"} />
    </mesh>
  );
}

export function Character({ mood, dark }: { mood: RioMood; dark: boolean }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const pupils = useRef<THREE.Group>(null);
  const mouthSmile = useRef<THREE.Mesh>(null);
  const mouthTalk = useRef<THREE.Mesh>(null);
  const handL = useRef<THREE.Mesh>(null);
  const handR = useRef<THREE.Mesh>(null);
  const antenna = useRef<THREE.Group>(null);
  const spark = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Mesh>(null);
  const pokeAt = useRef(-10);
  const pokeReq = useRef(false);
  const blinkAt = useRef(2);

  const mats = useMemo(() => ({
    body: new THREE.MeshPhysicalMaterial({ color: BODY, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.35, sheenColor: new THREE.Color("#b3a8ff"), sheenRoughness: 0.5, envMapIntensity: 0.45 }),
    white: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.15, clearcoat: 1 }),
    pupil: new THREE.MeshStandardMaterial({ color: "#1c1550", roughness: 0.3 }),
    shine: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    cheek: new THREE.MeshBasicMaterial({ color: "#ff8fc0", transparent: true, opacity: 0.55, depthWrite: false }),
    mouth: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.3 }),
    mouthIn: new THREE.MeshStandardMaterial({ color: "#2a1b6e", roughness: 0.6 }),
    stalk: new THREE.MeshPhysicalMaterial({ color: BODY_DEEP, roughness: 0.3, clearcoat: 1 }),
    spark: new THREE.MeshStandardMaterial({ color: "#ffd54a", emissive: "#ffb800", emissiveIntensity: 0.9, roughness: 0.25 }),
    glow: new THREE.MeshBasicMaterial({ color: "#9d8cff", transparent: true, opacity: 0, depthWrite: false }),
  }), []);
  const starGeo = useMemo(() => new THREE.ExtrudeGeometry(starShape(0.16, 0.07), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 }), []);
  useEffect(() => () => { Object.values(mats).forEach((m) => m.dispose()); starGeo.dispose(); }, [mats, starGeo]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const d = Math.min(dt, 0.05);
    const lerp = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k * d));
    if (!root.current || !body.current) return;
    if (pokeReq.current) { pokeReq.current = false; pokeAt.current = t; }

    // Bob, and a giggle-bounce after a tap.
    const since = t - pokeAt.current;
    const giggle = since < 0.9 ? Math.sin(since * 18) * Math.exp(-since * 4) * 0.12 : 0;
    const cheer = mood === "cheer";
    const hop = cheer ? Math.abs(Math.sin(t * 5)) * 0.32 : 0;
    root.current.position.y = Math.sin(t * 1.6) * 0.06 + hop + giggle;
    body.current.scale.set(1 + giggle * 0.6, 1 - giggle * 0.6 + (cheer ? Math.sin(t * 10) * 0.015 : 0), 1 + giggle * 0.6);

    // Head follows the pointer anywhere on the screen; thinking looks up and away; cheering spins.
    const g = lookFrom(state.gl.domElement.getBoundingClientRect());
    // Thinking still follows the pointer, just tilted a little up and away (as if pondering).
    const lookX = mood === "think" ? g.x * 0.5 - 0.12 : g.x * 0.62;
    const lookY = mood === "think" ? 0.18 + g.y * 0.3 : g.y * 0.42;
    body.current.rotation.y = cheer ? body.current.rotation.y + d * 4 : lerp(body.current.rotation.y % (Math.PI * 2), lookX * 0.8, 6);
    body.current.rotation.x = lerp(body.current.rotation.x, -lookY * 0.5, 6);
    body.current.rotation.z = lerp(body.current.rotation.z, mood === "think" ? 0.12 : Math.sin(t * 0.9) * 0.03, 4);

    // Pupils glance with the look.
    if (pupils.current) {
      pupils.current.position.x = lerp(pupils.current.position.x, lookX * 0.075, 10);
      pupils.current.position.y = lerp(pupils.current.position.y, lookY * 0.08, 10);
    }

    // Blink every few seconds (twice now and then).
    if (eyes.current) {
      if (t > blinkAt.current + 0.16) blinkAt.current = t + 2.2 + Math.random() * 2.8;
      const b = t > blinkAt.current ? Math.sin(((t - blinkAt.current) / 0.16) * Math.PI) : 0;
      const happy = cheer ? 0.45 : 1;
      eyes.current.scale.y = Math.max(0.08, (1 - b * 0.92) * happy);
    }

    // Mouth: a smile, or talking.
    const talking = mood === "talk";
    if (mouthSmile.current) mouthSmile.current.visible = !talking;
    if (mouthTalk.current) {
      mouthTalk.current.visible = talking;
      const open = 0.35 + Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3)) * 0.9;
      mouthTalk.current.scale.y = talking ? open : 0.3;
    }

    // Hands: rest at the sides, wave hello, both up to cheer, one to the chin to think.
    if (handL.current && handR.current) {
      const restY = -0.42 + Math.sin(t * 1.6 + 1) * 0.04;
      let ly = restY, ry = restY, lx = -1.18, rx = 1.18, lz = 0.25, rz = 0.25;
      if (mood === "wave" || since < 0.9) { ry = 0.55 + Math.sin(t * 9) * 0.1; rx = 1.15 + Math.sin(t * 9) * 0.18; }
      if (cheer) { ly = 0.75 + Math.sin(t * 10) * 0.08; ry = 0.75 + Math.sin(t * 10 + 1) * 0.08; lx = -1.1; rx = 1.1; }
      if (mood === "think") { rx = 0.55; ry = -0.72; rz = 0.95; }
      handL.current.position.set(lerp(handL.current.position.x, lx, 8), lerp(handL.current.position.y, ly, 8), lerp(handL.current.position.z, lz, 8));
      handR.current.position.set(lerp(handR.current.position.x, rx, 8), lerp(handR.current.position.y, ry, 8), lerp(handR.current.position.z, rz, 8));
    }

    // Antenna sways behind the head's motion; the spark spins and glows.
    if (antenna.current) {
      antenna.current.rotation.z = Math.sin(t * 2.2) * 0.12 - body.current.rotation.z * 0.6 + giggle * 2;
      antenna.current.rotation.x = Math.sin(t * 1.7) * 0.08;
    }
    if (spark.current) {
      spark.current.rotation.y += d * (cheer ? 6 : 1.4);
      const m = spark.current.material as THREE.MeshStandardMaterial;
      m.emissiveIntensity = 0.7 + Math.sin(t * 3) * 0.25 + (talking ? 0.4 : 0);
    }
    if (glow.current) {
      const m = glow.current.material as THREE.MeshBasicMaterial;
      m.opacity = lerp(m.opacity, talking ? 0.16 + Math.sin(t * 6) * 0.05 : dark ? 0.08 : 0, 5);
      glow.current.scale.setScalar(1.25 + (talking ? Math.sin(t * 6) * 0.04 : 0));
    }
  });

  return (
    <group ref={root}>
      <group ref={body} onClick={(e) => { e.stopPropagation(); pokeReq.current = true; }}
        onPointerOver={() => document.body.classList.add("cursor-pointer")} onPointerOut={() => document.body.classList.remove("cursor-pointer")}>
        <mesh ref={glow} material={mats.glow}><sphereGeometry args={[1, 32, 32]} /></mesh>
        <mesh material={mats.body} castShadow><sphereGeometry args={[1, 64, 64]} /></mesh>

        {/* No face: Rio is an orb; talking shows in her glow and spark. */}

        <group ref={antenna} position={[0.18, 0.96, 0]}>
          <mesh material={mats.stalk} position={[0, 0.16, 0]}><cylinderGeometry args={[0.025, 0.035, 0.34, 12]} /></mesh>
          <mesh ref={spark} material={mats.spark} geometry={starGeo} position={[0, 0.4, -0.03]} />
        </group>
      </group>

      <mesh ref={handL} material={mats.body} position={[-1.18, -0.42, 0.25]} scale={0.2}><sphereGeometry args={[1, 32, 32]} /></mesh>
      <mesh ref={handR} material={mats.body} position={[1.18, -0.42, 0.25]} scale={0.2}><sphereGeometry args={[1, 32, 32]} /></mesh>
    </group>
  );
}

/** Which Rio to draw: the original orb, or the grade-band characters (RioVariants.tsx). */
export type RioVariant = "orb" | "gum" | "gem" | "stones";

export default function Rio3D({ mood = "idle", dark = false, variant = "orb", className, style, onReady }: {
  mood?: RioMood; dark?: boolean; variant?: RioVariant; className?: string; style?: React.CSSProperties;
  /** Called once the first frame has been drawn, so a placeholder can step aside. */
  onReady?: () => void;
}) {
  // Pause rendering while off screen, so a page full of content costs nothing extra.
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className={className} style={style} aria-hidden="true">
      <Canvas frameloop={visible ? "always" : "never"} dpr={[1, 1.75]} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
        camera={{ position: [0, 0.2, 6.3], fov: 32 }}
        onCreated={() => requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))}>
        <StudioEnvironment />
        <ambientLight intensity={dark ? 0.35 : 0.55} />
        <hemisphereLight args={["#ffffff", "#7d6cff", dark ? 0.5 : 0.7]} />
        <directionalLight position={[3, 4, 5]} intensity={dark ? 1.7 : 2.1} />
        <directionalLight position={[-4, 2, -3]} intensity={dark ? 3 : 1.6} color={dark ? "#7cc8ff" : "#a8e1ff"} />
        <group position={[0, -0.05, 0]}>
          {variant === "gum" ? <GumCharacter mood={mood} dark={dark} />
            : variant === "gem" ? <GemCharacter mood={mood} dark={dark} />
            : variant === "stones" ? <group scale={0.92}><StonesCharacter mood={mood} dark={dark} /></group>
            : <Character mood={mood} dark={dark} />}
        </group>
        <FloorShadow dark={dark} />
      </Canvas>
    </div>
  );
}
