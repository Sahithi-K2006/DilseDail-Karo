"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <h1 className="font-display text-4xl leading-tight">Something slipped.</h1>
      <p className="mt-4 text-lg text-ink-soft">Nothing was lost and no message was sent. Let&rsquo;s start the demo again.</p>
      <div className="mt-8 flex flex-wrap gap-4">
        <button onClick={reset} className="rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper hover:bg-terracotta-deep">
          Restart demo
        </button>
        <Link href="/" className="rounded-full border-2 border-ink px-7 py-3 font-semibold hover:bg-ink hover:text-paper">
          Back to home
        </Link>
      </div>
    </main>
  );
}
