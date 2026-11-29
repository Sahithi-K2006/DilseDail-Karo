import { z } from "zod";
import { guard } from "@/lib/server/guard";
import { saveCall, saveConsent } from "@/lib/server/db";
import { callRecordSchema, consentSchema } from "@/lib/types";

// ponytail: trusts the client's extraction; Phase 4 re-checks it with the outbound guard before anything is sent.
export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ call: callRecordSchema, consent: consentSchema.optional() }));
  if ("res" in g) return g.res;
  if (g.data.consent) await saveConsent(g.data.consent);
  await saveCall(g.data.call);
  return Response.json({ ok: true });
}
