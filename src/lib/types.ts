import { z } from "zod";

const phone = z
  .string()
  .trim()
  .regex(/^\+[0-9 ]{10,16}$/, "Use the full number with country code, e.g. +91 98765 43210");
const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "Pick a time");
const name = (max: number) => z.string().trim().min(1, "Required").max(max);

export const languages = { te: "Telugu", hi: "Hindi", en: "English" } as const;
export type Lang = keyof typeof languages;

export const familySchema = z.strictObject({
  parentName: name(60),
  callName: name(20),
  age: z.number().int().min(40, "40 or above").max(115),
  city: z.string().trim().max(60),
  language: z.enum(["te", "hi", "en"]),
  parentPhone: phone,
  medicines: z.array(z.strictObject({ name: name(30), time: hhmm })).min(1, "Add at least one medicine").max(10),
  conditions: z.array(name(40)).max(10),
  callTime: hhmm,
  childName: name(40),
  childWhatsApp: phone,
  contacts: z.array(z.strictObject({ relation: name(20), name: name(40), whatsapp: phone })).max(4),
  codeWord: z.string().trim().min(3, "At least 3 letters").max(30),
});
export type Family = z.infer<typeof familySchema>;

const tri = z.enum(["yes", "no", "unclear"]);
export const extractionSchema = z.strictObject({
  medicines: z.array(z.strictObject({ name: z.string(), taken: tri })),
  symptoms: z.array(z.strictObject({ name: z.string(), days: z.number().int().nullable() })),
  meals: tri,
  mood: z.enum(["good", "okay", "low", "unclear"]),
  loneliness: z.boolean(),
  needs: z.array(z.string()),
  emergency: z.boolean(),
  unclear: z.array(z.string()),
  summary_en: z.string().max(500),
  nudge: z.string().nullable(),
});
export type Extraction = z.infer<typeof extractionSchema>;
export type YesNo = z.infer<typeof tri>;

export const qkeys = ["consent", "med", "health", "meals", "mood", "needs", "confirm", "emConfirm"] as const;
export type QKey = (typeof qkeys)[number];
export const turnSchema = z.strictObject({
  role: z.enum(["helper", "parent"]),
  key: z.enum(qkeys).nullable(),
  text: z.string().max(600),
  native: z.string().max(600).optional(),
  med: z.string().max(30).optional(),
});
export type Turn = z.infer<typeof turnSchema>;

export const outcomes = ["completed", "ended-early", "emergency", "no-consent"] as const;
export type Outcome = (typeof outcomes)[number];

/** Why the AI summary wasn't used, shown in the UI so a fallback is never silent. */
export const fallbacks = ["no-key", "timeout", "invalid", "error"] as const;
export type Fallback = (typeof fallbacks)[number];

/** What gets stored about a call: the derived summary only, never audio or the raw transcript. */
export const callRecordSchema = z.strictObject({
  id: z.uuid(),
  at: z.iso.datetime(),
  durationSec: z.number().int().min(0).max(3600),
  outcome: z.enum(outcomes),
  demo: z.boolean(),
  source: z.enum(["llm", "local"]),
  fallback: z.enum(fallbacks).optional(),
  extraction: extractionSchema.nullable(),
});
export type CallRecord = z.infer<typeof callRecordSchema>;

export const consentSchema = z.strictObject({ at: z.iso.datetime(), words: z.string().trim().min(1).max(200) });
export type Consent = z.infer<typeof consentSchema>;
export type EmergencyEvent = { at: string; words: string };
