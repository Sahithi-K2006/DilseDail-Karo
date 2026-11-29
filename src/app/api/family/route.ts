import { z } from "zod";
import { guard } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import { hashSecret } from "@/lib/server/crypto";
import type { StoredFamily } from "@/lib/server/messaging";
import { familySchema } from "@/lib/types";

// ponytail: no accounts, so whoever opens the deployed app can edit the one family. Numbers still need a WhatsApp code to receive anything.
export async function PUT(req: Request) {
  const g = await guard(req, z.strictObject({ family: familySchema }));
  if ("res" in g) return g.res;
  const { codeWord, ...rest } = g.data.family;
  const stored: StoredFamily = { ...rest, codeHash: hashSecret(codeWord) }; // code word is stored hashed only
  await kv.set("family", stored);
  return Response.json({ ok: true });
}
