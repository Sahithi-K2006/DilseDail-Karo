import { z } from "zod";
import { guard } from "@/lib/server/guard";
import { getMessage, toPublic } from "@/lib/server/messaging";

/** Delivery status for message ids the caller was given. */
export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ ids: z.array(z.uuid()).max(10) }), 60);
  if ("res" in g) return g.res;
  const found = await Promise.all(g.data.ids.map(getMessage));
  return Response.json({ messages: found.filter((m) => m && m.direction === "out").map((m) => toPublic(m!)) });
}
