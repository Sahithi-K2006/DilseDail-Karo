import { detectEmergency, has, norm, yesNo } from "./keywords.ts";
import type { Extraction, QKey, Turn } from "./types.ts";

/**
 * Rule-based extractor. Used when no LLM key is set, the LLM times out, or its output fails the schema.
 * It never guesses: anything it can't place goes to "unclear".
 */

const SYMPTOMS: [string, string[]][] = [
  ["Knee pain", ["knee*", "mokal*", "మోకాలు*", "మోకాళ్ళ*", "ghutn*", "घुटन*", "घुटने*"]],
  ["Headache", ["headache", "head pain", "tala noppi", "talanoppi", "తలనొప్పి", "తల నొప్పి", "sir dard", "सिर दर्द", "sar dard"]],
  ["Back pain", ["back pain", "backache", "nadumu*", "నడుము*", "kamar", "कमर"]],
  ["Fever", ["fever", "jvaram", "jwaram", "జ్వరం", "bukhar", "बुखार"]],
  ["Cough or cold", ["cough", "cold", "daggu", "దగ్గు", "jalubu", "జలుబు", "khansi", "खांसी", "zukam", "जुकाम"]],
  ["Dizziness", ["dizzy", "dizziness", "kallu tirug", "కళ్ళు తిరుగ", "chakkar", "चक्कर"]],
  ["Tiredness", ["tired", "weak", "weakness", "neerasam", "నీరసం", "kamzori", "कमजोरी", "थकान"]],
  ["Stomach trouble", ["stomach", "kadupu*", "కడుపు*", "pet dard", "पेट"]],
  ["Leg pain", ["leg pain", "kaalu noppi", "కాలు నొప్పి", "pair dard", "पैर"]],
  ["Body pain", ["body pain", "ollu noppi", "ఒళ్ళు నొప్పి", "badan dard", "बदन दर्द"]],
];
const GENERIC_PAIN = ["pain", "ache", "noppi", "నొప్పి", "dard", "दर्द"];

const NUMBERS: [number, string[]][] = [
  [1, ["one", "a", "okka", "oka", "ఒక", "ఒక్క", "ek", "एक"]],
  [2, ["two", "rendu", "రెండు", "do", "दो"]],
  [3, ["three", "moodu", "mudu", "మూడు", "teen", "तीन"]],
  [4, ["four", "naalugu", "nalugu", "నాలుగు", "chaar", "char", "चार"]],
  [5, ["five", "aidu", "ఐదు", "paanch", "पांच", "पाँच"]],
  [7, ["week", "vaaram", "వారం", "hafta", "hafte", "हफ्ते", "हफ़्ते"]],
];
const DAY_WORDS = ["day*", "roju*", "రోజు*", "rojul*", "din", "दिन", "week", "vaaram", "వారం", "hafta", "hafte", "हफ्ते"];

function days(text: string): number | null {
  if (!has(text, DAY_WORDS)) return null;
  const digit = norm(text).match(/\d+/);
  if (digit) return Number(digit[0]);
  for (const [n, words] of NUMBERS) if (has(text, words)) return n;
  return null;
}

const LONELY = ["lonely", "alone", "miss*", "ontari*", "ఒంటరి*", "akel*", "अकेल*", "gurthost*", "గుర్తొస్త*", "yaad", "याद"];
const LOW = [...LONELY, "sad", "low", "bored", "bore", "upset", "digulu", "దిగులు", "baagaledu", "baaga ledu", "బాగాలేదు", "బాగా లేదు", "udaas", "उदास", "man nahi", "मन नहीं", "theek nahi", "ठीक नहीं", "dukh*", "दुख*", "badha", "బాధ*"];
const GOOD = ["good", "happy", "fine", "great", "well", "baagundi", "bagundi", "బాగుంది", "santhosham", "santosham", "సంతోష*", "accha", "achha", "acha", "अच्छा", "badhiya", "बढ़िया", "khush", "खुश"];
const OKAY = ["okay", "ok", "alright", "so so", "theek", "ठीक", "parvaledu", "parvaaledu", "పర్వాలేదు"];

const NEEDS: [string, string[]][] = [
  ["BP strips", ["strip*", "స్ట్రిప్*", "स्ट्रिप*"]],
  ["Medicine refill", ["medicine*", "tablet*", "mandul*", "మందుల*", "మందు*", "dawai", "dawa", "दवा*", "goli", "गोली"]],
  ["Groceries", ["grocer*", "sarukul*", "సరుకుల*", "rice", "biyyam", "బియ్యం", "raashan", "rashan", "राशन", "vegetables", "kooragay*", "కూరగాయ*", "sabzi", "सब्ज़ी", "सब्जी"]],
  ["Milk", ["milk", "paalu", "పాలు", "doodh", "दूध"]],
  ["Bill payment", ["bill*", "బిల్లు*", "बिल", "current", "electricity", "బిల్"]],
  ["Gas cylinder", ["gas", "cylinder", "సిలిండర్", "सिलेंडर"]],
];
const NOTHING = ["nothing", "emi vaddu", "em vaddu", "emi ledu", "ఏమీ వద్దు", "ఏమి వద్దు", "ఏమీ లేదు", "kuch nahi", "kuch nahin", "कुछ नहीं"];

/** Last parent answer for a question (a repeated question keeps only the second answer). */
function answer(turns: Turn[], key: QKey, med?: string) {
  const t = turns.filter((x) => x.role === "parent" && x.key === key && (med === undefined || x.med === med)).at(-1);
  return t?.text ?? "";
}

export function extractLocal(turns: Turn[], medicines: string[], callName = "Amma"): Extraction {
  const unclear: string[] = [];
  const confirmedNo = yesNo(answer(turns, "confirm")) === "no";

  const meds = medicines.map((name) => {
    const taken = confirmedNo ? "unclear" : yesNo(answer(turns, "med", name));
    if (taken === "unclear") unclear.push(`${name} tablet`);
    return { name, taken };
  });

  const health = answer(turns, "health");
  const symptoms = SYMPTOMS.filter(([, k]) => has(health, k)).map(([name]) => ({ name, days: days(health) }));
  if (!symptoms.length && has(health, GENERIC_PAIN) && yesNo(health) !== "no") symptoms.push({ name: "Pain", days: days(health) });
  if (!symptoms.length && health.trim() && yesNo(health) !== "no") unclear.push("Health answer");

  const meals = yesNo(answer(turns, "meals"));
  if (meals === "unclear") unclear.push("Meals");

  const moodText = answer(turns, "mood");
  const mood = !moodText.trim() ? "unclear" : has(moodText, LOW) ? "low" : has(moodText, GOOD) ? "good" : has(moodText, OKAY) ? "okay" : "unclear";
  if (mood === "unclear") unclear.push("Mood");
  const loneliness = turns.some((t) => t.role === "parent" && has(t.text, LONELY));

  const needsText = answer(turns, "needs");
  const needs = NEEDS.filter(([, k]) => has(needsText, k)).map(([n]) => n);
  if (!needs.length && needsText.trim() && !has(needsText, NOTHING) && yesNo(needsText) !== "no") unclear.push("Needs");

  const emergency = turns.some((t) => t.role === "parent" && detectEmergency(t.text) === "strong");

  // Summary: short, English, never a diagnosis.
  const lines: string[] = [];
  const took = meds.filter((m) => m.taken === "yes").map((m) => m.name);
  const missed = meds.filter((m) => m.taken === "no").map((m) => m.name);
  if (emergency) lines.push(`${callName} reported an emergency on the call. Family alerted.`);
  if (took.length) lines.push(`Took ${took.join(" and ")} tablet${took.length > 1 ? "s" : ""}.`);
  if (missed.length) lines.push(`Missed ${missed.join(" and ")} tablet${missed.length > 1 ? "s" : ""}.`);
  for (const s of symptoms) lines.push(`${s.name}${s.days ? `, day ${s.days}` : ""}.`);
  if (meals === "no") lines.push("Skipped a meal.");
  if (needs.length) lines.push(`Needs ${needs.join(", ")}.`);
  if (mood === "low") lines.push(loneliness ? "Sounded low, misses you." : "Sounded low.");
  else if (mood === "good") lines.push("Sounded cheerful.");
  else if (mood === "okay") lines.push("Sounded okay.");
  const summary_en = lines.join(" ").split(/\s+/).slice(0, 60).join(" ");

  // Nudge only when something deserves a personal call.
  // ponytail: pronoun from the relation word (Nanna/Appa/Papa = father); add a setup field if families need more.
  const he = /^(nanna|appa|papa|pitaji|dad|father|bapu|abba)/i.test(callName);
  const [her, she] = he ? ["his", "he"] : ["her", "she"];
  const reasons: string[] = [];
  if (loneliness) reasons.push(`${callName} misses you`);
  else if (mood === "low") reasons.push(`${callName} sounded low`);
  const s0 = symptoms[0];
  if (s0) reasons.push(s0.name.endsWith(" pain") ? `${her} ${s0.name.slice(0, -5).toLowerCase()} hurts` : `${she} mentioned ${s0.name.toLowerCase()}`);
  if (missed.length) reasons.push(`${she} missed ${her} ${missed[0]} tablet`);
  const n = reasons.slice(0, 2).join(" and ");
  const nudge = n && !emergency ? `${n[0].toUpperCase()}${n.slice(1)}. Call ${he ? "him" : "her"} tonight?` : null;

  return { medicines: meds, symptoms, meals, mood, loneliness, needs, emergency, unclear, summary_en, nudge };
}
