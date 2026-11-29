import type { YesNo } from "./types.ts";

/**
 * Multilingual keyword matching (English, Hindi, Telugu; native script and romanised).
 * "word"   = whole token
 * "pre*"   = token starting with pre (Telugu/Hindi verbs inflect at the end)
 * "two words" = phrase starting at a word boundary
 */
export function norm(text: string) {
  return text.toLowerCase().normalize("NFC").replace(/[’‘]/g, "'");
}

export function has(text: string, keys: readonly string[]) {
  const n = norm(text);
  const tokens = n.split(/[^\p{L}\p{M}\p{N}']+/u).filter(Boolean);
  const joined = ` ${tokens.join(" ")}`;
  // Phrases must start at a word boundary ("కాలు నొప్పి" must not match inside "మోకాలు నొప్పి") but may end mid-word ("gir gay" -> "gir gayi").
  return keys.some((k) =>
    k.includes(" ") ? joined.includes(` ${k}`) : k.endsWith("*") ? tokens.some((t) => t.startsWith(k.slice(0, -1))) : tokens.includes(k),
  );
}

// Runs locally before any API call, so an emergency is caught even when the AI is down.
const STRONG = [
  "fell", "fallen", "fall down", "falling", "chest pain", "can't breathe", "cant breathe", "cannot breathe", "not able to breathe",
  "heart attack", "fainted", "unconscious", "bleeding a lot",
  "gir gay", "gir padi", "गिर गई", "गिर गया", "गिर पड़ी", "seene mein dard", "सीने में दर्द", "saans nahi", "सांस नहीं", "साँस नहीं", "bachao", "बचाओ", "behosh", "बेहोश",
  "padipoy*", "పడిపోయ*", "chathi noppi", "chaati noppi", "chati noppi", "ఛాతీ నొప్పి", "ఛాతి నొప్పి", "oopiri adat", "oopiri aadat", "ఊపిరి ఆడ",
  "kapadandi", "కాపాడండి", "spruha", "స్పృహ",
] as const;
const WEAK = [
  "dizzy", "dizziness", "bleeding", "breathless", "chakkar", "चक्कर", "khoon", "खून",
  "kallu tirug", "కళ్ళు తిరుగ", "raktam", "రక్తం", "aayasam", "ఆయాసం",
] as const;

/** strong = alert now; weak = ask one confirming question first. */
export function detectEmergency(text: string): "strong" | "weak" | null {
  if (has(text, STRONG)) return "strong";
  if (has(text, WEAK)) return "weak";
  return null;
}

export type EmergencyKind = "fell" | "chest" | "breath" | "faint" | "help" | "unwell";
const KINDS: [EmergencyKind, string[]][] = [
  ["fell", ["fell", "fallen", "fall down", "falling", "gir gay", "gir padi", "गिर गई", "गिर गया", "गिर पड़ी", "padipoy*", "పడిపోయ*"]],
  ["chest", ["chest pain", "heart attack", "seene mein dard", "सीने में दर्द", "chathi noppi", "chaati noppi", "chati noppi", "ఛాతీ నొప్పి", "ఛాతి నొప్పి"]],
  ["breath", ["can't breathe", "cant breathe", "cannot breathe", "not able to breathe", "breathless", "saans nahi", "सांस नहीं", "साँस नहीं", "oopiri adat", "oopiri aadat", "ఊపిరి ఆడ", "aayasam", "ఆయాసం"]],
  ["faint", ["fainted", "unconscious", "behosh", "बेहोश", "spruha", "స్పృహ", "dizzy", "dizziness", "chakkar", "चक्कर", "kallu tirug", "కళ్ళు తిరుగ"]],
  ["help", ["bachao", "बचाओ", "kapadandi", "కాపాడండి"]],
];
/** Which kind of emergency, so alerts describe it without quoting the raw transcript. */
export function emergencyKind(text: string): EmergencyKind {
  return KINDS.find(([, k]) => has(text, k))?.[0] ?? "unwell";
}

const STOP = ["stop", "call later", "later", "busy", "tarvaata", "taruvaata", "తర్వాత", "తరువాత", "aapandi", "ఆపండి", "ఆపు", "baad mein", "बाद में", "band karo", "बंद करो"] as const;
export const isStop = (text: string) => has(text, STOP);

const NO = [
  "no", "nope", "not", "didn't", "didnt", "forgot", "forg*", "missed", "nahi", "nahin", "nai", "नहीं", "नही", "bhool*", "भूल*",
  "ledu", "ledhu", "kaadu", "vaddu", "లేదు", "కాదు", "వద్దు", "marchipo*", "మర్చిపో*", "vesukole*", "వేసుకోలే*", "tinale*", "తినలే*",
] as const;
const YES = [
  "yes", "yeah", "yep", "ok", "okay", "sure", "took", "taken", "did", "done", "ate", "haa", "ha", "haan", "han", "ji", "jee", "हाँ", "हां", "हा", "जी", "li", "liya", "le li", "khaya", "kha liya", "खाया", "ली", "लिया",
  "avunu", "avnu", "అవును", "హా", "sare", "సరే", "vesukunn*", "వేసుకున్న*", "tinn*", "తిన్న*", "chesa*", "చేశా*", "theek", "ठीक",
] as const;

export function yesNo(text: string): YesNo {
  if (!text.trim()) return "unclear";
  // Telugu negation is a suffix: vesukoledu, tinaledu, చేయలేదు.
  if (has(text, NO) || /ledu\b|లేదు/u.test(norm(text))) return "no";
  if (has(text, YES)) return "yes";
  return "unclear";
}
