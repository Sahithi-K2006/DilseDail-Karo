// No "server-only" here so the self-check can import it; it uses node:crypto and is only imported by server code.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** scrypt with a random salt, for verification codes and the family code word. */
export function hashSecret(secret: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(secret.normalize("NFC").toLowerCase(), salt, 32).toString("hex")}`;
}
export function checkSecret(secret: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  return same(scryptSync(secret.normalize("NFC").toLowerCase(), salt, 32).toString("hex"), hash);
}

/** Twilio: base64 HMAC-SHA1 of the full URL followed by each POST param name+value, sorted by name. */
export function twilioSignature(authToken: string, url: string, params: URLSearchParams) {
  const data = [...new Set(params.keys())].sort().reduce((s, k) => s + params.getAll(k).map((v) => k + v).join(""), url);
  return createHmac("sha1", authToken).update(data).digest("base64");
}
export const twilioValid = (authToken: string, url: string, params: URLSearchParams, header: string | null) =>
  !!header && same(twilioSignature(authToken, url, params), header);

/** Meta: "sha256=" + hex HMAC-SHA256 of the raw body with the app secret. */
export const metaSignature = (appSecret: string, rawBody: string) => `sha256=${createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
export const metaValid = (appSecret: string, rawBody: string, header: string | null) => !!header && same(metaSignature(appSecret, rawBody), header);
