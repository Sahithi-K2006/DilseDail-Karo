import "server-only";
import { randomUUID } from "node:crypto";
import * as kv from "./kv";
import { sendWhatsApp, type StatusUpdate } from "./whatsapp";
import { blockedReason } from "@/lib/outbound";
import { mask, normalize } from "@/lib/phone";
import type { CallRecord, Consent, Family, MessageStatus, PublicMessage } from "@/lib/types";

/* ---------- family, calls, numbers ---------- */

export type StoredFamily = Omit<Family, "codeWord"> & { codeHash: string };
export const getFamily = () => kv.get<StoredFamily>("family");
export const getConsent = () => kv.get<Consent>("consent");
export const latestCall = async () => (await kv.list<CallRecord>("call:", 20)).find((c) => c.extraction) ?? null;

type NumberState = { verifiedAt?: string; stopped?: boolean };
export const numberState = async (n: string) => (await kv.get<NumberState>(`num:${normalize(n)}`)) ?? {};
export const setNumberState = async (n: string, patch: NumberState) => kv.set(`num:${normalize(n)}`, { ...(await numberState(n)), ...patch });

/* ---------- messages (also the audit log) ---------- */

export type Message = {
  id: string;
  direction: "out" | "in";
  kind: string; // verification | summary | emergency | missed | reply | status | voice-note | text
  to: string; // E.164; out = recipient, in = sender
  body: string; // outbound text, kept for retry; inbound content is never stored
  status: MessageStatus | "received" | "rejected";
  providerId?: string;
  error?: string;
  at: string;
};

export const toPublic = (m: Message): PublicMessage => ({
  id: m.id,
  kind: m.kind,
  to: mask(m.to),
  status: m.status as MessageStatus,
  ...(m.error ? { error: m.error } : {}),
  at: m.at,
});

async function save(m: Message) {
  await kv.set(`msg:${m.id}`, m);
  if (m.providerId) await kv.set(`pid:${m.providerId}`, m.id);
  console.info(`whatsapp ${m.direction} ${m.kind} ${mask(m.to)} ${m.status}${m.error ? ` (${m.error})` : ""}`); // masked, no body
}

export const getMessage = (id: string) => kv.get<Message>(`msg:${id}`);
export const listMessages = (limit = 100) => kv.list<Message>("msg:", limit);

export async function logInbound(from: string, kind: string, status: "received" | "rejected", note?: string) {
  await save({ id: randomUUID(), direction: "in", kind, to: normalize(from), body: "", status, error: note, at: new Date().toISOString() });
}

type SendOpts = { requireVerified?: boolean; allowStopped?: boolean; retries?: number };

/**
 * The only way the app sends WhatsApp. Order: verified number -> not stopped -> outbound guard -> provider.
 * Every outcome is recorded; nothing is ever reported as sent unless the provider accepted it.
 */
export async function send(kind: string, rawTo: string, body: string, opts: SendOpts = {}): Promise<Message> {
  const { requireVerified = true, allowStopped = false, retries = 0 } = opts;
  const to = normalize(rawTo);
  const m: Message = { id: randomUUID(), direction: "out", kind, to, body, status: "queued", at: new Date().toISOString() };
  const state = await numberState(to);
  const blocked = kind === "verification" ? null : blockedReason(body);

  if (requireVerified && !state.verifiedAt) Object.assign(m, { status: "not-verified", error: "Number not verified yet" });
  else if (state.stopped && !allowStopped) Object.assign(m, { status: "stopped", error: "Recipient sent STOP" });
  else if (blocked) Object.assign(m, { status: "blocked", error: `Outbound guard blocked this message (${blocked})` });
  else await deliver(m, retries);

  await save(m);
  return m;
}

async function deliver(m: Message, retries: number) {
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await sendWhatsApp(m.to, m.body);
      Object.assign(m, { providerId: r.providerId, status: r.status, error: undefined });
      return;
    } catch (e) {
      Object.assign(m, { status: "failed", error: e instanceof Error ? e.message : "send failed" });
      if (attempt >= retries) return;
    }
  }
}

/** Resend a failed message (same body, same checks). */
export async function retry(id: string): Promise<Message | null> {
  const m = await getMessage(id);
  if (!m || m.direction !== "out" || m.status !== "failed") return m;
  const state = await numberState(m.to);
  if (state.stopped) Object.assign(m, { status: "stopped", error: "Recipient sent STOP" });
  else await deliver(m, 0);
  await save(m);
  return m;
}

const rank: Record<string, number> = { queued: 0, sent: 1, delivered: 2, read: 3, failed: 4 };

/** Delivery receipts from the provider. Never moves a status backwards (receipts can arrive out of order). */
export async function applyStatus(u: StatusUpdate) {
  const id = await kv.get<string>(`pid:${u.providerId}`);
  const m = id && (await getMessage(id));
  if (!m || (rank[u.status] ?? 0) < (rank[m.status] ?? 0)) return;
  Object.assign(m, { status: u.status, error: u.error ?? (u.status === "failed" ? m.error : undefined) });
  await save(m);
}
