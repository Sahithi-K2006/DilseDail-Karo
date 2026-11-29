import type { CallRecord, Extraction, YesNo } from "./types.ts";

export type Day = {
  date: string; // YYYY-MM-DD, India time
  meds: { name: string; taken: YesNo }[];
  mood: Extraction["mood"];
  symptoms: string[];
  meals: YesNo;
  sample: boolean; // seeded demo history, not a real call
};

const ist = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// Lakshmi Amma's week before the demo call: the knee starts hurting mid-week, mood dips, Sugar is often missed.
const SEED: [YesNo, YesNo, Extraction["mood"], string[], YesNo][] = [
  ["yes", "yes", "good", [], "yes"],
  ["yes", "no", "okay", [], "yes"],
  ["yes", "yes", "okay", [], "yes"],
  ["yes", "no", "okay", ["Knee pain"], "yes"],
  ["yes", "yes", "low", ["Knee pain"], "no"],
  ["yes", "no", "low", ["Knee pain"], "yes"],
  ["yes", "no", "low", ["Knee pain"], "yes"],
];

/** Last 7 days: seeded sample history, with any day that has a completed call replaced by that call's summary.
 *  Calls cut short (emergency, ended early) don't answer the questions, so they don't overwrite a day. */
export function lastSevenDays(calls: CallRecord[], medNames: string[], today = new Date()): Day[] {
  const names = medNames.length ? medNames : ["BP", "Sugar"];
  return SEED.map(([a, b, mood, symptoms, meals], i) => {
    const date = ist(new Date(today.getTime() - (6 - i) * 86_400_000));
    const call = calls.find((c) => c.extraction && c.outcome === "completed" && ist(new Date(c.at)) === date); // calls are newest first
    if (call?.extraction) {
      const x = call.extraction;
      return { date, meds: x.medicines, mood: x.mood, symptoms: x.symptoms.map((s) => s.name), meals: x.meals, sample: false };
    }
    const seeded: YesNo[] = [a, b];
    return { date, meds: names.map((name, j) => ({ name, taken: seeded[j % 2] })), mood, symptoms, meals, sample: true };
  });
}

/** Patterns worth a closer look. Observations only: never a diagnosis. */
export function flags(days: Day[]): string[] {
  const out: string[] = [];
  const names = [...new Set(days.flatMap((d) => d.symptoms))];
  for (const s of names) {
    let run = 0;
    for (let i = days.length - 1; i >= 0 && days[i].symptoms.includes(s); i--) run++;
    if (run >= 3) out.push(`${s} mentioned ${run} days in a row.`);
  }
  const meds = [...new Set(days.flatMap((d) => d.meds.map((m) => m.name)))];
  for (const m of meds) {
    const missed = days.filter((d) => d.meds.some((x) => x.name === m && x.taken === "no")).length;
    if (missed >= 3) out.push(`${m} tablet missed on ${missed} of ${days.length} days.`);
  }
  const low = days.filter((d) => d.mood === "low").length;
  if (low >= 3) out.push(`Sounded low on ${low} evenings this week.`);
  const skipped = days.filter((d) => d.meals === "no").length;
  if (skipped >= 2) out.push(`Skipped a meal on ${skipped} days.`);
  return out;
}

export const adherence = (d: Day) => {
  const known = d.meds.filter((m) => m.taken !== "unclear");
  return known.length ? Math.round((known.filter((m) => m.taken === "yes").length / d.meds.length) * 100) : null;
};
export const moodScore = (m: Extraction["mood"]) => ({ low: 1, okay: 2, good: 3, unclear: null })[m];
