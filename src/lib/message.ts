import type { Extraction } from "./types.ts";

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
  const call = x.nudge ? " Call tonight?" : "";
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
