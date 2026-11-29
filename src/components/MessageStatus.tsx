"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { finalStatuses, type MessageStatus, type PublicMessage } from "@/lib/types";

const look: Record<MessageStatus, [string, string]> = {
  queued: ["Queued", "bg-ink-soft"],
  sent: ["Sent", "bg-marigold"],
  delivered: ["Delivered", "bg-leaf"],
  read: ["Read", "bg-leaf"],
  failed: ["Failed", "bg-terracotta"],
  "not-verified": ["Not sent: number not verified", "bg-terracotta"],
  stopped: ["Not sent: they replied STOP", "bg-ink-soft"],
  blocked: ["Blocked by the outbound guard", "bg-terracotta"],
};

/** Polls delivery status from the provider until every message reaches a final state (max 3 minutes). */
export function useMessages(initial: (PublicMessage | null | undefined)[]) {
  const [msgs, setMsgs] = useState<Record<string, PublicMessage>>({});
  const key = initial.map((m) => m?.id ?? "").join(",");
  const started = useRef(Date.now());

  useEffect(() => {
    const seed: Record<string, PublicMessage> = {};
    for (const m of initial) if (m) seed[m.id] = m;
    setMsgs(seed);
    started.current = Date.now();
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const pending = Object.values(msgs).filter((m) => !finalStatuses.includes(m.status)).map((m) => m.id);
    if (!pending.length || Date.now() - started.current > 180_000) return;
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/messages/status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: pending }) });
        if (!r.ok) return;
        const { messages } = (await r.json()) as { messages: PublicMessage[] };
        setMsgs((s) => ({ ...s, ...Object.fromEntries(messages.map((m) => [m.id, m])) }));
      } catch {
        /* try again next tick */
      }
    }, 4000);
    return () => clearTimeout(t);
  }, [msgs]);

  const retry = useCallback(async (id: string) => {
    setMsgs((s) => ({ ...s, [id]: { ...s[id], status: "queued", error: undefined } }));
    const r = await fetch("/api/messages/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => null);
    const j = await r?.json().catch(() => null);
    started.current = Date.now();
    setMsgs((s) => ({ ...s, [id]: j?.message ?? { ...s[id], status: "failed", error: j?.error ?? "Retry failed" } }));
  }, []);

  return { msgs, retry };
}

export function StatusChip({ m, onRetry }: { m: PublicMessage; onRetry?: (id: string) => void }) {
  const [label, dot] = look[m.status] ?? look.queued;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-2 rounded-full bg-paper-deep px-3 py-1.5 text-xs font-semibold" title={m.error}>
        <span className={`size-2 rounded-full ${dot}`} aria-hidden /> {label}
      </span>
      {m.status === "failed" && onRetry && (
        <button type="button" onClick={() => onRetry(m.id)} className="inline-flex items-center gap-1 text-xs font-semibold underline decoration-marigold decoration-2 underline-offset-4">
          <RotateCw aria-hidden className="size-3.5" /> Retry
        </button>
      )}
      {m.error && (m.status === "failed" || m.status === "blocked") && <span className="w-full text-xs text-ink-soft">{m.error}</span>}
    </span>
  );
}
