"use client";

import { useEffect, useState } from "react";

/** Honest label for what's connected: shown when there's no database. */
export function StorageBadge() {
  const [memory, setMemory] = useState(false);
  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((s) => setMemory(s.storage === "memory"))
      .catch(() => {});
  }, []);
  if (!memory) return null;
  return (
    <p
      title="No database connected. Data lives in this browser and in server memory, and resets when the server restarts."
      className="fixed right-3 top-3 z-30 rounded-full bg-paper-deep px-3 py-1 text-xs font-semibold text-ink-soft ring-1 ring-ink/15"
    >
      Demo storage
    </p>
  );
}
