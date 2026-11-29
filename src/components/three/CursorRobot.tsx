"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import type { Group, Mesh, MeshStandardMaterial } from "three";

const C = { paper: "#F6F1E7", ink: "#1E1B18", marigold: "#E8A33D", terracotta: "#C4532B", night: "#1F2A44" };

/**
 * Orthographic camera at zoom 1, so one world unit = one CSS pixel and the robot can sit right next to the cursor.
 * It eases toward the pointer, leans into its motion, looks at the cursor, bobs and blinks.
 */
function Robot() {
  const root = useRef<Group>(null);
  const bob = useRef<Group>(null);
  const head = useRef<Group>(null);
  const eyes = useRef<Group>(null);
  const armL = useRef<Group>(null);
  const armR = useRef<Group>(null);
  const bulb = useRef<Mesh>(null);
  const cursor = useRef({ x: 9999, y: -9999, seen: false, still: 0 });

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const c = cursor.current;
      c.x = e.clientX - window.innerWidth / 2;
      c.y = window.innerHeight / 2 - e.clientY;
      c.still = 0;
      if (!c.seen && root.current) root.current.position.set(c.x + 60, c.y - 60, 0); // appear next to the cursor
      c.seen = true;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useFrame((state, dt) => {
    const r = root.current;
    const c = cursor.current;
    if (!r || !bob.current || !head.current || !eyes.current) return;
    r.visible = c.seen;
    c.still += dt;
    const t = state.clock.elapsedTime;
    // Trail a little below-right of the cursor so it never covers what you're pointing at.
    const tx = c.x + 58;
    const ty = c.y - 66;
    const k = 1 - Math.pow(0.02, dt); // frame-rate independent easing
    const vx = (tx - r.position.x) * k;
    const vy = (ty - r.position.y) * k;
    r.position.x += vx;
    r.position.y += vy;
    r.rotation.z += (Math.max(-0.45, Math.min(0.45, -vx * 0.03)) - r.rotation.z) * 0.15; // lean into motion
    bob.current.position.y = Math.sin(t * 2.4) * 4;
    // Look at the cursor.
    const dx = c.x - r.position.x;
    const dy = c.y - r.position.y;
    head.current.rotation.y += (Math.max(-0.7, Math.min(0.7, dx * 0.01)) - head.current.rotation.y) * 0.12;
    head.current.rotation.x += (Math.max(-0.5, Math.min(0.5, -dy * 0.01)) - head.current.rotation.x) * 0.12;
    // Blink every few seconds.
    eyes.current.scale.y = t % 3.6 < 0.12 ? 0.15 : 1;
    // Wave when the cursor rests for a moment; arms swing while moving.
    const resting = c.still > 1.6;
    if (armR.current) armR.current.rotation.z = resting ? 2.4 + Math.sin(t * 9) * 0.35 : Math.sin(t * 6) * Math.min(0.6, Math.abs(vx) * 0.08);
    if (armL.current) armL.current.rotation.z = resting ? -0.2 : -Math.sin(t * 6) * Math.min(0.6, Math.abs(vx) * 0.08);
    if (bulb.current) (bulb.current.material as MeshStandardMaterial).emissiveIntensity = 0.6 + Math.sin(t * 4) * 0.4;
  });

  return (
    <group ref={root} visible={false} scale={1.3}>
      <group ref={bob}>
        {/* head */}
        <group ref={head} position={[0, 14, 0]}>
          <RoundedBox args={[46, 38, 34]} radius={11} smoothness={4}>
            <meshStandardMaterial color={C.paper} roughness={0.5} />
          </RoundedBox>
          <RoundedBox args={[36, 22, 4]} radius={6} position={[0, 1, 16.5]}>
            <meshStandardMaterial color={C.night} roughness={0.25} metalness={0.2} />
          </RoundedBox>
          <group ref={eyes} position={[0, 2, 19]}>
            <mesh position={[-8, 0, 0]}>
              <sphereGeometry args={[4.4, 20, 20]} />
              <meshStandardMaterial color={C.marigold} emissive={C.marigold} emissiveIntensity={0.9} />
            </mesh>
            <mesh position={[8, 0, 0]}>
              <sphereGeometry args={[4.4, 20, 20]} />
              <meshStandardMaterial color={C.marigold} emissive={C.marigold} emissiveIntensity={0.9} />
            </mesh>
          </group>
          {/* ears */}
          <mesh position={[-24.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[6, 6, 4, 20]} />
            <meshStandardMaterial color={C.terracotta} />
          </mesh>
          <mesh position={[24.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[6, 6, 4, 20]} />
            <meshStandardMaterial color={C.terracotta} />
          </mesh>
          {/* antenna */}
          <mesh position={[0, 25, 0]}>
            <cylinderGeometry args={[1.4, 1.4, 12, 10]} />
            <meshStandardMaterial color={C.ink} />
          </mesh>
          <mesh ref={bulb} position={[0, 33, 0]}>
            <sphereGeometry args={[4.5, 18, 18]} />
            <meshStandardMaterial color={C.terracotta} emissive={C.terracotta} emissiveIntensity={0.8} />
          </mesh>
        </group>
        {/* body */}
        <RoundedBox args={[32, 24, 24]} radius={9} position={[0, -19, 0]}>
          <meshStandardMaterial color={C.marigold} roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, -18, 12.5]}>
          <circleGeometry args={[4, 20]} />
          <meshStandardMaterial color={C.paper} />
        </mesh>
        {/* arms pivot at the shoulders */}
        <group ref={armL} position={[-17, -12, 0]}>
          <mesh position={[0, -8, 0]}>
            <capsuleGeometry args={[3.2, 11, 6, 12]} />
            <meshStandardMaterial color={C.paper} />
          </mesh>
        </group>
        <group ref={armR} position={[17, -12, 0]}>
          <mesh position={[0, -8, 0]}>
            <capsuleGeometry args={[3.2, 11, 6, 12]} />
            <meshStandardMaterial color={C.paper} />
          </mesh>
        </group>
        {/* hover glow */}
        <mesh position={[0, -38, 0]} rotation={[-Math.PI / 2.4, 0, 0]}>
          <circleGeometry args={[11, 24]} />
          <meshBasicMaterial color={C.marigold} transparent opacity={0.35} />
        </mesh>
      </group>
    </group>
  );
}

export default function CursorRobot() {
  return (
    <Canvas
      orthographic
      camera={{ zoom: 1, position: [0, 0, 600], near: 1, far: 2000 }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true }}
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 55 }}
      aria-hidden
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[200, 300, 500]} intensity={1.6} />
      <Robot />
    </Canvas>
  );
}
