"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { usePrefs } from "@/lib/prefs";

// three.js loads only when a scene is switched on (and never on the server).
const Hero = dynamic(() => import("./HeroScene"), { ssr: false });
const Safety = dynamic(() => import("./SafetyScene"), { ssr: false });
const Robot = dynamic(() => import("./CursorRobot"), { ssr: false });

/**
 * Mounts a canvas the first time it scrolls near the screen (one created while paused never starts drawing),
 * then pauses it whenever it is off screen so it costs nothing.
 */
function useOnScreen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => {
      setOn(e.isIntersecting);
      if (e.isIntersecting) setSeen(true);
    }, { rootMargin: "100px" });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return [ref, on, seen] as const;
}

export function HeroScene3D({ eventSource }: { eventSource: React.RefObject<HTMLElement | null> }) {
  const { scenes, ready } = usePrefs();
  const [ref, on, seen] = useOnScreen<HTMLDivElement>();
  return <div ref={ref} className="absolute inset-0">{ready && scenes && seen && <Hero eventSource={eventSource} active={on} />}</div>;
}

export function SafetyScene3D() {
  const { scenes, ready } = usePrefs();
  const [ref, on, seen] = useOnScreen<HTMLDivElement>();
  if (ready && !scenes) return null;
  return <div ref={ref} className="h-56 w-full md:h-64">{ready && seen && <Safety active={on} />}</div>;
}

export function RobotLayer() {
  const { robot, ready, finePointer } = usePrefs();
  return ready && robot && finePointer ? <Robot /> : null;
}
