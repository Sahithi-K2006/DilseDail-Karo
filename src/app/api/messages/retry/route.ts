import { z } from "zod";
import { error, guard } from "@/lib/server/guard";
import { retry, toPublic } from "@/lib/server/messaging";

export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ id: z.uuid() }));
  if ("res" in g) return g.res;
  const m = await retry(g.data.id);
  if (!m) return error(404, "Message not found");
  return Response.json({ message: toPublic(m) });
}
