"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefs } from "@/lib/prefs";

/** Fades content up as it scrolls into view. Visible without JavaScript; only below-the-fold content is hidden first. */
export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "hidden" | "in">("static");
  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: leave it
    setState("hidden");
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setState("in"), io.disconnect()), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`${className} ${state === "static" ? "" : `reveal ${state === "in" ? "in" : ""}`}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** Card that tilts toward the pointer in 3D. Off when 3D scenes are switched off. */
export function Tilt({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { scenes } = usePrefs();
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    if (!scenes || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `perspective(900px) rotateX(${-y * 9}deg) rotateY(${x * 11}deg) translateZ(6px)`;
    ref.current.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
    ref.current.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
  };
  const leave = () => ref.current && (ref.current.style.transform = "");
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`tilt ${className}`}>
      {children}
    </div>
  );
}
