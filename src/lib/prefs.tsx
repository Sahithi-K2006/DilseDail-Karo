"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** Site-wide visual preferences, kept in this browser. Changed from the Settings panel. */
export type Prefs = { robot: boolean; scenes: boolean };
type Ctx = Prefs & { set: (p: Partial<Prefs>) => void; ready: boolean; finePointer: boolean };

const KEY = "dsdk:prefs";
const PrefsCtx = createContext<Ctx>({ robot: false, scenes: false, set: () => {}, ready: false, finePointer: false });

export function PrefsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ robot: false, scenes: false });
  const [ready, setReady] = useState(false);
  const [finePointer, setFinePointer] = useState(false);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(pointer: fine)").matches;
    setFinePointer(fine);
    let saved: Partial<Prefs> = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    } catch {
      /* private mode */
    }
    // Defaults: motion-heavy things are off for people who asked for less motion; the robot needs a mouse.
    setPrefs({ robot: saved.robot ?? (!reduced && fine), scenes: saved.scenes ?? !reduced });
    setReady(true);
  }, []);

  const set = useCallback((p: Partial<Prefs>) => {
    setPrefs((cur) => {
      const next = { ...cur, ...p };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* still applies for this visit */
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ...prefs, set, ready, finePointer }), [prefs, set, ready, finePointer]);
  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export const usePrefs = () => useContext(PrefsCtx);
