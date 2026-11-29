import type { Metadata } from "next";
import Link from "next/link";
import { HeroStage } from "@/components/HeroStage";
import { Reveal, Tilt } from "@/components/Motion";
import { SafetyScene3D } from "@/components/three/Scenes";
import { ArrowRight, Phone, MessageSquareText, HeartHandshake, ShieldCheck, Mic, Lock, KeyRound, Ban } from "lucide-react";

const steps = [
  {
    icon: Phone,
    title: "Amma gets a call",
    body: "Every evening a gentle helper calls her normal phone and talks in Telugu, Hindi or English. No app, no buttons, no typing.",
  },
  {
    icon: MessageSquareText,
    title: "You get a short note",
    body: "Tablets taken, pain, meals, mood, what she needs. Under 60 words, in English, on WhatsApp.",
  },
  {
    icon: HeartHandshake,
    title: "Then you call her",
    body: "With two things to ask about. Reply with a voice note and she hears it on tomorrow's call.",
  },
];

const safety = [
  { icon: Mic, title: "She says yes first", body: "Spoken consent on the first call, recorded with the time and her words." },
  { icon: Lock, title: "Summaries, not recordings", body: "Her voice is processed and dropped. You only ever see a short summary." },
  { icon: KeyRound, title: "A family code word", body: "Every call opens with your family's word, from one verified number." },
  { icon: Ban, title: "Never asks for money", body: "Any message mentioning money, OTPs, PINs, UPI or links is blocked before it leaves." },
];

export const metadata: Metadata = { title: "Dil Se Dial Karo" };

export default function Landing() {
  return (
    <main id="main" className="overflow-x-hidden">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <span className="font-display text-xl font-semibold tracking-tight">Dil Se Dial Karo</span>
        <Link href="/app" className="text-sm font-semibold underline decoration-marigold decoration-2 underline-offset-4 hover:text-terracotta">
          Open the prototype
        </Link>
      </header>

      {/* Hero */}
      <HeroStage>
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-10 sm:px-8 md:grid-cols-12 md:pt-20">
        <div className="rise md:col-span-7">
          <p className="text-lg text-terracotta">
            <span className="font-telugu" lang="te">అమ్మా, బాగున్నావా?</span>
            <span className="mx-2 text-ink/30" aria-hidden>·</span>
            <span className="font-devanagari" lang="hi">माँ, कैसी हो?</span>
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Amma says <em className="scribble not-italic">&ldquo;sab theek hai&rdquo;</em>. Is it?
          </h1>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink-soft">
            A voice-first evening check-in for parents who live alone. It talks with them in their own language and sends
            you a short care note, so the call you make tonight is about the right things.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/app/call?demo=1"
              className="inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper transition-colors duration-500 hover:bg-terracotta-deep"
            >
              Run the demo <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link href="/app" className="rounded-full border-2 border-ink px-7 py-3 font-semibold transition-colors duration-500 hover:bg-ink hover:text-paper">
              Open the prototype
            </Link>
          </div>
        </div>

        {/* Sample note, offset to the right */}
        <figure className="rise md:col-span-5 md:mt-72 md:translate-x-6 [animation-delay:200ms]">
          <Tilt className="rotate-[1.5deg] rounded-2xl bg-white/85 p-6 shadow-[0_18px_40px_-20px_rgba(30,27,24,0.45)] ring-1 ring-ink/10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-soft">Message to Ravi · 7:58 PM</p>
            <p className="mt-4 font-display text-lg font-semibold">Amma&rsquo;s update (29 Nov)</p>
            <ul className="mt-3 space-y-1.5 text-[15px] leading-snug">
              <li><span className="font-semibold text-leaf">Taken:</span> BP tablet</li>
              <li><span className="font-semibold text-terracotta">Missed:</span> Sugar tablet</li>
              <li><span className="font-semibold">Worth checking:</span> knee pain, day 3</li>
              <li><span className="font-semibold">Needs:</span> BP strips</li>
              <li><span className="font-semibold">Mood:</span> sounded low, misses you</li>
            </ul>
            <p className="mt-4 border-t border-ink/10 pt-3 text-sm text-ink-soft">Call her tonight? Ask about her knee and the strips.</p>
          </Tilt>
          <figcaption className="mt-4 text-sm text-ink-soft">A real summary format. Lakshmi Amma, 68, Vijayawada. Tap the phone to ring it.</figcaption>
        </figure>
      </div>
      </HeroStage>

      {/* Problem */}
      <section className="bg-indigo-night text-paper">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 md:grid-cols-12">
          <Reveal className="md:col-span-5"><h2 className="font-display text-4xl leading-tight">The things she doesn&rsquo;t mention on the phone.</h2></Reveal>
          <Reveal delay={150} className="space-y-5 text-lg leading-relaxed text-paper/85 md:col-span-6 md:col-start-7">
            <p>
              Lakhs of parents live alone in smaller towns while their children work in metros or abroad. The weekly call is
              short and cheerful. Nobody wants to worry anyone.
            </p>
            <p>
              So the missed tablet, the knee that has hurt for three days, the strips that ran out and the quiet evenings stay
              unsaid, until they turn into a crisis.
            </p>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <h2 className="max-w-md font-display text-4xl leading-tight">How it works</h2>
        <ol className="mt-14 grid gap-12 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className={i === 1 ? "md:mt-12" : i === 2 ? "md:mt-24" : ""}>
              <Reveal delay={i * 150}>
                <Tilt className="rounded-2xl p-6 transition-colors duration-500 hover:bg-white/60 hover:shadow-[0_20px_40px_-24px_rgba(30,27,24,0.45)]">
                  <span className="font-display text-6xl text-marigold" aria-hidden>{i + 1}</span>
                  <s.icon aria-hidden className="mt-4 size-6 text-terracotta" />
                  <h3 className="mt-3 text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
                </Tilt>
              </Reveal>
            </li>
          ))}
        </ol>
        <p className="mt-16 max-w-2xl font-display text-2xl italic leading-snug text-ink">
          &ldquo;It doesn&rsquo;t replace your call. It makes sure your call matters.&rdquo;
        </p>
      </section>

      {/* Safety */}
      <section className="bg-paper-deep">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <ShieldCheck aria-hidden className="size-8 text-leaf" />
            <h2 className="mt-4 font-display text-4xl leading-tight">Safe by design</h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Voice-cloning scams target exactly these parents. The helper always says it is a helper, never the child, and
              never diagnoses or prescribes.
            </p>
            <SafetyScene3D />
          </div>
          <ul className="grid gap-8 sm:grid-cols-2 md:col-span-7 md:col-start-6">
            {safety.map((s, i) => (
              <li key={s.title}>
                <Reveal delay={i * 100}>
                  <Tilt className="h-full border-t-2 border-ink bg-paper-deep pt-4 pr-2 transition-colors duration-500 hover:bg-paper">
                    <s.icon aria-hidden className="size-5 text-terracotta" />
                    <h3 className="mt-3 font-bold">{s.title}</h3>
                    <p className="mt-1 leading-relaxed text-ink-soft">{s.body}</p>
                  </Tilt>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Honest about the prototype */}
      <section className="mx-auto max-w-6xl px-5 pt-24 sm:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <h2 className="font-display text-4xl leading-tight md:col-span-4">What&rsquo;s real in this prototype</h2>
          <div className="grid gap-8 sm:grid-cols-2 md:col-span-7 md:col-start-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-leaf">Real</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed text-ink-soft">
                <li>The voice conversation in your browser, in Telugu or Hindi, pure or mixed with English, with one natural voice per speaker</li>
                <li>AI summary, with an on-device fallback</li>
                <li>The summary arriving on your WhatsApp</li>
                <li>Emergency alerts to the whole family on WhatsApp</li>
                <li>Your WhatsApp voice note played on the next call</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-terracotta">Simulated</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed text-ink-soft">
                <li>
                  The phone call itself runs in a browser &ldquo;call simulator&rdquo;. In production it is a normal phone call through a telephony API
                  (Exotel or Twilio Voice).
                </li>
                <li>The seven days of history on the Trends screen are sample data until real calls replace them.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <div className="md:ml-[16%]">
          <Reveal><h2 className="font-display text-4xl leading-tight sm:text-5xl">Hear Lakshmi Amma&rsquo;s evening call.</h2></Reveal>
          <p className="mt-4 max-w-xl text-lg text-ink-soft">
            The demo runs without a microphone or any setup: a normal call, then an emergency.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/app/call?demo=1" className="inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3.5 font-semibold text-paper transition-colors duration-500 hover:bg-terracotta-deep">
              Run the demo <ArrowRight aria-hidden className="size-4" />
            </Link>
            <Link href="/app/call?demo=1&lang=hi" className="rounded-full border-2 border-ink px-7 py-3 font-semibold transition-colors duration-500 hover:bg-ink hover:text-paper">
              <span lang="hi" className="font-devanagari">हिंदी</span> demo: Kamla Devi
            </Link>
            <Link href="/app" className="rounded-full px-4 py-3 font-semibold underline decoration-marigold decoration-2 underline-offset-4 hover:text-terracotta">
              Open the prototype
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-sm text-ink-soft sm:flex-row sm:justify-between sm:px-8">
          <p><span className="font-semibold text-ink">Team Dil Se Dial Karo</span> · Scaler × Wispr Flow, India Runs on Voice</p>
          <p>Built hands-free with Wispr Flow</p>
        </div>
      </footer>
    </main>
  );
}
