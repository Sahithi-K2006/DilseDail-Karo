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

export type QKey = "consent" | "med" | "health" | "meals" | "mood" | "needs" | "confirm" | "emConfirm";
export type Turn = { role: "helper" | "parent"; key: QKey | null; text: string; native?: string; med?: string };

export type Outcome = "completed" | "ended-early" | "emergency" | "no-consent";
export type CallRecord = {
  id: string;
  at: string;
  durationSec: number;
  outcome: Outcome;
  demo: boolean;
  turns: Turn[];
  extraction: Extraction | null;
};
export type Consent = { at: string; words: string };
export type EmergencyEvent = { at: string; words: string };
