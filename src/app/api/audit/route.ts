import { guard } from "@/lib/server/guard";
import { listMessages, toPublic } from "@/lib/server/messaging";

export const dynamic = "force-dynamic";

/** Every message sent and received: time, type, masked number, status. Never bodies. */
export async function GET(req: Request) {
  const g = await guard(req, undefined, 30);
  if ("res" in g) return g.res;
  const msgs = await listMessages(100);
  return Response.json({ entries: msgs.map((m) => ({ ...toPublic(m), status: m.status, direction: m.direction })) });
}
