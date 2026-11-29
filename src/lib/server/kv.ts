import "server-only";
import { PrismaClient, type Prisma } from "@prisma/client";

/**
 * Tiny key-value store: Postgres (via Prisma) when DATABASE_URL is set, otherwise server memory ("Demo storage").
 * Memory is per server instance and is lost on restart.
 */
type Row = { value: unknown; expiresAt: number | null; updatedAt: number };
const g = globalThis as unknown as { prisma?: PrismaClient; kv?: Map<string, Row> };

export const storageMode: "database" | "memory" = process.env.DATABASE_URL ? "database" : "memory";
const db = () => (g.prisma ??= new PrismaClient());
const mem = () => (g.kv ??= new Map());
const live = (expiresAt: number | null) => expiresAt === null || expiresAt > Date.now();

export async function get<T>(key: string): Promise<T | null> {
  if (storageMode === "memory") {
    const r = mem().get(key);
    return r && live(r.expiresAt) ? (r.value as T) : null;
  }
  const r = await db().kv.findUnique({ where: { key } });
  return r && live(r.expiresAt?.getTime() ?? null) ? (r.value as T) : null;
}

export async function set(key: string, value: unknown, ttlMs?: number) {
  const expiresAt = ttlMs ? Date.now() + ttlMs : null;
  if (storageMode === "memory") return void mem().set(key, { value, expiresAt, updatedAt: Date.now() });
  const data = { value: value as Prisma.InputJsonValue, expiresAt: expiresAt ? new Date(expiresAt) : null };
  await db().kv.upsert({ where: { key }, create: { key, ...data }, update: data });
}

export async function del(key: string) {
  if (storageMode === "memory") return void mem().delete(key);
  await db().kv.deleteMany({ where: { key } });
}

/** Values whose key starts with prefix, newest first. */
export async function list<T>(prefix: string, limit = 50): Promise<T[]> {
  if (storageMode === "memory") {
    return [...mem().entries()]
      .filter(([k, r]) => k.startsWith(prefix) && live(r.expiresAt))
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
      .slice(0, limit)
      .map(([, r]) => r.value as T);
  }
  const rows = await db().kv.findMany({ where: { key: { startsWith: prefix } }, orderBy: { updatedAt: "desc" }, take: limit });
  return rows.filter((r) => live(r.expiresAt?.getTime() ?? null)).map((r) => r.value as T);
}

/** Delete every key (used by "Delete all data"). */
export async function clear() {
  if (storageMode === "memory") return void mem().clear();
  await db().kv.deleteMany({});
}
