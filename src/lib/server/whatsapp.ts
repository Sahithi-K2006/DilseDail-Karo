import "server-only";
import { metaValid, twilioValid } from "./crypto";
import type { MessageStatus } from "@/lib/types";

/** WhatsApp provider chosen by WHATSAPP_PROVIDER: "twilio" (default) or "meta". */
const env = process.env;
export const provider: "twilio" | "meta" = env.WHATSAPP_PROVIDER === "meta" ? "meta" : "twilio";
export const configured =
  provider === "twilio"
    ? !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_WHATSAPP_FROM)
    : !!(env.META_ACCESS_TOKEN && env.META_PHONE_NUMBER_ID);

const GRAPH = "https://graph.facebook.com/v21.0";
const twilioAuth = () => `Basic ${Buffer.from(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`).toString("base64")}`;
const webhookUrl = () => `${env.APP_BASE_URL?.replace(/\/$/, "")}/api/whatsapp/webhook`;

export function mapStatus(s: string): MessageStatus {
  if (s === "delivered" || s === "read" || s === "sent") return s;
  if (s === "failed" || s === "undelivered") return "failed";
  return "queued"; // accepted, queued, sending
}

/** Sends a text. Throws with a readable reason on failure. `to` is E.164. */
export async function sendWhatsApp(to: string, text: string): Promise<{ providerId: string; status: MessageStatus }> {
  if (!configured) throw new Error("WhatsApp isn't connected: add your provider keys to the environment");
  const signal = AbortSignal.timeout(10000);
  if (provider === "twilio") {
    const form = new URLSearchParams({ From: env.TWILIO_WHATSAPP_FROM!, To: `whatsapp:${to}`, Body: text });
    if (env.APP_BASE_URL?.startsWith("https://")) form.set("StatusCallback", webhookUrl());
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
      method: "POST",
      signal,
      headers: { Authorization: twilioAuth(), "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Twilio ${j.code ?? r.status}: ${j.message ?? "send failed"}`);
    return { providerId: j.sid, status: mapStatus(j.status ?? "queued") };
  }
  const r = await fetch(`${GRAPH}/${env.META_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    signal,
    headers: { Authorization: `Bearer ${env.META_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: to.slice(1), type: "text", text: { body: text } }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Meta ${j.error?.code ?? r.status}: ${j.error?.message ?? "send failed"}`);
  return { providerId: j.messages?.[0]?.id, status: "queued" };
}

/** Downloads an inbound voice note. `ref` is a Twilio media URL or a Meta media id. */
export async function downloadMedia(ref: string): Promise<{ bytes: Buffer; mime: string }> {
  const signal = AbortSignal.timeout(10000);
  let url = ref;
  let auth = twilioAuth();
  if (provider === "meta") {
    auth = `Bearer ${env.META_ACCESS_TOKEN}`;
    const meta = await fetch(`${GRAPH}/${encodeURIComponent(ref)}`, { headers: { Authorization: auth }, signal }).then((r) => r.json());
    url = meta.url;
  } else if (!/^https:\/\/api\.twilio\.com\//.test(url)) {
    throw new Error("Unexpected media host"); // never fetch arbitrary URLs from a webhook body
  }
  const r = await fetch(url, { headers: { Authorization: auth }, signal });
  if (!r.ok) throw new Error(`media ${r.status}`);
  const bytes = Buffer.from(await r.arrayBuffer());
  if (bytes.length > 2_000_000) throw new Error("Voice note too large");
  return { bytes, mime: r.headers.get("content-type")?.split(";")[0] ?? "audio/ogg" };
}

export type Inbound = { from: string; text?: string; media?: { ref: string; mime: string } };
export type StatusUpdate = { providerId: string; status: MessageStatus; error?: string };

/** Verifies the provider signature and parses the webhook. Returns null when the signature is missing or wrong. */
export function parseWebhook(req: Request, raw: string): { inbound: Inbound[]; statuses: StatusUpdate[] } | null {
  if (provider === "twilio") {
    const params = new URLSearchParams(raw);
    const url = env.APP_BASE_URL ? webhookUrl() : req.url;
    if (!env.TWILIO_AUTH_TOKEN || !twilioValid(env.TWILIO_AUTH_TOKEN, url, params, req.headers.get("x-twilio-signature"))) return null;
    const ms = params.get("MessageStatus");
    if (ms && ms !== "received") {
      const code = params.get("ErrorCode");
      return { inbound: [], statuses: [{ providerId: params.get("MessageSid") ?? "", status: mapStatus(ms), error: code ? `Twilio error ${code}` : undefined }] };
    }
    const from = (params.get("From") ?? "").replace(/^whatsapp:/, "");
    const media = Number(params.get("NumMedia") ?? 0) > 0 ? { ref: params.get("MediaUrl0") ?? "", mime: params.get("MediaContentType0") ?? "" } : undefined;
    return { inbound: [{ from, text: params.get("Body") ?? undefined, media }], statuses: [] };
  }

  if (!env.META_APP_SECRET || !metaValid(env.META_APP_SECRET, raw, req.headers.get("x-hub-signature-256"))) return null;
  const inbound: Inbound[] = [];
  const statuses: StatusUpdate[] = [];
  try {
    for (const entry of JSON.parse(raw).entry ?? [])
      for (const change of entry.changes ?? []) {
        const v = change.value ?? {};
        for (const m of v.messages ?? []) {
          const audio = m.audio ?? m.voice;
          inbound.push({ from: `+${m.from}`, text: m.text?.body, media: audio ? { ref: audio.id, mime: audio.mime_type ?? "audio/ogg" } : undefined });
        }
        for (const s of v.statuses ?? [])
          statuses.push({ providerId: s.id, status: mapStatus(s.status), error: s.errors?.[0] ? `Meta ${s.errors[0].code}: ${s.errors[0].title}` : undefined });
      }
  } catch {
    /* signed but malformed: nothing to do */
  }
  return { inbound, statuses };
}
