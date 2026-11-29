import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmLine, line, lineKeys } from "./i18n.ts";
import { demoFamilyFor, scenarios } from "./demoData.ts";
import { extractLocal } from "./extract-local.ts";
import { detectEmergency } from "./keywords.ts";
import type { Lang, Turn } from "./types.ts";

const modes: Lang[] = ["te", "te-en", "hi", "hi-en"];
const latin = /[A-Za-z]/;
const telugu = /[ఀ-౿]/;
const devanagari = /[ऀ-ॿ]/;

test("every line in every mode speaks only native script", () => {
  for (const mode of modes) {
    const f = demoFamilyFor(mode);
    const v = { parent: f.callName, child: f.childName, code: f.codeWord, contacts: [f.childName, ...f.contacts.map((c) => c.name)].join(", "), med: "BP" };
    const all = [...lineKeys.map((k) => line(k, mode, v)), confirmLine(mode, [{ name: "BP", taken: "yes" }, { name: "Sugar", taken: "no" }])];
    for (const l of all) {
      assert.doesNotMatch(l.speak, latin, `${mode}/${l.id}: ${l.speak}`);
      assert.match(l.speak, mode.startsWith("hi") ? devanagari : telugu, `${mode}/${l.id}`);
      if (mode === "te" || mode === "hi") assert.equal(l.display, l.speak, "pure modes show native script");
    }
  }
  assert.match(line("med", "te-en", { parent: "Amma", child: "Ravi", code: "x", contacts: "", med: "BP" }).display, /BP tablet/, "mixed mode keeps English visible");
});

test("the demo story extracts the same way in all four modes", () => {
  for (const mode of modes) {
    const a = scenarios[mode].normal.answers;
    const turns: Turn[] = [
      ...Object.entries(a.med!).map(([med, [native, text]]) => ({ role: "parent" as const, key: "med" as const, med, native, text })),
      ...(["health", "meals", "mood", "needs", "confirm"] as const).map((key) => ({ role: "parent" as const, key, native: a[key]![0], text: a[key]![1] })),
    ];
    const f = demoFamilyFor(mode);
    for (const useNative of [false, true]) {
      const x = extractLocal(turns.map((t) => ({ ...t, text: useNative ? t.native! : t.text })), ["BP", "Sugar"], f.callName);
      const tag = `${mode} ${useNative ? "native" : "roman"}`;
      assert.deepEqual(x.medicines.map((m) => m.taken), ["yes", "no"], tag);
      assert.deepEqual(x.symptoms, [{ name: "Knee pain", days: 3 }], tag);
      assert.equal(x.meals, "yes", tag);
      assert.equal(x.mood, "low", tag);
      assert.equal(x.loneliness, true, tag);
      assert.deepEqual(x.needs, ["BP strips"], tag);
    }
    const [native, roman] = scenarios[mode].fall.answers.med!.BP;
    assert.equal(detectEmergency(native), "strong", mode);
    assert.equal(detectEmergency(roman), "strong", mode);
  }
});
