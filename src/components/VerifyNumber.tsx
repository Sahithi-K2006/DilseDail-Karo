"use client";

import { useEffect, useId, useState } from "react";
import { BadgeCheck, Send } from "lucide-react";
import { StatusChip, useMessages } from "./MessageStatus";
import type { PublicMessage } from "@/lib/types";

const valid = (n: string) => /^\+[0-9 ]{10,16}$/.test(n.trim());
async function post(url: string, body: unknown) {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: r.ok, ...(await r.json()) };
  } catch {
    return { ok: false, error: "Couldn't reach the server." };
  }
}

/** One-time WhatsApp code for a family number. Only verified numbers ever receive messages or can send voice notes. */
export function VerifyNumber({ number, who }: { number: string; who: string }) {
  const id = useId();
  const [state, setState] = useState<"unknown" | "verified" | "stopped" | "unverified">("unknown");
  const [sent, setSent] = useState<PublicMessage | null>(null);
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const tracked = useMessages([sent]);
  const n = number.trim();

  useEffect(() => {
    setSent(null);
    setErr(null);
    setCode("");
    if (!valid(n)) return setState("unknown");
    const t = setTimeout(async () => {
      const r = await post("/api/verify/status", { numbers: [n] });
      const s = r[n];
      setState(s ? (s.stopped ? "stopped" : s.verified ? "verified" : "unverified") : "unknown");
    }, 500);
    return () => clearTimeout(t);
  }, [n]);

  if (!valid(n)) return null;
  if (state === "verified")
    return (
      <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-leaf">
        <BadgeCheck aria-hidden className="size-4" /> WhatsApp verified
      </p>
    );

  async function start() {
    setBusy(true);
    setErr(null);
    const r = await post("/api/verify/start", { number: n });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "Couldn't send the code.");
    setSent(r.message);
    if (r.message.status === "failed") setErr(r.message.error ?? "The code couldn't be sent.");
  }
  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await post("/api/verify/check", { number: n, code });
    setBusy(false);
    if (!r.ok) return setErr(r.error ?? "That didn't work.");
    setState("verified");
  }

  const live = sent && (tracked.msgs[sent.id] ?? sent);
  return (
    <div className="space-y-2 text-sm">
      {state === "stopped" && <p className="text-ink-soft">{who} replied STOP. Verify again only if they want messages back.</p>}
      {!live || live.status === "failed" ? (
        <button type="button" onClick={start} disabled={busy}
          className="inline-flex items-center gap-2 rounded-full border-2 border-ink px-4 py-1.5 font-semibold hover:bg-ink hover:text-paper disabled:opacity-50">
          <Send aria-hidden className="size-3.5" /> {state === "stopped" ? "Send a new code" : `Verify ${who === "You" ? "my" : "this"} WhatsApp`}
        </button>
      ) : (
        <form onSubmit={check} className="flex flex-wrap items-center gap-2">
          <label htmlFor={id} className="sr-only">6-digit code sent to {n}</label>
          <input id={id} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit code" value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className="w-32 rounded-lg border border-ink/25 bg-white/70 px-3 py-1.5 tracking-[0.3em] focus:border-terracotta focus:outline-none" />
          <button type="submit" disabled={busy || code.length !== 6} className="rounded-full bg-terracotta px-4 py-1.5 font-semibold text-paper disabled:opacity-50">
            Confirm
          </button>
          <StatusChip m={live} />
          <button type="button" onClick={start} disabled={busy} className="text-xs font-semibold text-ink-soft underline underline-offset-4">Resend</button>
        </form>
      )}
      {err && <p role="alert" className="text-terracotta-deep">{err}</p>}
      {!live && !err && <p className="text-xs text-ink-soft">We send a code on WhatsApp. Codes expire in 10 minutes. Sandbox users must join the sandbox first.</p>}
    </div>
  );
}
