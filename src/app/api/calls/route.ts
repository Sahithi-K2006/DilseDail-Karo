import { z } from "zod";
import { guard } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import { getConsent, getFamily, send, toPublic } from "@/lib/server/messaging";
import { summaryMessage } from "@/lib/message";
import { callRecordSchema, consentSchema } from "@/lib/types";

/** Saves the call summary and sends it to the child's verified WhatsApp. */
export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ call: callRecordSchema, consent: consentSchema.optional() }));
  if ("res" in g) return g.res;
  const { call, consent } = g.data;
  if (consent) await kv.set("consent", consent);
  await kv.set(`call:${call.id}`, call); // summary only: no audio, no transcript

  const family = await getFamily();
  // Demo calls play a scripted spoken consent; real calls need it recorded.
  const consented = call.demo || !!(await getConsent());
  if (!call.extraction || call.outcome === "no-consent" || !consented) return Response.json({ message: null, skipped: "No consent, so no summary is sent." });
  if (!family) return Response.json({ message: null, skipped: "Save Family Setup first so we know where to send it." });

  // Built server-side from validated fields; the outbound guard still checks every word before it leaves.
  const callName = (call.demo && call.who?.callName) || family.callName;
  const m = await send("summary", family.childWhatsApp, summaryMessage(call.extraction, callName, new Date(call.at)));
  return Response.json({ message: toPublic(m) });
}
