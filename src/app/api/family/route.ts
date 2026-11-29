import { z } from "zod";
import { guard } from "@/lib/server/guard";
import { saveFamily } from "@/lib/server/db";
import { familySchema } from "@/lib/types";

export async function PUT(req: Request) {
  const g = await guard(req, z.strictObject({ family: familySchema }));
  if ("res" in g) return g.res;
  await saveFamily(g.data.family);
  return Response.json({ ok: true });
}
