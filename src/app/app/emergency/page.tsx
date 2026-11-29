"use client";

import Link from "next/link";
import { Siren, Check, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { StatusChip, useMessages } from "@/components/MessageStatus";

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit" });

export default function EmergencyPage() {
  const store = useStore();
  const ev = store.emergencies[0];
  const tracked = useMessages((ev?.alerts ?? []).map((a) => a.message));
  if (!store.loaded) return null;

  if (!ev) {
    return (
      <section className="rise max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Emergency</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">No alerts. Good.</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          If {store.family.callName} mentions a fall, chest pain or trouble breathing, in any language, the call stops and everyone here is messaged at once.
          Detection runs on the device, so it works even if the AI is down.
        </p>
        <Link href="/app/call?demo=fall" className="mt-8 inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper hover:bg-terracotta-deep">
          <Play aria-hidden className="size-4" /> Run the fall demo
        </Link>
      </section>
    );
  }

  const all = Object.values(tracked.msgs);
  const delivered = all.filter((m) => m.status === "delivered" || m.status === "read").length;
  const accepted = all.filter((m) => ["queued", "sent", "delivered", "read"].includes(m.status)).length;
  const headline = !ev.alerts ? (ev.error ? "Alerts couldn't be sent." : "Alerting the family…") : accepted ? "The family is being told." : "No alert could be sent.";

  return (
    <section className="rise -mx-5 -mt-8 min-h-dvh bg-indigo-night px-5 py-12 text-paper sm:-mx-8 sm:px-8 md:-mt-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-marigold">
          <Siren aria-hidden className="size-5" /> Emergency alert
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">{headline}</h1>
        <p className="mt-4 text-lg text-paper/80">
          {ev.alerts ? `${delivered} of ${ev.alerts.length} delivered. Statuses come straight from WhatsApp.` : ev.error ?? "Sending…"}
        </p>
        {ev.alerts && !accepted && (
          <p className="mt-3 text-paper/80">
            Verify the family&rsquo;s WhatsApp numbers in <Link href="/app/setup" className="font-semibold text-marigold underline underline-offset-4">Family Setup</Link> so the next alert reaches them.
          </p>
        )}

        <ol className="mt-12 space-y-0 border-l-2 border-paper/20 pl-8">
          <li className="relative pb-10">
            <span className="absolute -left-[41px] top-0.5 grid size-5 place-items-center rounded-full bg-terracotta" aria-hidden />
            <p className="text-sm tabular-nums text-paper/60">{clock(ev.at)}</p>
            <p className="mt-1 text-lg font-semibold">Emergency words heard on the call</p>
            <p className="mt-1 text-paper/75">The normal check-in stopped and the helper said the family is being told.</p>
          </li>
          {(ev.alerts ?? []).map((a) => {
            const m = tracked.msgs[a.message.id] ?? a.message;
            const ok = m.status === "delivered" || m.status === "read";
            return (
              <li key={a.message.id} className="relative pb-10">
                <span className={`absolute -left-[41px] top-0.5 grid size-5 place-items-center rounded-full ${ok ? "bg-leaf" : "bg-paper/30"}`} aria-hidden>
                  {ok && <Check className="size-3" />}
                </span>
                <p className="text-sm tabular-nums text-paper/60">{clock(m.at)}</p>
                <p className="mt-1 text-lg font-semibold">
                  {a.name} <span className="font-normal text-paper/70">· {a.relation} · {m.to}</span>
                </p>
                <div className="mt-2 inline-block rounded-xl bg-paper px-3 py-2 text-ink">
                  <StatusChip m={m} onRetry={tracked.retry} />
                </div>
              </li>
            );
          })}
        </ol>

        <p className="mt-4 text-sm text-paper/60">
          Failed sends were retried once automatically. Alerts only go to verified numbers; the message says what happened without quoting her words.
        </p>
      </div>
    </section>
  );
}
