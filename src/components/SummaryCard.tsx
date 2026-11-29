import { Check, X, CircleHelp, HeartHandshake } from "lucide-react";
import type { Extraction } from "@/lib/types";

const moodLabel = { good: "Sounded cheerful", okay: "Sounded okay", low: "Sounded low", unclear: "Mood unclear" };

export function SummaryCard({ x, callName }: { x: Extraction; callName: string }) {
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
        <div className="flex gap-4 rounded-2xl bg-marigold/25 p-5 ring-1 ring-marigold">
          <HeartHandshake aria-hidden className="mt-0.5 size-6 shrink-0 text-terracotta-deep" />
          <p className="font-display text-lg leading-snug">{x.nudge}</p>
        </div>
      )}
      <p className="text-xs text-ink-soft">Flags say &ldquo;worth checking&rdquo;. Dil Se Dial Karo never diagnoses or prescribes.</p>
    </div>
  );
}
