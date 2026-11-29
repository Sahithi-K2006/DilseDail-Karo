"use client";

import Link from "next/link";
import { Mic, Square, Trash2, Clock, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { useRecorder } from "@/lib/voice";
import { summaryMessage, talkingPoints } from "@/lib/message";
import { SummaryCard } from "@/components/SummaryCard";
import { StatusChip, useMessages } from "@/components/MessageStatus";
import { demoFamily } from "@/lib/demoData";
import type { CallRecord } from "@/lib/types";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const outcome: Record<CallRecord["outcome"], string> = {
  completed: "Completed",
  "ended-early": "Ended early",
  emergency: "Emergency",
  "no-consent": "No consent",
};
const fallbackText: Record<string, string> = {
  "no-key": "no AI key set",
  timeout: "AI took longer than 8 s",
  invalid: "AI reply failed validation",
  error: "AI unavailable",
};

export default function SummaryPage() {
  const store = useStore();
  const recorder = useRecorder(60);
  const call = store.calls.find((c) => c.extraction);
  const tracked = useMessages([call?.message]);
  // Demo calls always use the demo family; real calls use the saved one.
  const fam = call?.demo ? demoFamily : store.family;

  if (!store.loaded) return null;
  if (!call?.extraction) {
    return (
      <section className="rise max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Summary</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">No calls yet.</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">After the evening call, {fam.childName} gets a short note here and on WhatsApp.</p>
        <Link href="/app/call?demo=1" className="mt-8 inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper hover:bg-terracotta-deep">
          <Play aria-hidden className="size-4" /> Run the demo call
        </Link>
      </section>
    );
  }

  const x = call.extraction;
  const message = summaryMessage(x, fam.callName, new Date(call.at));

  return (
    <div className="rise mx-auto max-w-6xl space-y-10">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Summary</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{fam.callName}&rsquo;s evening, in a minute.</h1>
        <p className="mt-3 text-ink-soft">
          {when(call.at)} · {outcome[call.outcome]} · {Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s{call.demo ? " · demo" : ""} ·{" "}
          {call.source === "llm" ? "Summarised by AI" : `On-device extractor${call.fallback ? ` (${fallbackText[call.fallback] ?? call.fallback})` : ""}`}
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <SummaryCard x={x} callName={fam.callName} points={talkingPoints(x, fam.callName)} phone={fam.parentPhone} />

        <aside className="space-y-8">
          <section aria-labelledby="msg">
            <h2 id="msg" className="font-display text-2xl">Message to {fam.childName}</h2>
            <p className="mt-1 text-sm text-ink-soft">Exactly what goes to {fam.childName}&rsquo;s verified WhatsApp. Delivery status comes from the provider.</p>
            <div className="mt-4 rounded-2xl rounded-tl-sm bg-white p-5 shadow-[0_14px_30px_-20px_rgba(30,27,24,0.5)] ring-1 ring-ink/10">
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{message}</p>
              <p className="mt-3 text-right text-xs text-ink-soft">{message.split(/\s+/).length} words</p>
            </div>
            <div className="mt-3">
              {call.message ? (
                <StatusChip m={tracked.msgs[call.message.id] ?? call.message} onRetry={tracked.retry} />
              ) : (
                <p className="text-sm text-ink-soft">Not sent. {call.skipped ?? "This call was made before WhatsApp was connected."}</p>
              )}
            </div>
          </section>

          <section aria-labelledby="reply">
            <h2 id="reply" className="font-display text-2xl">Reply with your voice</h2>
            <p className="mt-1 text-sm text-ink-soft">
              {fam.callName} hears it right after the greeting on the next call, and it&rsquo;s deleted once played. You can also send a voice note to the WhatsApp number.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {recorder.state === "recording" ? (
                <button type="button" onClick={recorder.stop} className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 font-semibold text-paper">
                  <Square aria-hidden className="size-4 fill-current" /> Stop · 0:{String(recorder.seconds).padStart(2, "0")}
                </button>
              ) : (
                <button type="button" onClick={() => recorder.start((url) => store.update({ queuedNote: url }))}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-5 py-2 font-semibold hover:bg-ink hover:text-paper">
                  <Mic aria-hidden className="size-4" /> {store.queuedNote ? "Record again" : "Record a reply"}
                </button>
              )}
            </div>
            {store.queuedNote && recorder.state !== "recording" && (
              <div className="mt-4 space-y-3">
                <p className="inline-flex items-center gap-2 rounded-full bg-leaf/15 px-3 py-1.5 text-sm font-semibold text-leaf">
                  <Clock aria-hidden className="size-4" /> Queued for tomorrow&rsquo;s call
                </p>
                <div className="flex items-center gap-3">
                  <audio controls src={store.queuedNote} className="h-10 min-w-0 flex-1" />
                  <button type="button" aria-label="Delete queued reply" onClick={() => store.update({ queuedNote: null })} className="rounded-lg p-2 text-ink-soft hover:text-terracotta">
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                </div>
              </div>
            )}
            {recorder.state === "denied" && <p role="alert" className="mt-2 text-sm text-terracotta-deep">Microphone access was blocked. Allow it in the address bar to record.</p>}
            {recorder.state === "unsupported" && <p role="alert" className="mt-2 text-sm text-terracotta-deep">This browser can&rsquo;t record audio. Try Chrome.</p>}
          </section>
        </aside>
      </div>

      {store.calls.length > 1 && (
        <section aria-labelledby="earlier">
          <h2 id="earlier" className="font-display text-2xl">Earlier calls</h2>
          <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
            {store.calls.slice(0, 8).map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span className="font-semibold">{when(c.at)}{c.demo ? " · demo" : ""}</span>
                <span className="text-ink-soft">{outcome[c.outcome]}{c.extraction ? ` · ${c.extraction.summary_en.slice(0, 70)}${c.extraction.summary_en.length > 70 ? "…" : ""}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
