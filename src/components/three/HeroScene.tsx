"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import { Shape, type Group, type Mesh, type MeshBasicMaterial } from "three";

const C = { paper: "#F6F1E7", ink: "#1E1B18", soft: "#4a443d", marigold: "#E8A33D", terracotta: "#C4532B", night: "#1F2A44", leaf: "#4F7C5A" };

/** The old keypad phone Amma answers. Click it to ring. */
function KeypadPhone({ onRing }: { onRing: () => void }) {
  const g = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  useFrame((s, dt) => {
    if (!g.current) return;
    const target = hover ? 1.12 : 1;
    g.current.scale.setScalar(g.current.scale.x + (target - g.current.scale.x) * Math.min(1, dt * 8));
  });
  const keys = useMemo(() => Array.from({ length: 12 }, (_, i) => [((i % 3) - 1) * 0.3, -0.25 - Math.floor(i / 3) * 0.22] as const), []);
  return (
    <group
      ref={g}
      onPointerOver={(e) => (e.stopPropagation(), setHover(true), (document.body.style.cursor = "pointer"))}
      onPointerOut={() => (setHover(false), (document.body.style.cursor = ""))}
      onClick={(e) => (e.stopPropagation(), onRing())}
    >
      <RoundedBox args={[1.15, 2.3, 0.32]} radius={0.16} smoothness={4}>
        <meshStandardMaterial color={C.night} roughness={0.35} metalness={0.15} />
      </RoundedBox>
      <RoundedBox args={[0.82, 0.62, 0.02]} radius={0.06} position={[0, 0.58, 0.17]}>
        <meshStandardMaterial color={C.marigold} emissive={C.marigold} emissiveIntensity={hover ? 0.9 : 0.45} />
      </RoundedBox>
      {keys.map(([x, y], i) => (
        <RoundedBox key={i} args={[0.22, 0.14, 0.05]} radius={0.04} position={[x, y, 0.17]}>
          <meshStandardMaterial color={i === 9 ? C.leaf : i === 11 ? C.terracotta : C.paper} />
        </RoundedBox>
      ))}
      <mesh position={[0.36, 1.32, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.4, 12]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
    </group>
  );
}

/** Rings of sound leaving the phone. A click sends a stronger burst. */
function SoundRings({ burst }: { burst: number }) {
  const rings = useRef<(Mesh | null)[]>([]);
  const lastBurst = useRef(0);
  const boost = useRef(0);
  useFrame((s, dt) => {
    if (burst !== lastBurst.current) {
      lastBurst.current = burst;
      boost.current = 1;
    }
    boost.current = Math.max(0, boost.current - dt * 0.6);
    const speed = 0.35 + boost.current * 1.2;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const p = (s.clock.elapsedTime * speed + i / 3) % 1;
      m.scale.setScalar(0.6 + p * 2.6);
      (m.material as MeshBasicMaterial).opacity = (1 - p) * (0.45 + boost.current * 0.5);
    });
  });
  return (
    <group position={[0, 0.2, -0.1]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(m) => void (rings.current[i] = m)}>
          <torusGeometry args={[0.9, 0.025, 8, 64]} />
          <meshBasicMaterial color={C.marigold} transparent opacity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/** A paper note: what Amma doesn't say on the phone. */
function Note({ tint = C.terracotta }: { tint?: string }) {
  return (
    <group>
      <RoundedBox args={[1.1, 0.78, 0.03]} radius={0.04}>
        <meshStandardMaterial color={C.paper} roughness={0.9} />
      </RoundedBox>
      {[0.18, 0, -0.18].map((y, i) => (
        <mesh key={y} position={[-0.05 + (i === 2 ? -0.12 : 0), y, 0.02]}>
          <boxGeometry args={[i === 2 ? 0.5 : 0.75, 0.05, 0.01]} />
          <meshStandardMaterial color={C.soft} />
        </mesh>
      ))}
      <mesh position={[0.42, 0.25, 0.025]}>
        <circleGeometry args={[0.07, 16]} />
        <meshStandardMaterial color={tint} />
      </mesh>
    </group>
  );
}

function Marigold({ color = C.marigold }: { color?: string }) {
  const petals = useMemo(() => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2), []);
  return (
    <group>
      {petals.map((a) => (
        <mesh key={a} position={[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0]} scale={[1, 0.6, 0.6]}>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
      ))}
      <mesh>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial color={C.terracotta} />
      </mesh>
    </group>
  );
}

function Heart() {
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(0, -0.35);
    s.bezierCurveTo(-0.6, 0.05, -0.35, 0.55, 0, 0.25);
    s.bezierCurveTo(0.35, 0.55, 0.6, 0.05, 0, -0.35);
    return s;
  }, []);
  return (
    <mesh>
      <extrudeGeometry args={[shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }]} />
      <meshStandardMaterial color={C.terracotta} roughness={0.4} />
    </mesh>
  );
}

/** Whole scene leans gently toward the pointer. */
function Rig({ children }: { children: React.ReactNode }) {
  const g = useRef<Group>(null);
  useFrame((s) => {
    if (!g.current) return;
    g.current.rotation.y += (s.pointer.x * 0.35 - g.current.rotation.y) * 0.05;
    g.current.rotation.x += (-s.pointer.y * 0.2 - g.current.rotation.x) * 0.05;
  });
  return <group ref={g}>{children}</group>;
}

export default function HeroScene({ eventSource, active }: { eventSource: React.RefObject<HTMLElement | null>; active: boolean }) {
  const [burst, setBurst] = useState(0);
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 40 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? "always" : "never"}
      eventSource={eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client"
      aria-hidden
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <directionalLight position={[-4, -2, 2]} intensity={0.4} color={C.marigold} />
      <Rig>
        <group position={[0.85, 0.75, 0]} scale={0.9}>
          <Float speed={1.4} rotationIntensity={0.35} floatIntensity={0.6}>
            <group rotation={[0.05, -0.35, 0.08]}>
              <KeypadPhone onRing={() => setBurst((b) => b + 1)} />
              <SoundRings burst={burst} />
            </group>
          </Float>
        </group>
        <Float speed={1.1} rotationIntensity={0.6} floatIntensity={1.1} position={[-1.6, 1.35, -0.6]}>
          <group rotation={[0.1, 0.4, -0.15]}><Note /></group>
        </Float>
        <Float speed={0.9} rotationIntensity={0.7} floatIntensity={1.2} position={[2.4, -1.25, -0.8]}>
          <group rotation={[-0.1, -0.5, 0.2]}><Note tint={C.leaf} /></group>
        </Float>
        <Float speed={1.3} rotationIntensity={0.5} floatIntensity={0.9} position={[2.5, 1.5, -1.2]}>
          <group rotation={[0, -0.4, 0.3]} scale={0.8}><Note tint={C.marigold} /></group>
        </Float>
        <Float speed={2} rotationIntensity={1.2} floatIntensity={1.4} position={[-1.9, -1.2, 0.3]}>
          <Marigold />
        </Float>
        <Float speed={1.7} rotationIntensity={1.2} floatIntensity={1.4} position={[1.9, 0.2, 1]} scale={0.7}>
          <Marigold color="#d98f2b" />
        </Float>
        <Float speed={1.5} rotationIntensity={1} floatIntensity={1.6} position={[-0.9, -2, -0.5]} scale={0.8}>
          <Heart />
        </Float>
      </Rig>
    </Canvas>
  );
}
