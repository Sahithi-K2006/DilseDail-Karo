"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Eye, EyeOff, Mic, Plus, Square, Trash2, RotateCcw, Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { useRecorder } from "@/lib/voice";
import { familySchema, languages, type Family, type Lang } from "@/lib/types";
import { demoFamilyFor } from "@/lib/demoData";
import { VerifyNumber } from "@/components/VerifyNumber";

const input =
  "w-full rounded-lg border border-ink/25 bg-white/70 px-3 py-2.5 text-[15px] transition-colors duration-300 focus:border-terracotta focus:outline-none";

function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      {children(id)}
      {hint && !error && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-sm font-medium text-terracotta-deep">{error}</p>}
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-5 border-t-2 border-ink pt-5 md:grid-cols-[220px_1fr] md:gap-10">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="font-display text-2xl leading-tight" aria-hidden>{title}</h2>
        {note && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{note}</p>}
      </div>
      <div className="grid gap-4">{children}</div>
    </fieldset>
  );
}

export default function SetupPage() {
  const store = useStore();
  const [draft, setDraft] = useState<Family>(store.family);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [serverFailed, setServerFailed] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const recorder = useRecorder(60);

  // Pick up the saved family once localStorage has loaded.
  useEffect(() => {
    if (store.loaded) setDraft(store.family);
  }, [store.loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Family>(k: K, v: Family[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setSaved(false);
  };
  const err = (path: string) => errors[path];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = familySchema.safeParse({ ...draft, conditions: draft.conditions.map((c) => c.trim()).filter(Boolean) });
    if (!r.success) {
      const map: Record<string, string> = {};
      for (const i of r.error.issues) map[i.path.join(".")] ??= i.message;
      setErrors(map);
      setSaved(false);
      return;
    }
    setErrors({});
    store.update({ family: r.data });
    setSaved(true);
    const res = await fetch("/api/family", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ family: r.data }) }).catch(() => null);
    setServerFailed(!res?.ok);
  }

  return (
    <form onSubmit={save} noValidate className="rise mx-auto max-w-4xl space-y-12">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Family setup</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Tell us about {draft.callName || "your parent"}.</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          Filled in with the demo family. Change anything and save. Want to see it work first?{" "}
          <Link href="/app/call?demo=1" className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4">Run the demo call</Link>.
        </p>
      </header>

      <Section title="Your parent" note="Only what the helper needs. No Aadhaar, address or bank details, ever.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={err("parentName")}>{(id) => <input id={id} className={input} value={draft.parentName} onChange={(e) => set("parentName", e.target.value)} />}</Field>
          <Field label="What you call them" hint="Amma, Nanna, Maa…" error={err("callName")}>{(id) => <input id={id} className={input} value={draft.callName} onChange={(e) => set("callName", e.target.value)} />}</Field>
          <Field label="Age" error={err("age")}>{(id) => <input id={id} type="number" inputMode="numeric" className={input} value={draft.age || ""} onChange={(e) => set("age", Number(e.target.value))} />}</Field>
          <Field label="Town" error={err("city")}>{(id) => <input id={id} className={input} value={draft.city} onChange={(e) => set("city", e.target.value)} />}</Field>
          <Field label="Language" error={err("language")}>
            {(id) => (
              <select id={id} className={input} value={draft.language} onChange={(e) => set("language", e.target.value as Lang)}>
                {Object.entries(languages).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            )}
          </Field>
          <Field label="Their phone" error={err("parentPhone")}>{(id) => <input id={id} type="tel" className={input} value={draft.parentPhone} onChange={(e) => set("parentPhone", e.target.value)} />}</Field>
          <Field label="Evening call time" error={err("callTime")}>{(id) => <input id={id} type="time" className={input} value={draft.callTime} onChange={(e) => set("callTime", e.target.value)} />}</Field>
          <Field label="Conditions" hint="Comma separated" error={err("conditions") ?? err("conditions.0")}>
            {(id) => (
              <input id={id} className={input} value={draft.conditions.join(", ")}
                onChange={(e) => set("conditions", e.target.value.split(",").map((s) => s.trimStart()).filter((s, i, a) => s || i === a.length - 1))} />
            )}
          </Field>
        </div>
      </Section>

      <Section title="Medicines" note="The helper asks about each one by name.">
        {err("medicines") && <p role="alert" className="text-sm font-medium text-terracotta-deep">{err("medicines")}</p>}
        <ul className="grid gap-3">
          {draft.medicines.map((m, i) => (
            <li key={i} className="grid grid-cols-[1fr_8rem_auto] items-end gap-3">
              <Field label={`Medicine ${i + 1}`} error={err(`medicines.${i}.name`)}>
                {(id) => <input id={id} className={input} value={m.name} onChange={(e) => set("medicines", draft.medicines.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />}
              </Field>
              <Field label="Time" error={err(`medicines.${i}.time`)}>
                {(id) => <input id={id} type="time" className={input} value={m.time} onChange={(e) => set("medicines", draft.medicines.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))} />}
              </Field>
              <button type="button" aria-label={`Remove ${m.name || "medicine"}`} onClick={() => set("medicines", draft.medicines.filter((_, j) => j !== i))}
                className="mb-1 rounded-lg p-2.5 text-ink-soft hover:bg-paper-deep hover:text-terracotta">
                <Trash2 aria-hidden className="size-5" />
              </button>
            </li>
          ))}
        </ul>
        {draft.medicines.length < 10 && (
          <button type="button" onClick={() => set("medicines", [...draft.medicines, { name: "", time: "08:00" }])}
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold underline decoration-marigold decoration-2 underline-offset-4">
            <Plus aria-hidden className="size-4" /> Add medicine
          </button>
        )}
      </Section>

      <Section title="You and the family" note="Summaries go to you. Emergency alerts go to everyone here. Each WhatsApp number must be verified with a one-time code before it gets anything.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name" error={err("childName")}>{(id) => <input id={id} className={input} value={draft.childName} onChange={(e) => set("childName", e.target.value)} />}</Field>
          <div className="space-y-2">
            <Field label="Your WhatsApp number" error={err("childWhatsApp")}>
              {(id) => <input id={id} type="tel" className={input} value={draft.childWhatsApp} onChange={(e) => set("childWhatsApp", e.target.value)} />}
            </Field>
            <VerifyNumber number={draft.childWhatsApp} who="You" />
          </div>
        </div>
        <ul className="grid gap-3">
          {draft.contacts.map((c, i) => {
            const upd = (patch: Partial<typeof c>) => set("contacts", draft.contacts.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <li key={i} className="grid items-end gap-3 sm:grid-cols-[8rem_1fr_1fr_auto]">
                <Field label="Relation" error={err(`contacts.${i}.relation`)}>{(id) => <input id={id} className={input} value={c.relation} onChange={(e) => upd({ relation: e.target.value })} />}</Field>
                <Field label="Name" error={err(`contacts.${i}.name`)}>{(id) => <input id={id} className={input} value={c.name} onChange={(e) => upd({ name: e.target.value })} />}</Field>
                <Field label="WhatsApp" error={err(`contacts.${i}.whatsapp`)}>{(id) => <input id={id} type="tel" className={input} value={c.whatsapp} onChange={(e) => upd({ whatsapp: e.target.value })} />}</Field>
                <button type="button" aria-label={`Remove ${c.name || "contact"}`} onClick={() => set("contacts", draft.contacts.filter((_, j) => j !== i))}
                  className="mb-1 w-fit rounded-lg p-2.5 text-ink-soft hover:bg-paper-deep hover:text-terracotta">
                  <Trash2 aria-hidden className="size-5" />
                </button>
                <div className="sm:col-span-4"><VerifyNumber number={c.whatsapp} who={c.name || "They"} /></div>
              </li>
            );
          })}
        </ul>
        {draft.contacts.length < 4 && (
          <button type="button" onClick={() => set("contacts", [...draft.contacts, { relation: "", name: "", whatsapp: "+91 " }])}
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold underline decoration-marigold decoration-2 underline-offset-4">
            <Plus aria-hidden className="size-4" /> Add emergency contact
          </button>
        )}
      </Section>

      <Section title="Trust" note="Every call opens with the family code word, so your parent knows it's really us and not a scam.">
        <Field label="Family code word" error={err("codeWord")} hint="Shown masked here. The server stores it hashed, never as text.">
          {(id) => (
            <div className="relative">
              <input id={id} type={showCode ? "text" : "password"} autoComplete="off" className={`${input} pr-12`} value={draft.codeWord} onChange={(e) => set("codeWord", e.target.value)} />
              <button type="button" onClick={() => setShowCode((s) => !s)} aria-label={showCode ? "Hide code word" : "Show code word"}
                className="absolute inset-y-0 right-1 my-auto h-fit rounded-md p-2 text-ink-soft hover:text-ink">
                {showCode ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
              </button>
            </div>
          )}
        </Field>

        <div>
          <p className="text-sm font-semibold">Your intro voice note</p>
          <p className="mt-1 text-sm text-ink-soft">Played once, on the first call, so {draft.callName || "your parent"} hears it from you. Up to 60 seconds.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {recorder.state === "recording" ? (
              <button type="button" onClick={recorder.stop} className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 font-semibold text-paper">
                <Square aria-hidden className="size-4 fill-current" /> Stop · 0:{String(recorder.seconds).padStart(2, "0")}
              </button>
            ) : (
              <button type="button" onClick={() => recorder.start((url) => store.update({ introNote: url }))}
                className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-5 py-2 font-semibold hover:bg-ink hover:text-paper">
                <Mic aria-hidden className="size-4" /> {store.introNote ? "Record again" : "Record"}
              </button>
            )}
            {store.introNote && recorder.state !== "recording" && (
              <>
                <audio controls src={store.introNote} className="h-10" />
                <button type="button" onClick={() => store.update({ introNote: null })} className="text-sm font-semibold text-ink-soft underline underline-offset-4 hover:text-terracotta">
                  Delete
                </button>
              </>
            )}
          </div>
          {recorder.state === "denied" && <p role="alert" className="mt-2 text-sm text-terracotta-deep">Microphone access was blocked. Allow it in the address bar to record, or skip this; the demo works without it.</p>}
          {recorder.state === "unsupported" && <p role="alert" className="mt-2 text-sm text-terracotta-deep">This browser can&rsquo;t record audio. Try Chrome.</p>}
        </div>
      </Section>

      <div className="sticky bottom-20 z-10 flex flex-wrap items-center gap-4 rounded-2xl bg-paper/95 py-3 md:bottom-4">
        <button type="submit" className="rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper transition-colors duration-500 hover:bg-terracotta-deep">
          Save family
        </button>
        <button type="button" onClick={() => { setDraft(demoFamilyFor(draft.language)); setErrors({}); setSaved(false); }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-ink">
          <RotateCcw aria-hidden className="size-4" /> Reset to the {draft.language.startsWith("hi") ? "Hindi" : "Telugu"} demo family
        </button>
        <p aria-live="polite" className="text-sm font-semibold">
          {saved && <span className="inline-flex items-center gap-1 text-leaf"><Check aria-hidden className="size-4" /> Saved{serverFailed ? " in this browser (server copy failed)" : ""}</span>}
          {Object.keys(errors).length > 0 && <span className="text-terracotta-deep">Please fix the highlighted fields.</span>}
        </p>
      </div>
    </form>
  );
}
