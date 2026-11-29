import "server-only";
import { PrismaClient, type Prisma } from "@prisma/client";
import type { CallRecord, Consent, Family } from "@/lib/types";

/**
 * Postgres via Prisma when DATABASE_URL is set, otherwise server memory ("Demo storage").
 * Memory is per server instance and lost on restart; fine for a demo, not for real families.
 */
const FAMILY = "default";
type Mem = { family: Family | null; consent: Consent | null; calls: CallRecord[] };
const g = globalThis as unknown as { prisma?: PrismaClient; mem?: Mem };

export const storageMode: "database" | "memory" = process.env.DATABASE_URL ? "database" : "memory";
const prisma = () => (g.prisma ??= new PrismaClient());
const mem = () => (g.mem ??= { family: null, consent: null, calls: [] });
const json = (v: unknown) => v as Prisma.InputJsonValue;

export async function saveFamily(family: Family) {
  if (storageMode === "memory") return void (mem().family = family);
  await prisma().family.upsert({ where: { id: FAMILY }, create: { id: FAMILY, data: json(family) }, update: { data: json(family) } });
}

export async function saveConsent(c: Consent) {
  if (storageMode === "memory") return void (mem().consent = c);
  const data = { consentAt: new Date(c.at), consentWords: c.words };
  await prisma().family.upsert({ where: { id: FAMILY }, create: { id: FAMILY, ...data }, update: data });
}

export async function saveCall(c: CallRecord) {
  if (storageMode === "memory") {
    const m = mem();
    m.calls = [c, ...m.calls.filter((x) => x.id !== c.id)].slice(0, 50);
    return;
  }
  const data = { at: new Date(c.at), durationSec: c.durationSec, outcome: c.outcome, demo: c.demo, source: c.source, extraction: c.extraction ? json(c.extraction) : undefined };
  await prisma().call.upsert({ where: { id: c.id }, create: { id: c.id, ...data }, update: data });
}
