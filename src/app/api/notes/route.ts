import { guard } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import type { StoredNote } from "../whatsapp/webhook/route";

export const dynamic = "force-dynamic";

/** Voice notes from the family waiting for the next call (ids only). */
export async function GET(req: Request) {
  const g = await guard(req, undefined, 60);
  if ("res" in g) return g.res;
  const notes = await kv.list<StoredNote>("note:", 5);
  return Response.json({ notes: notes.map((n) => ({ id: n.id, at: n.at })) });
}
