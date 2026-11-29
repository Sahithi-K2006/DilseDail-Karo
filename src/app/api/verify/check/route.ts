import { z } from "zod";
import { error, guard } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import { checkSecret } from "@/lib/server/crypto";
import { setNumberState } from "@/lib/server/messaging";
import { normalize } from "@/lib/phone";
import { phone } from "@/lib/types";

type Otp = { hash: string; attempts: number; expiresAt: number };

export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ number: phone, code: z.string().regex(/^\d{6}$/) }));
  if ("res" in g) return g.res;
  const n = normalize(g.data.number);
  const otp = await kv.get<Otp>(`otp:${n}`);
  if (!otp) return error(400, "That code has expired. Send a new one.");
  if (!checkSecret(g.data.code, otp.hash)) {
    const attempts = otp.attempts + 1;
    if (attempts >= 3) {
      await kv.del(`otp:${n}`);
      return error(400, "Wrong code three times. Send a new one.");
    }
    await kv.set(`otp:${n}`, { ...otp, attempts }, otp.expiresAt - Date.now());
    return error(400, `Wrong code. ${3 - attempts} ${3 - attempts === 1 ? "try" : "tries"} left.`);
  }
  await kv.del(`otp:${n}`);
  await setNumberState(n, { verifiedAt: new Date().toISOString(), stopped: false });
  return Response.json({ verified: true });
}
