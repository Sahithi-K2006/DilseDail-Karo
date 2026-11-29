"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { demoFamily } from "./demoData.ts";
import { familySchema, type CallRecord, type Consent, type EmergencyEvent, type Family, type PublicMessage } from "./types.ts";

/** A call as kept in this browser: the summary plus what happened to its WhatsApp message. */
export type StoredCall = CallRecord & { message?: PublicMessage | null; skipped?: string; family?: Pick<Family, "callName" | "childName" | "parentPhone" | "childWhatsApp"> };

// Browser copy for an instant UI. The server keeps summaries, verified numbers, messages and voice notes.
type State = {
  family: Family;
  consent: Consent | null;
  introNote: string | null; // child's intro voice note (data URL), played on the first call
  queuedNote: string | null; // child's reply, played on the next call then deleted
  calls: StoredCall[];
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

  // Re-sync the family once per visit: demo storage (server memory) forgets it on restart or on a new server instance.
  useEffect(() => {
    if (!loaded) return;
    fetch("/api/family", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ family: state.family }) }).catch(() => {});
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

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
