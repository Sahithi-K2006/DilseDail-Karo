import { z } from "zod";
import { error, guard, limited } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";

// ponytail: no accounts, so anyone with the link can wipe the one demo family. Put this behind sign-in for real families.
export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ confirm: z.literal("DELETE") }));
  if ("res" in g) return g.res;
  if (limited("delete-all", 5, 60 * 60_000)) return error(429, "Try again later.");
  await kv.clear(); // family, consent, calls, numbers, codes, messages, voice notes
  console.info("delete-all: all family data removed");
  return Response.json({ ok: true });
}
