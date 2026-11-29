import { test } from "node:test";
import assert from "node:assert/strict";
import { extractLocal } from "./extract-local.ts";
import { detectEmergency, isStop, yesNo } from "./keywords.ts";
import { extractionSchema, type Turn } from "./types.ts";

const p = (key: Turn["key"], text: string, med?: string): Turn => ({ role: "parent", key, text, med });

test("emergency words in every language and script", () => {
  for (const s of ["nenu bathroom lo padipoyanu", "నేను బాత్రూమ్ లో పడిపోయాను", "I fell in the kitchen", "main gir gayi", "मैं गिर गई", "chathi noppi ga undi", "ఛాతీ నొప్పి", "I can't breathe", "seene mein dard hai"])
    assert.equal(detectEmergency(s), "strong", s);
  assert.equal(detectEmergency("kallu tirugutunnai"), "weak");
  assert.equal(detectEmergency("mokalu noppi moodu rojulu"), null);
  assert.equal(detectEmergency("BP strips aipoyayi"), null);
});

test("yes / no / stop", () => {
  assert.equal(yesNo("Haa, vesukunnanu"), "yes");
  assert.equal(yesNo("Ayyo, marchipoyanu"), "no");
  assert.equal(yesNo("వేసుకోలేదు"), "no");
  assert.equal(yesNo("haan le li"), "yes");
  assert.equal(yesNo("nahi li"), "no");
  assert.equal(yesNo(""), "unclear");
  assert.equal(yesNo("hmm"), "unclear");
  assert.ok(isStop("tarvaata call cheyyi"));
  assert.ok(!isStop("Haa, vesukunnanu"));
});

test("Lakshmi Amma's normal evening", () => {
  const turns = [
    p("med", "Haa, vesukunnanu", "BP"),
    p("med", "Ayyo, marchipoyanu", "Sugar"),
    p("health", "Mokalu noppi, moodu rojula nunchi"),
    p("meals", "Haa, annam tinnanu"),
    p("mood", "Ontariga undi, Ravi gurthostunnadu"),
    p("needs", "BP strips aipoyayi"),
    p("confirm", "Avunu"),
  ];
  const x = extractLocal(turns, ["BP", "Sugar"]);
  assert.ok(extractionSchema.safeParse(x).success);
  assert.deepEqual(x.medicines, [{ name: "BP", taken: "yes" }, { name: "Sugar", taken: "no" }]);
  assert.deepEqual(x.symptoms, [{ name: "Knee pain", days: 3 }]);
  assert.equal(x.mood, "low");
  assert.equal(x.loneliness, true);
  assert.deepEqual(x.needs, ["BP strips"]);
  assert.equal(x.emergency, false);
  assert.deepEqual(x.unclear, []);
  assert.equal(x.nudge, "Amma misses you and her knee hurts. Call her tonight?");
  assert.ok(x.summary_en.split(/\s+/).length <= 60);
});

test("never guesses: silence and a 'no' to the confirmation become unclear", () => {
  const x = extractLocal([p("med", "Haa", "BP"), p("confirm", "kaadu")], ["BP"]);
  assert.deepEqual(x.medicines, [{ name: "BP", taken: "unclear" }]);
  assert.equal(x.mood, "unclear");
  assert.ok(x.unclear.includes("BP tablet"));
});

test("WhatsApp summary matches the brief and stays under 60 words", async () => {
  const { summaryMessage, talkingPoints } = await import("./message.ts");
  const x = extractLocal(
    [p("med", "Haa", "BP"), p("med", "marchipoyanu", "Sugar"), p("health", "mokalu noppi moodu rojulu"), p("meals", "haa"), p("mood", "ontariga undi"), p("needs", "BP strips")],
    ["BP", "Sugar"],
  );
  const msg = summaryMessage(x, "Amma", new Date("2026-11-29T19:58:00+05:30"));
  assert.equal(msg, [
    "Dil Se Dial Karo: Amma's update (29 Nov)",
    "✅ BP tablet  ❌ Sugar tablet",
    "⚠️ Knee pain, day 3",
    "🛒 Needs: BP strips",
    "💛 Sounded low, misses you. Call her tonight?",
    "Reply with a voice note and Amma will hear it on tomorrow's call.",
  ].join("\n"));
  assert.ok(msg.split(/\s+/).length < 60);
  assert.equal(talkingPoints(x, "Amma").length, 2);
});
