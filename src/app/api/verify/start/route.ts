import { randomInt } from "node:crypto";
import { z } from "zod";
import { error, guard, limited } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import { hashSecret } from "@/lib/server/crypto";
import { send, toPublic } from "@/lib/server/messaging";
import { verificationMessage } from "@/lib/message";
import { normalize } from "@/lib/phone";
import { phone } from "@/lib/types";

/** Sends a 6-digit code to the number on WhatsApp. Stored hashed, valid 10 minutes, 3 attempts, 5 codes/hour per number. */
export async function POST(req: Request) {
  const g = await guard(req, z.strictObject({ number: phone }));
  if ("res" in g) return g.res;
  const n = normalize(g.data.number);
  if (limited(`otp:${n}`, 5, 60 * 60_000)) return error(429, "Too many codes for this number. Try again in an hour.");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = Date.now() + 10 * 60_000;
  await kv.set(`otp:${n}`, { hash: hashSecret(code), attempts: 0, expiresAt }, 10 * 60_000);
  const m = await send("verification", n, verificationMessage(code), { requireVerified: false, allowStopped: true });
  if (m.status === "failed") await kv.del(`otp:${n}`);
  return Response.json({ message: toPublic(m) });
}
