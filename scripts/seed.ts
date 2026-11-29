/**
 * Seeds the database with the demo family (Lakshmi Amma), her consent and one call summary,
 * so STATUS on WhatsApp has something to reply with straight after deploy.
 * Run: npm run seed   (needs DATABASE_URL; tables created with npx prisma db push)
 */
import prismaPkg from "@prisma/client";
import { randomUUID } from "node:crypto";
import { demoFamily, scenarios } from "../src/lib/demoData.ts";
import { hashSecret } from "../src/lib/server/crypto.ts";
import { extractLocal } from "../src/lib/extract-local.ts";
import type { Turn } from "../src/lib/types.ts";

if (!process.env.DATABASE_URL) {
  console.log("No DATABASE_URL: nothing to seed. In demo storage the app sends the demo family to the server when it opens.");
  process.exit(0);
}

const { PrismaClient } = prismaPkg;
const db = new PrismaClient();
const { codeWord, ...family } = demoFamily;
const a = scenarios.te.normal.answers;
const turns: Turn[] = [
  ...Object.entries(a.med!).map(([med, [native, text]]) => ({ role: "parent" as const, key: "med" as const, med, native, text })),
  ...(["health", "meals", "mood", "needs", "confirm"] as const).map((key) => ({ role: "parent" as const, key, native: a[key]![0], text: a[key]![1] })),
];
const now = new Date();
const call = {
  id: randomUUID(),
  at: now.toISOString(),
  durationSec: 61,
  outcome: "completed",
  demo: true,
  source: "local",
  extraction: extractLocal(turns, demoFamily.medicines.map((m) => m.name), demoFamily.callName),
};

const put = (key: string, value: object) => db.kv.upsert({ where: { key }, create: { key, value }, update: { value } });
await put("family", { ...family, codeHash: hashSecret(codeWord) });
await put("consent", { at: now.toISOString(), words: "Avunu, sare" });
await put(`call:${call.id}`, call);
await db.$disconnect();
console.log(`Seeded the demo family, consent and one summary: ${call.extraction.summary_en}`);
