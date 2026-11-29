"use client";

import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import { Shape, type Group } from "three";

const C = { paper: "#F6F1E7", ink: "#1E1B18", marigold: "#E8A33D", leaf: "#4F7C5A" };

/** A shield with a lock: turns to face the pointer, spins when you hover it. */
function ShieldLock() {
  const g = useRef<Group>(null);
  const [hover, setHover] = useState(false);
  const spin = useRef(0);
  const shape = useMemo(() => {
    const s = new Shape();
    s.moveTo(0, 1.1);
    s.bezierCurveTo(0.45, 0.95, 0.75, 0.95, 0.9, 0.85);
    s.bezierCurveTo(0.95, 0.1, 0.6, -0.65, 0, -1.1);
    s.bezierCurveTo(-0.6, -0.65, -0.95, 0.1, -0.9, 0.85);
    s.bezierCurveTo(-0.75, 0.95, -0.45, 0.95, 0, 1.1);
    return s;
  }, []);
  useFrame((st, dt) => {
    if (!g.current) return;
    spin.current += dt * (hover ? 3.2 : 0);
    g.current.rotation.y = st.pointer.x * 0.5 + spin.current;
    g.current.rotation.x = -st.pointer.y * 0.3;
  });
  return (
    <group ref={g} onPointerOver={() => setHover(true)} onPointerOut={() => setHover(false)}>
      <mesh position={[0, 0, -0.12]}>
        <extrudeGeometry args={[shape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 }]} />
        <meshStandardMaterial color={C.leaf} roughness={0.35} metalness={0.1} />
      </mesh>
      <RoundedBox args={[0.7, 0.55, 0.22]} radius={0.08} position={[0, -0.15, 0.25]}>
        <meshStandardMaterial color={C.paper} roughness={0.5} />
      </RoundedBox>
      <mesh position={[0, 0.2, 0.25]}>
        <torusGeometry args={[0.22, 0.06, 12, 32, Math.PI]} />
        <meshStandardMaterial color={C.paper} />
      </mesh>
      <mesh position={[0, -0.13, 0.37]}>
        <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
      <mesh position={[0, -0.22, 0.37]}>
        <boxGeometry args={[0.04, 0.14, 0.03]} />
        <meshStandardMaterial color={C.ink} />
      </mesh>
    </group>
  );
}

export default function SafetyScene({ active }: { active: boolean }) {
  return (
    <Canvas camera={{ position: [0, 0, 4.2], fov: 40 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} frameloop={active ? "always" : "never"} aria-hidden>
      <ambientLight intensity={0.9} />
      <directionalLight position={[2, 3, 4]} intensity={1.7} />
      <directionalLight position={[-3, -1, 2]} intensity={0.5} color={C.marigold} />
      <Float speed={1.6} rotationIntensity={0.3} floatIntensity={0.8}>
        <ShieldLock />
      </Float>
    </Canvas>
  );
}
