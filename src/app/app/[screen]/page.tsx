import { notFound } from "next/navigation";
import { screens } from "@/lib/screens";

export function generateStaticParams() {
  return screens.filter((s) => s.phase > 3).map(({ slug }) => ({ screen: slug }));
}

export const dynamicParams = false;

export default async function ScreenPage({ params }: { params: Promise<{ screen: string }> }) {
  const { screen } = await params;
  const s = screens.find((x) => x.slug === screen);
  if (!s) notFound();
  return (
    <section className="rise max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Coming in Phase {s.phase}</p>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{s.label}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">{s.blurb}</p>
    </section>
  );
}
