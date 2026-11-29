import "server-only";
import type { z } from "zod";

// ponytail: in-memory per server instance; move to Upstash/Redis if abuse spans instances.
const hits = new Map<string, { n: number; reset: number }>();

/** True if this key is over `limit` hits in the window. */
export function limited(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  return ++h.n > limit;
}

export const error = (status: number, message: string) => Response.json({ error: message }, { status });

/**
 * Same-origin check, per-IP rate limit (20/min by default), 64 KB body cap, then strict zod parsing (unknown fields rejected).
 * Returns the parsed body or a Response to send back.
 */
export async function guard<T>(req: Request, schema?: z.ZodType<T>, perMinute = 20): Promise<{ data: T } | { res: Response }> {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return { res: error(403, "Cross-origin requests are not allowed") };

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(`ip:${perMinute}:${ip}`, perMinute, 60_000)) return { res: error(429, "Too many requests. Try again in a minute.") };

  if (!schema) return { data: undefined as T };
  if (Number(req.headers.get("content-length") ?? 0) > 64_000) return { res: error(413, "Request too large") };
  const body = await req.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { res: error(400, "Invalid request") };
  return { data: parsed.data };
}
