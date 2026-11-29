import type { EmergencyKind } from "./keywords.ts";
import type { Extraction } from "./types.ts";

// ponytail: pronoun from the relation word (Nanna/Appa/Papa = father); add a setup field if families need more.
export const pronouns = (callName: string) =>
  /^(nanna|appa|papa|pitaji|dad|father|bapu|abba)/i.test(callName) ? { her: "his", she: "he", obj: "him" } : { her: "her", she: "she", obj: "her" };

const istTime = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();

export function emergencyMessage(kind: EmergencyKind, parentName: string, callName: string, at: Date, parentPhone: string) {
  const p = pronouns(callName);
  const what: Record<EmergencyKind, string> = {
    fell: `said ${p.she} fell`,
    chest: `said ${p.she} has chest pain`,
    breath: `said ${p.she} can't breathe properly`,
    faint: `said ${p.she} feels faint or dizzy`,
    help: "called for help",
    unwell: "may need help",
  };
  return `URGENT: ${parentName} ${what[kind]} on the evening call at ${istTime(at)}. Please call ${p.obj} now: ${parentPhone}.`;
}

export const missedMessage = (callName: string) =>
  `Dil Se Dial Karo: ${callName} didn't pick up today's call, even after a retry. Please check on ${pronouns(callName).obj}.`;

export const verificationMessage = (code: string) =>
  `Dil Se Dial Karo: your verification code is ${code}. It expires in 10 minutes. Type it only on the Dil Se Dial Karo setup screen.`;

/** The exact WhatsApp text sent to the child after a call (kept under 60 words). */
export function summaryMessage(x: Extraction, callName: string, at: Date) {
  const date = at.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const lines = [`Dil Se Dial Karo: ${callName}'s update (${date})`];
  if (x.emergency) lines.push(`🚨 Reported an emergency on the call. Family alerted.`);
  const meds = x.medicines.map((m) => `${m.taken === "yes" ? "✅" : m.taken === "no" ? "❌" : "❔"} ${m.name} tablet`).join("  ");
  if (meds) lines.push(meds);
  for (const s of x.symptoms) lines.push(`⚠️ ${s.name}${s.days ? `, day ${s.days}` : ""}`);
  if (x.meals === "no") lines.push("🍽️ Skipped a meal");
  if (x.needs.length) lines.push(`🛒 Needs: ${x.needs.join(", ")}`);
  const mood = x.mood === "low" ? (x.loneliness ? "Sounded low, misses you." : "Sounded low.") : x.mood === "good" ? "Sounded cheerful." : x.mood === "okay" ? "Sounded okay." : "";
  const call = x.nudge ? ` Call ${pronouns(callName).obj} tonight?` : "";
  if (mood || call) lines.push(`💛 ${mood}${call}`.trim());
  lines.push(`Reply with a voice note and ${callName} will hear it on tomorrow's call.`);
  return lines.join("\n");
}

/** Two things to bring up on the call, most important first. */
export function talkingPoints(x: Extraction, callName: string): string[] {
  const pts: string[] = [];
  for (const s of x.symptoms) pts.push(`Ask how the ${s.name.toLowerCase()} is today${s.days ? ` (day ${s.days})` : ""} and whether a doctor visit would help.`);
  for (const m of x.medicines.filter((m) => m.taken === "no")) pts.push(`Gently remind ${callName} about the ${m.name} tablet.`);
  if (x.needs.length) pts.push(`Offer to order ${x.needs.join(" and ")} for ${callName}.`);
  if (x.loneliness || x.mood === "low") pts.push(`Share something from your day; ${callName} has been missing you.`);
  if (x.meals === "no") pts.push(`Check whether ${callName} has eaten.`);
  return pts.slice(0, 2);
}
