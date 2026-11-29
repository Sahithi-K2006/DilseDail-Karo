"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Phone, MessageSquareText, Siren, LineChart, ShieldCheck } from "lucide-react";
import { screens, type ScreenSlug } from "@/lib/screens";

const icons: Record<ScreenSlug, typeof Users> = {
  setup: Users,
  call: Phone,
  summary: MessageSquareText,
  emergency: Siren,
  trends: LineChart,
  safety: ShieldCheck,
};

export function Nav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Prototype screens"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-paper md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r md:border-t-0"
    >
      <Link href="/" className="hidden px-6 pb-8 pt-7 font-display text-xl font-semibold md:block">
        Dil Se Dial Karo
      </Link>
      <ul className="grid grid-cols-6 md:block md:space-y-1 md:px-3">
        {screens.map(({ slug, label }) => {
          const Icon = icons[slug];
          const active = path === `/app/${slug}`;
          return (
            <li key={slug}>
              <Link
                href={`/app/${slug}`}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors duration-500 md:flex-row md:gap-3 md:rounded-lg md:px-3 md:text-[15px] ${
                  active ? "text-terracotta md:bg-paper-deep" : "text-ink-soft hover:text-ink"
                }`}
              >
                <Icon aria-hidden className="size-5" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
