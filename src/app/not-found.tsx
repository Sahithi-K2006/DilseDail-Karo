import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <p className="font-telugu text-lg text-terracotta" lang="te">దారి తప్పాము</p>
      <h1 className="mt-3 font-display text-4xl leading-tight">This page isn&rsquo;t here.</h1>
      <Link href="/" className="mt-8 inline-block rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper hover:bg-terracotta-deep">
        Back to home
      </Link>
    </main>
  );
}
