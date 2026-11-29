import { z } from "zod";
import { error, guard, limited } from "@/lib/server/guard";
import { getFamily, send, toPublic } from "@/lib/server/messaging";
import { emergencyMessage } from "@/lib/message";
import { callRecordSchema } from "@/lib/types";

const body = z.strictObject({
  at: z.iso.datetime(),
  kind: z.enum(["fell", "chest", "breath", "faint", "help", "unwell"]),
  who: callRecordSchema.shape.who, // demo only: the demo family's names
});

/** Alerts the child and every emergency contact at once; each failed send is retried once. */
export async function POST(req: Request) {
  const g = await guard(req, body);
  if ("res" in g) return g.res;
  if (limited("emergency", 6, 10 * 60_000)) return error(429, "Alerts were just sent. Wait a few minutes before sending again.");
  const family = await getFamily();
  if (!family) return error(409, "Save Family Setup first so we know who to alert.");

  const who = g.data.who ?? family;
  const text = emergencyMessage(g.data.kind, who.parentName, who.callName, new Date(g.data.at), family.parentPhone);
  const people = [{ name: family.childName, relation: "Child", whatsapp: family.childWhatsApp }, ...family.contacts];
  const sent = await Promise.all(people.map((p) => send("emergency", p.whatsapp, text, { retries: 1 })));
  return Response.json({ alerts: people.map((p, i) => ({ name: p.name, relation: p.relation, message: toPublic(sent[i]) })) });
}
