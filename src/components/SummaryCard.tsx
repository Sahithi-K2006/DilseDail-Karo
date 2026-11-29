import { Check, X, CircleHelp, HeartHandshake, Phone } from "lucide-react";
import type { Extraction } from "@/lib/types";

const moodLabel = { good: "Sounded cheerful", okay: "Sounded okay", low: "Sounded low", unclear: "Mood unclear" };

export function SummaryCard({ x, callName, points, phone }: { x: Extraction; callName: string; points?: string[]; phone?: string }) {
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white/80 p-6 ring-1 ring-ink/10">
        <h3 className="font-display text-xl font-semibold">{callName}&rsquo;s care card</h3>
        <ul className="mt-4 grid gap-2 text-[15px]">
          {x.medicines.map((m) => (
            <li key={m.name} className="flex items-center gap-2">
              {m.taken === "yes" ? <Check aria-hidden className="size-4 text-leaf" /> : m.taken === "no" ? <X aria-hidden className="size-4 text-terracotta" /> : <CircleHelp aria-hidden className="size-4 text-ink-soft" />}
              <span>{m.name} tablet: <strong>{m.taken === "yes" ? "taken" : m.taken === "no" ? "missed" : "unclear"}</strong></span>
            </li>
          ))}
          {x.symptoms.map((s) => (
            <li key={s.name}><span className="font-semibold text-terracotta-deep">Worth checking:</span> {s.name}{s.days ? `, day ${s.days}` : ""}</li>
          ))}
          <li><span className="font-semibold">Meals:</span> {x.meals === "yes" ? "ate" : x.meals === "no" ? "skipped" : "unclear"}</li>
          <li><span className="font-semibold">Mood:</span> {moodLabel[x.mood]}{x.loneliness ? ", feeling lonely" : ""}</li>
          {x.needs.length > 0 && <li><span className="font-semibold">Needs:</span> {x.needs.join(", ")}</li>}
          {x.unclear.length > 0 && <li className="text-ink-soft"><span className="font-semibold">Couldn&rsquo;t tell:</span> {x.unclear.join(", ")}</li>}
        </ul>
        <p className="mt-5 border-t border-ink/10 pt-4 text-sm leading-relaxed text-ink-soft">{x.summary_en}</p>
      </div>
      {x.nudge && (
        <div className="rounded-2xl bg-marigold/25 p-5 ring-1 ring-marigold">
          <div className="flex gap-4">
            <HeartHandshake aria-hidden className="mt-0.5 size-6 shrink-0 text-terracotta-deep" />
            <p className="font-display text-lg leading-snug">{x.nudge}</p>
          </div>
          {points && points.length > 0 && (
            <ul className="mt-4 list-disc space-y-1.5 pl-10 text-[15px] leading-snug">
              {points.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}
          {phone && (
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="ml-10 mt-4 inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 font-semibold text-paper hover:bg-terracotta-deep">
              <Phone aria-hidden className="size-4" /> Call {callName} now
            </a>
          )}
        </div>
      )}
      <p className="text-xs text-ink-soft">Flags say &ldquo;worth checking&rdquo;. Dil Se Dial Karo never diagnoses or prescribes.</p>
    </div>
  );
}
