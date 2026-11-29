"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye } from "lucide-react";
import { useStore } from "@/lib/store";
import { adherence, flags, lastSevenDays, moodScore, type Day } from "@/lib/history";

const INK = "#4a443d";
const GRID = "rgba(30,27,24,0.08)";
const day = (iso: string) => new Date(`${iso}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const weekday = (label: string) => label.split(" ")[0].replace(",", "");
const moodWord = { 1: "Low", 2: "Okay", 3: "Good" } as Record<number, string>;
const tri = (t: string) => (t === "yes" ? "taken" : t === "no" ? "missed" : "unclear");

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="rounded-lg bg-white px-3 py-2 text-sm shadow-lg ring-1 ring-ink/10">
      <p className="font-semibold">{r.label}{r.d.sample ? " · sample" : ""}</p>
      <p className="text-ink-soft">{r.d.meds.map((m) => `${m.name} ${tri(m.taken)}`).join(", ")}</p>
      <p className="text-ink-soft">Mood: {r.mood ? moodWord[r.mood] : "unclear"}</p>
    </div>
  );
}
type Row = { label: string; pct: number | null; mood: number | null; d: Day };

export default function TrendsPage() {
  const store = useStore();
  if (!store.loaded) return null;
  const days = lastSevenDays(store.calls, store.family.medicines.map((m) => m.name));
  const rows: Row[] = days.map((d) => ({ label: day(d.date), pct: adherence(d), mood: moodScore(d.mood), d }));
  const notes = flags(days);
  const samples = days.filter((d) => d.sample).length;
  const name = store.family.callName;

  return (
    <div className="rise mx-auto max-w-6xl space-y-10">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Trends</p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{name}&rsquo;s last seven evenings.</h1>
        <p className="mt-3 text-ink-soft">
          {samples === 7 ? "Sample history for the demo family." : `${7 - samples} ${7 - samples === 1 ? "day" : "days"} from calls made here, ${samples} sample days.`} A completed call replaces that day&rsquo;s sample.
        </p>
      </header>

      {notes.length > 0 && (
        <section aria-labelledby="flags" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <h2 id="flags" className="sr-only">Worth checking</h2>
          {notes.map((n) => (
            <div key={n} className="flex gap-3 rounded-2xl bg-marigold/20 p-4 ring-1 ring-marigold">
              <Eye aria-hidden className="mt-0.5 size-5 shrink-0 text-terracotta-deep" />
              <p><span className="block text-xs font-bold uppercase tracking-[0.14em] text-terracotta-deep">Worth checking</span>{n}</p>
            </div>
          ))}
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="adh">
          <h2 id="adh" className="font-display text-2xl">Tablets taken</h2>
          <p className="text-sm text-ink-soft">Share of the day&rsquo;s tablets taken, as said on the call.</p>
          <div className="mt-4 h-64" role="img" aria-label="Bar chart of tablets taken per day. Exact values are in the table below.">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap="30%">
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="label" interval={0} tickFormatter={weekday} tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: INK, fontSize: 12 }} />
                <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} tick={{ fill: INK, fontSize: 12 }} />
                <Tooltip content={<Tip />} cursor={{ fill: "rgba(232,163,61,0.15)" }} />
                <Bar dataKey="pct" fill="#C4532B" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-labelledby="mood">
          <h2 id="mood" className="font-display text-2xl">Mood</h2>
          <p className="text-sm text-ink-soft">How {name} sounded on the call. Gaps mean it was unclear.</p>
          <div className="mt-4 h-64" role="img" aria-label="Line chart of mood per day. Exact values are in the table below.">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="label" interval={0} tickFormatter={weekday} tickLine={false} axisLine={{ stroke: GRID }} tick={{ fill: INK, fontSize: 12 }} />
                <YAxis domain={[0.5, 3.5]} ticks={[1, 2, 3]} tickFormatter={(v) => moodWord[v] ?? ""} tickLine={false} axisLine={false} tick={{ fill: INK, fontSize: 12 }} />
                <Tooltip content={<Tip />} cursor={{ stroke: "rgba(30,27,24,0.25)" }} />
                <Line dataKey="mood" stroke="#1F2A44" strokeWidth={2} dot={{ r: 4, fill: "#1F2A44", stroke: "#F6F1E7", strokeWidth: 2 }} activeDot={{ r: 6 }} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section aria-labelledby="table">
        <h2 id="table" className="font-display text-2xl">Day by day</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b-2 border-ink text-xs uppercase tracking-[0.12em] text-ink-soft">
              <tr>
                <th className="py-2 pr-4 font-semibold">Day</th>
                <th className="py-2 pr-4 font-semibold">Tablets</th>
                <th className="py-2 pr-4 font-semibold">Mood</th>
                <th className="py-2 pr-4 font-semibold">Mentioned</th>
                <th className="py-2 font-semibold">Meals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {[...rows].reverse().map((r) => (
                <tr key={r.d.date}>
                  <td className="py-2.5 pr-4 font-semibold">{r.label}{r.d.sample && <span className="ml-2 text-xs font-normal text-ink-soft">sample</span>}</td>
                  <td className="py-2.5 pr-4">{r.d.meds.map((m) => `${m.name} ${tri(m.taken)}`).join(", ")}</td>
                  <td className="py-2.5 pr-4">{r.mood ? moodWord[r.mood] : "Unclear"}</td>
                  <td className="py-2.5 pr-4">{r.d.symptoms.join(", ") || "Nothing"}</td>
                  <td className="py-2.5">{r.d.meals === "yes" ? "Ate" : r.d.meals === "no" ? "Skipped" : "Unclear"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-ink-soft">Flags say &ldquo;worth checking&rdquo;. Dil Se Dial Karo never diagnoses or prescribes.</p>
      </section>
    </div>
  );
}
