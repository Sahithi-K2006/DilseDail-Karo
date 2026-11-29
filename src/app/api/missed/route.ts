import { error, guard, limited } from "@/lib/server/guard";
import { getFamily, send, toPublic } from "@/lib/server/messaging";
import { missedMessage } from "@/lib/message";

/** Called after the call went unanswered twice. */
export async function POST(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  if (limited("missed", 5, 10 * 60_000)) return error(429, "Already sent. Try again in a few minutes.");
  const family = await getFamily();
  if (!family) return error(409, "Save Family Setup first.");
  const m = await send("missed", family.childWhatsApp, missedMessage(family.callName));
  return Response.json({ message: toPublic(m) });
}
