import { z } from "zod";

export const phone = z
  .string()
  .trim()
  .regex(/^\+[0-9 ]{10,16}$/, "Use the full number with country code, e.g. +91 98765 43210");
const hhmm = z.string().regex(/^\d{2}:\d{2}$/, "Pick a time");
const name = (max: number) => z.string().trim().min(1, "Required").max(max);

export const languages = { te: "Telugu", "te-en": "Telugu + English mix", hi: "Hindi", "hi-en": "Hindi + English mix" } as const;
export type Lang = keyof typeof languages;

export const familySchema = z.strictObject({
  parentName: name(60),
  callName: name(20),
  age: z.number().int().min(40, "40 or above").max(115),
  city: z.string().trim().max(60),
  language: z.enum(["te", "te-en", "hi", "hi-en"]),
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
  medicines: z.array(z.strictObject({ name: z.string().max(30), taken: tri })).max(10),
  symptoms: z.array(z.strictObject({ name: z.string().max(40), days: z.number().int().min(0).max(365).nullable() })).max(8),
  meals: tri,
  mood: z.enum(["good", "okay", "low", "unclear"]),
  loneliness: z.boolean(),
  needs: z.array(z.string().max(40)).max(8),
  emergency: z.boolean(),
  unclear: z.array(z.string().max(40)).max(12),
  summary_en: z.string().max(500),
  nudge: z.string().max(200).nullable(),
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
  /** Demo calls only: the demo family's names (Lakshmi Amma / Kamla Devi), so messages use the right name. */
  who: z.strictObject({ parentName: z.string().trim().min(1).max(40).regex(/^[\p{L} .]+$/u), callName: z.string().trim().min(1).max(20).regex(/^[\p{L} .]+$/u) }).optional(),
});
export type CallRecord = z.infer<typeof callRecordSchema>;

export const consentSchema = z.strictObject({ at: z.iso.datetime(), words: z.string().trim().min(1).max(200) });
export type Consent = z.infer<typeof consentSchema>;
export type Alert = { name: string; relation: string; message: PublicMessage };
export type EmergencyEvent = { at: string; words: string; alerts?: Alert[]; error?: string };

export const messageStatuses = ["queued", "sent", "delivered", "read", "failed", "not-verified", "stopped", "blocked"] as const;
export type MessageStatus = (typeof messageStatuses)[number];
export const finalStatuses: MessageStatus[] = ["delivered", "read", "failed", "not-verified", "stopped", "blocked"];
/** What the browser may see about a message: masked number, no body. */
export type PublicMessage = { id: string; kind: string; to: string; status: MessageStatus; error?: string; at: string };
