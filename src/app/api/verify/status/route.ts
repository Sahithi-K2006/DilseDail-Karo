import { z } from "zod";
import { guard } from "@/lib/server/guard";
import { numberState } from "@/lib/server/messaging";
import { phone } from "@/lib/types";

/** Verified / stopped state for numbers the caller already knows. Never lists numbers. */
export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ numbers: z.array(phone).max(6) }), 60);
  if ("res" in g) return g.res;
  const out: Record<string, { verified: boolean; stopped: boolean }> = {};
  for (const n of g.data.numbers) {
    const s = await numberState(n);
    out[n] = { verified: !!s.verifiedAt, stopped: !!s.stopped };
  }
  return Response.json(out);
}
