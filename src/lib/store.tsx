"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { demoFamily } from "./demoData.ts";
import { familySchema, type CallRecord, type Consent, type EmergencyEvent, type Family } from "./types.ts";

// ponytail: browser-only storage until Phase 3 adds the database.
type State = {
  family: Family;
  consent: Consent | null;
  introNote: string | null; // child's intro voice note (data URL), played on the first call
  queuedNote: string | null; // child's reply, played on the next call then deleted
  calls: CallRecord[];
  emergencies: EmergencyEvent[];
};
type Patch = Partial<State> | ((s: State) => Partial<State>);
type Store = State & { update: (p: Patch) => void; reset: () => void; loaded: boolean };

const KEY = "dsdk:v1";
const initial: State = { family: demoFamily, consent: null, introNote: null, queuedNote: null, calls: [], emergencies: [] };
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved) {
        const fam = familySchema.safeParse(saved.family);
        setState({ ...initial, ...saved, family: fam.success ? fam.data : demoFamily });
      }
    } catch {
      /* private mode or corrupt data: start from the demo family */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* quota or private mode: state still lives for this session */
    }
  }, [state, loaded]);

  const update = useCallback((p: Patch) => setState((s) => ({ ...s, ...(typeof p === "function" ? p(s) : p) })), []);
  const reset = useCallback(() => setState(initial), []);
  const value = useMemo(() => ({ ...state, update, reset, loaded }), [state, update, reset, loaded]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
