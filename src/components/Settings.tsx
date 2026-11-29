"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Settings as Gear, X } from "lucide-react";
import { usePrefs, type Prefs } from "@/lib/prefs";

function Switch({ label, hint, on, onChange, disabled }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <p id={id} className="font-semibold">{label}</p>
        <p className="mt-0.5 text-sm leading-snug text-ink-soft">{hint}</p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={id} disabled={disabled} onClick={() => onChange(!on)}
        className={`relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-300 disabled:opacity-40 ${on ? "bg-leaf" : "bg-ink/25"}`}>
        <span className={`absolute size-5 rounded-full bg-paper shadow transition-transform duration-300 ${on ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );
}

/** Gear button + panel. The robot and the 3D scenes are switched off here. */
export function Settings() {
  const prefs = usePrefs();
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const toggle = (k: keyof Prefs) => (v: boolean) => prefs.set({ [k]: v });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => !panel.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={panel} className="fixed bottom-24 right-4 z-[60] md:bottom-5 md:right-5">
      {open && (
        <div role="dialog" aria-label="Settings" className="absolute bottom-14 right-0 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-paper p-5 shadow-[0_24px_50px_-20px_rgba(30,27,24,0.55)] ring-1 ring-ink/15">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Settings</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close settings" className="rounded-md p-1 text-ink-soft hover:text-ink"><X aria-hidden className="size-5" /></button>
          </div>
          <div className="mt-2 divide-y divide-ink/10">
            <Switch label="Robot buddy" hint={prefs.finePointer ? "A small robot that follows your cursor." : "Needs a mouse or trackpad."} on={prefs.robot && prefs.finePointer} onChange={toggle("robot")} disabled={!prefs.finePointer} />
            <Switch label="3D scenes" hint="Floating 3D objects and tilting cards on the home page." on={prefs.scenes} onChange={toggle("scenes")} />
          </div>
          <p className="mt-2 text-xs text-ink-soft">Saved in this browser.</p>
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Settings"
        className="grid size-12 place-items-center rounded-full bg-ink text-paper shadow-lg transition-transform duration-300 hover:rotate-45">
        <Gear aria-hidden className="size-5" />
      </button>
    </div>
  );
}
