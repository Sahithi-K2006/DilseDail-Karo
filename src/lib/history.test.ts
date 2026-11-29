import { test } from "node:test";
import assert from "node:assert/strict";
import { adherence, flags, lastSevenDays, moodScore } from "./history.ts";
import type { CallRecord } from "./types.ts";

const today = new Date("2026-11-29T15:00:00Z");

test("seeded week raises the expected 'worth checking' flags", () => {
  const days = lastSevenDays([], ["BP", "Sugar"], today);
  assert.equal(days.length, 7);
  assert.equal(days[6].date, "2026-11-29");
  assert.ok(days.every((d) => d.sample));
  assert.deepEqual(flags(days), [
    "Knee pain mentioned 4 days in a row.",
    "Sugar tablet missed on 4 of 7 days.",
    "Sounded low on 3 evenings this week.",
  ]);
  for (const f of flags(days)) assert.doesNotMatch(f, /diagnos|arthritis|diabet|disease/i);
});

test("a real call replaces that day's sample", () => {
  const call: CallRecord = {
    id: "00000000-0000-4000-8000-000000000000", at: "2026-11-29T14:00:00.000Z", durationSec: 60, outcome: "completed", demo: false, source: "local",
    extraction: { medicines: [{ name: "BP", taken: "yes" }, { name: "Sugar", taken: "yes" }], symptoms: [], meals: "yes", mood: "good", loneliness: false, needs: [], emergency: false, unclear: [], summary_en: "", nudge: null },
  };
  const cut = { ...call, id: "00000000-0000-4000-8000-000000000001", outcome: "emergency" as const, at: "2026-11-29T14:30:00.000Z" };
  assert.equal(lastSevenDays([cut], ["BP", "Sugar"], today)[6].sample, true, "a cut-short call keeps the sample");
  const days = lastSevenDays([cut, call], ["BP", "Sugar"], today);
  assert.equal(days[6].sample, false);
  assert.equal(adherence(days[6]), 100);
  assert.equal(moodScore(days[6].mood), 3);
  assert.equal(adherence({ ...days[0], meds: [{ name: "BP", taken: "unclear" }] }), null);
});
