import { randomUUID } from "node:crypto";
import { error, limited } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import { applyStatus, getFamily, latestCall, logInbound, numberState, send, setNumberState } from "@/lib/server/messaging";
import { downloadMedia, parseWebhook, provider, type Inbound } from "@/lib/server/whatsapp";
import { summaryMessage } from "@/lib/message";
import { normalize } from "@/lib/phone";

export type StoredNote = { id: string; from: string; mime: string; b64: string; at: string };
const NOTE_TTL = 7 * 24 * 60 * 60_000;

/** Meta's one-time GET handshake when you register the webhook. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token = process.env.META_VERIFY_TOKEN;
  if (q.get("hub.mode") === "subscribe" && token && q.get("hub.verify_token") === token) return new Response(q.get("hub.challenge") ?? "");
  return error(403, "Verification failed");
}

/** Inbound messages and delivery receipts. Anything without a valid provider signature gets 401. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(`hook:${ip}`, 120, 60_000)) return error(429, "Too many requests");
  const raw = await req.text();
  if (raw.length > 100_000) return error(413, "Request too large");
  const parsed = parseWebhook(req, raw);
  if (!parsed) {
    console.warn("whatsapp webhook: rejected request with missing or invalid signature");
    return error(401, "Invalid signature");
  }
  for (const s of parsed.statuses) await applyStatus(s);
  for (const m of parsed.inbound) await handle(m).catch((e) => console.error("whatsapp webhook: handler failed", e instanceof Error ? e.message : e));
  return provider === "twilio" ? new Response("<Response></Response>", { headers: { "Content-Type": "text/xml" } }) : new Response("ok");
}

async function handle(m: Inbound) {
  const from = normalize(m.from);
  const cmd = (m.text ?? "").trim().toUpperCase();
  const kind = m.media ? "voice-note" : ["STOP", "START", "STATUS"].includes(cmd) ? cmd.toLowerCase() : "text";
  const state = await numberState(from);
  // Only verified family numbers can talk to the system; everything else is logged and ignored.
  if (!state.verifiedAt) return logInbound(from, kind, "rejected", "Not a verified family number");
  await logInbound(from, kind, "received");

  const family = await getFamily();
  const name = family?.callName ?? "your parent";
  if (cmd === "STOP") {
    await setNumberState(from, { stopped: true });
    await send("reply", from, "You won't get messages from Dil Se Dial Karo now. Send START to turn them back on.", { allowStopped: true });
    return;
  }
  if (cmd === "START") {
    await setNumberState(from, { stopped: false });
    await send("reply", from, "Messages from Dil Se Dial Karo are back on.");
    return;
  }
  if (state.stopped) return;

  if (m.media) {
    if (!m.media.mime.startsWith("audio/")) return void (await send("reply", from, `Please send a voice note for ${name}. Photos and files aren't passed on.`));
    try {
      const { bytes, mime } = await downloadMedia(m.media.ref);
      const note: StoredNote = { id: randomUUID(), from, mime, b64: bytes.toString("base64"), at: new Date().toISOString() };
      await kv.set(`note:${note.id}`, note, NOTE_TTL);
      await send("reply", from, `Got it. ${name} will hear this on tomorrow's call.`);
    } catch (e) {
      console.error("whatsapp webhook: voice note download failed", e instanceof Error ? e.message : e);
      await send("reply", from, "Sorry, we couldn't save that voice note. Please send it again.");
    }
    return;
  }
  if (cmd === "STATUS") {
    const c = await latestCall();
    const body = c?.extraction && family ? summaryMessage(c.extraction, family.callName, new Date(c.at)) : `No call summary for ${name} yet.`;
    await send("status", from, body);
    return;
  }
  await send("reply", from, `Send STATUS for ${name}'s latest update, or a voice note and ${name} will hear it on the next call.`);
}
