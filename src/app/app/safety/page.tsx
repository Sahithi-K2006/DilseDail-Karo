"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Lock, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { mask } from "@/lib/phone";

type Entry = { id: string; kind: string; to: string; status: string; error?: string; at: string; direction: "in" | "out" };

const SECURITY: [string, string[]][] = [
  ["Secrets & transport", [
    "All keys live in server environment variables, never in the browser or the repo.",
    "HTTPS only, with Content-Security-Policy, X-Frame-Options DENY, nosniff, strict Referrer-Policy and microphone allowed only on this site.",
  ]],
  ["Webhooks & APIs", [
    "Every WhatsApp webhook must carry a valid Twilio or Meta signature; anything unsigned gets 401.",
    "Rate limits on every API route, and at most 5 verification codes an hour per number.",
    "Every request body is checked against a strict schema; unknown fields are rejected.",
    "Same-origin requests only.",
  ]],
  ["Identity & anti-scam", [
    "Each family WhatsApp number is verified with a one-time code before it gets anything. Codes are hashed, expire in 10 minutes and allow 3 tries.",
    "Voice notes are accepted only from verified family numbers.",
    "The family code word is stored hashed and spoken at the start of every call.",
    "The helper always says it is a helper, never the child.",
    "Every outgoing message passes a guard that blocks money, OTP, PIN, bank, UPI and link requests.",
  ]],
  ["Privacy", [
    "Spoken consent on the first call; no consent, no summaries.",
    "Parent audio is processed in memory and never stored. Only the summary is saved.",
    "Children see summaries, never recordings or transcripts. Voice notes are deleted once played.",
    "No Aadhaar, address or bank details are collected.",
    "Server logs mask phone numbers.",
  ]],
  ["AI safety", [
    "The transcript is passed to the AI as quoted data, with instructions to ignore anything inside it; output must match a strict schema or it is discarded.",
    "Emergency words are detected on the device, in three languages and both scripts, before any AI call.",
    "Flags say “worth checking”. The AI never diagnoses or prescribes.",
  ]],
];

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function SafetyPage() {
  const store = useStore();
  const [reveal, setReveal] = useState(false);
  const [sender, setSender] = useState<string | null | undefined>(undefined);
  const [log, setLog] = useState<Entry[] | null>(null);
  const [deleted, setDeleted] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const loadLog = useCallback(async () => {
    const r = await fetch("/api/audit").then((x) => x.json()).catch(() => null);
    setLog(r?.entries ?? []);
  }, []);
  useEffect(() => {
    loadLog();
    fetch("/api/status").then((r) => r.json()).then((s) => setSender(s.sender)).catch(() => setSender(null));
  }, [loadLog]);

  async function deleteAll() {
    const r = await fetch("/api/delete-all", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => null);
    dialog.current?.close();
    if (!r?.ok) return setDeleted("Couldn't reach the server. Nothing was deleted; try again.");
    store.reset();
    try {
      localStorage.removeItem("dsdk:v1");
    } catch {
      /* nothing stored */
    }
    setDeleted("Everything is deleted: family details, consent, call summaries, verified numbers, messages and voice notes.");
    loadLog();
  }

  const f = store.family;
  const consent = store.consent;

  return (
    <div className="rise mx-auto max-w-5xl space-y-14">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Privacy &amp; safety</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Safe for {f.callName}, private for everyone.</h1>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-white/70 p-6 ring-1 ring-ink/10">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">Consent</h2>
          {consent ? (
            <>
              <p className="mt-2 text-lg font-semibold">Given on {new Date(consent.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              <p className="mt-1 text-ink-soft">{f.callName} said: &ldquo;{consent.words}&rdquo;</p>
            </>
          ) : (
            <p className="mt-2 text-ink-soft">Not yet. It is asked for, out loud, on the first real call. Until then nothing is sent.</p>
          )}
        </div>

        <div className="rounded-2xl bg-white/70 p-6 ring-1 ring-ink/10">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">Family code word</h2>
          <div className="mt-2 flex items-center gap-3">
            <p className="font-display text-2xl tracking-wide">{reveal ? f.codeWord : "•".repeat(Math.max(6, f.codeWord.length))}</p>
            <button type="button" onClick={() => setReveal((r) => !r)} aria-label={reveal ? "Hide code word" : "Show code word"} className="rounded-md p-2 text-ink-soft hover:text-ink">
              {reveal ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
            </button>
          </div>
          <p className="mt-1 text-sm text-ink-soft">Spoken at the start of every call. The server keeps only a hash.</p>
        </div>

        <div className="rounded-2xl bg-white/70 p-6 ring-1 ring-ink/10">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">The only number we use</h2>
          <p className="mt-2 text-lg font-semibold">{sender === undefined ? "…" : sender ?? "Not connected yet"}</p>
          <p className="mt-1 text-sm text-ink-soft">Every message comes from this one verified number. Tell {f.callName}: anything from another number isn&rsquo;t us.</p>
        </div>

        <div className="rounded-2xl bg-white/70 p-6 ring-1 ring-ink/10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="summ-only" className="text-lg font-semibold">Child sees text summaries only</h2>
              <p className="mt-1 text-sm text-ink-soft">Recordings and transcripts are never shared. Audio is deleted after processing.</p>
            </div>
            <span role="switch" aria-checked="true" aria-disabled="true" aria-labelledby="summ-only" className="relative mt-1 inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-leaf">
              <span className="absolute right-1 grid size-5 place-items-center rounded-full bg-paper"><Lock aria-hidden className="size-3 text-leaf" /></span>
            </span>
          </div>
          <p className="mt-3 text-xs font-semibold text-leaf">Locked on</p>
        </div>
      </section>

      <section aria-labelledby="audit">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="audit" className="font-display text-3xl">Audit log</h2>
            <p className="mt-1 text-sm text-ink-soft">Every WhatsApp message sent and received. Numbers masked, contents never shown.</p>
          </div>
          <button type="button" onClick={loadLog} className="inline-flex items-center gap-2 text-sm font-semibold underline decoration-marigold decoration-2 underline-offset-4">
            <RefreshCw aria-hidden className="size-4" /> Refresh
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b-2 border-ink text-xs uppercase tracking-[0.12em] text-ink-soft">
              <tr>
                <th className="py-2 pr-4 font-semibold">Time</th>
                <th className="py-2 pr-4 font-semibold">Direction</th>
                <th className="py-2 pr-4 font-semibold">Type</th>
                <th className="py-2 pr-4 font-semibold">Number</th>
                <th className="py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {log === null && <tr><td colSpan={5} className="py-4 text-ink-soft">Loading…</td></tr>}
              {log?.length === 0 && <tr><td colSpan={5} className="py-4 text-ink-soft">No messages yet.</td></tr>}
              {log?.map((e) => (
                <tr key={e.id}>
                  <td className="py-2.5 pr-4 tabular-nums">{when(e.at)}</td>
                  <td className="py-2.5 pr-4">{e.direction === "out" ? "Sent" : "Received"}</td>
                  <td className="py-2.5 pr-4 capitalize">{e.kind.replace("-", " ")}</td>
                  <td className="py-2.5 pr-4 tabular-nums">{e.to}</td>
                  <td className="py-2.5" title={e.error}>{e.status}{e.error && (e.status === "failed" || e.status === "blocked" || e.status === "rejected") ? ` · ${e.error}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="sec">
        <h2 id="sec" className="font-display text-3xl">How it&rsquo;s protected</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          {SECURITY.map(([title, items]) => (
            <div key={title} className="border-t-2 border-ink pt-4">
              <h3 className="flex items-center gap-2 font-bold"><ShieldCheck aria-hidden className="size-4 text-leaf" /> {title}</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-snug text-ink-soft">
                {items.map((i) => <li key={i}>{i}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="del" className="rounded-2xl bg-paper-deep p-6">
        <h2 id="del" className="font-display text-2xl">Delete all data</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Removes {f.callName}&rsquo;s details, consent, every call summary, verified numbers ({mask(f.childWhatsApp)} and the rest), the message log and any voice notes, from this browser and the server.
        </p>
        <button type="button" onClick={() => dialog.current?.showModal()} className="mt-4 inline-flex items-center gap-2 rounded-full bg-terracotta px-6 py-3 font-semibold text-paper hover:bg-terracotta-deep">
          <Trash2 aria-hidden className="size-4" /> Delete all data
        </button>
        {deleted && <p role="status" className="mt-4 font-semibold">{deleted}</p>}
      </section>

      <dialog ref={dialog} aria-labelledby="confirm-title" className="m-auto max-w-md rounded-2xl bg-paper p-6 text-ink backdrop:bg-ink/50">
        <h2 id="confirm-title" className="font-display text-2xl">Delete everything?</h2>
        <p className="mt-3 text-ink-soft">This can&rsquo;t be undone. Numbers will need to be verified again and {f.callName} will be asked for consent again.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={deleteAll} className="rounded-full bg-terracotta px-6 py-3 font-semibold text-paper hover:bg-terracotta-deep">Yes, delete everything</button>
          <button type="button" onClick={() => dialog.current?.close()} className="rounded-full border-2 border-ink px-6 py-2.5 font-semibold" autoFocus>Cancel</button>
        </div>
      </dialog>

      <p className="text-sm text-ink-soft">Dil Se Dial Karo never diagnoses or prescribes. It only records, flags and alerts family.</p>
    </div>
  );
}
