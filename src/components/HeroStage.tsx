"use client";

import { useRef } from "react";
import { HeroScene3D } from "./three/Scenes";

/** Hero section with the floating 3D scene behind the right side; the whole hero steers it. */
export function HeroStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  return (
    <section ref={ref} className="relative">
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[58%] md:block" aria-hidden>
        <HeroScene3D eventSource={ref} />
      </div>
      <div className="relative">{children}</div>
    </section>
  );
}
