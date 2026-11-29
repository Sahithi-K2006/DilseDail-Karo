import { base, confirmLine, line, lineKeys, type Vars } from "./i18n.ts";
import { demoFamilyFor, scenarios, type ScenarioId } from "./demoData.ts";
import { toSpeak } from "./pronunciation.ts";
import type { Family, Lang } from "./types.ts";

export const modes: Lang[] = ["te", "te-en", "hi", "hi-en"];
export type Role = "helper" | "parent";

/**
 * One voice per character. Helper (Kavya): slow and clear. Parent in the demo: same voice, older and slower.
 * edge-tts takes pitch in Hz only; -25Hz is about -12% for these voices.
 */
export function voiceFor(mode: Lang, role: Role) {
  const voice = base(mode) === "hi" ? "hi-IN-SwaraNeural" : "te-IN-ShrutiNeural";
  return role === "helper" ? { voice, rate: "-10%", pitch: "+0Hz" } : { voice, rate: "-15%", pitch: "-25Hz" };
}

/** Small stable hash, so the app only plays an mp3 whose text matches what it is about to say. */
export function textHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

export const varsFor = (f: Family, med = ""): Vars => ({
  parent: f.callName,
  child: f.childName,
  code: f.codeWord,
  contacts: [f.childName, ...f.contacts.map((c) => c.name)].join(", "),
  med,
});
export const parentLineId = (scenario: ScenarioId, key: string, med?: string) => `amma-${scenario}-${key}${med ? `-${med.toLowerCase()}` : ""}`;

/** Every line the demos can say, in every mode. Feeds scripts/generate-audio. */
export function demoLines() {
  const out: { key: string; role: Role; speak: string }[] = [];
  for (const mode of modes) {
    const f = demoFamilyFor(mode);
    const helper = [
      ...lineKeys.filter((k) => k !== "med").map((k) => line(k, mode, varsFor(f))),
      ...f.medicines.map((m) => line("med", mode, varsFor(f, m.name))),
      confirmLine(mode, [{ name: "BP", taken: "yes" }, { name: "Sugar", taken: "no" }]),
    ];
    for (const l of helper) out.push({ key: `${mode}/${l.id}`, role: "helper", speak: l.speak });
    for (const [sid, sc] of Object.entries(scenarios[mode]) as [ScenarioId, (typeof scenarios)[Lang][ScenarioId]][]) {
      for (const [k, a] of Object.entries(sc.answers)) {
        if (k === "med") for (const [med, [native]] of Object.entries(a as Record<string, [string, string]>)) out.push({ key: `${mode}/${parentLineId(sid, k, med)}`, role: "parent", speak: toSpeak(native, base(mode)) });
        else out.push({ key: `${mode}/${parentLineId(sid, k)}`, role: "parent", speak: toSpeak((a as [string, string])[0], base(mode)) });
      }
    }
  }
  return out;
}
