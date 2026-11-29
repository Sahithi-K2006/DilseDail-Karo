"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Phone, PhoneMissed, PhoneOff, Play, Send, Siren, Volume2, VolumeX, TriangleAlert } from "lucide-react";
import { useStore } from "@/lib/store";
import { demoFamily, scenarios, type Scenario, type ScenarioId } from "@/lib/demoData";
import { clipNames, confirmLine, line, speechLang, type Line, type LineKey, type Vars } from "@/lib/i18n";
import { detectEmergency, emergencyKind, isStop, yesNo } from "@/lib/keywords";
import { extractLocal } from "@/lib/extract-local";
import { getRecognition, listenOnce, playUrl, stopSound, tts } from "@/lib/voice";
import type { Alert, CallRecord, Consent, EmergencyEvent, Extraction, Fallback, PublicMessage, Family, Lang, Outcome, QKey, Turn, YesNo } from "@/lib/types";
import { SummaryCard } from "@/components/SummaryCard";
import { StatusChip, useMessages } from "@/components/MessageStatus";
import type { StoredCall } from "@/lib/store";

class Cancelled extends Error {}
class EndCall extends Error {
  outcome: Outcome;
  constructor(outcome: Outcome) {
    super(outcome);
    this.outcome = outcome;
  }
}

type Activity = "speaking" | "listening" | "waiting" | "parent" | null;
type Recog = Parameters<Parameters<typeof listenOnce>[2]>[0];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const scriptFont: Record<Lang, string> = { te: "font-telugu", hi: "font-devanagari", en: "font-display" };
const outcomeText: Record<Outcome, string> = {
  completed: "Call completed",
  "ended-early": "Call ended early",
  emergency: "Emergency: call stopped, family to be alerted",
  "no-consent": "No consent given",
};
/** AI summary from /api/extract; the on-device extractor if the network or server fails. */
async function summarise(turns: Turn[], f: Family): Promise<{ extraction: Extraction; source: "llm" | "local"; fallback?: Fallback }> {
  const medicines = f.medicines.map((m) => m.name);
  try {
    const r = await fetch("/api/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ turns, medicines, callName: f.callName }),
      signal: AbortSignal.timeout(12000),
    });
    if (r.ok) return await r.json();
  } catch {
    /* offline or timed out */
  }
  return { extraction: extractLocal(turns, medicines, f.callName), source: "local", fallback: "error" };
}

async function post<T>(url: string, body?: unknown): Promise<T | null> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return await r.json();
  } catch {
    return null;
  }
}

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export function CallSimulator({ clips }: { clips: Record<string, string> }) {
  const store = useStore();
  const storeRef = useRef(store);
  storeRef.current = store;

  const [phase, setPhase] = useState<"idle" | "running" | "summarising" | "ended">("idle");
  const [fam, setFam] = useState<Family>(store.family);
  const [isDemo, setIsDemo] = useState(false);
  const [caption, setCaption] = useState<Line | null>(null);
  const [said, setSaid] = useState<{ native?: string; text: string } | null>(null);
  const [activity, setActivity] = useState<Activity>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [result, setResult] = useState<StoredCall | null>(null);
  const [emergency, setEmergency] = useState<EmergencyEvent | null>(null);
  const [voice, setVoice] = useState<"unknown" | "ok" | "unsupported" | "denied">("unknown");
  const [soundOn, setSoundOn] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [typed, setTyped] = useState("");
  const [missed, setMissed] = useState<{ step: string; message?: PublicMessage; error?: string } | null>(null);
  const tracked = useMessages([result?.message, ...(emergency?.alerts ?? []).map((a) => a.message), missed?.message]);

  const runId = useRef(0);
  const phoneRef = useRef<HTMLElement>(null);
  const startedAt = useRef(0);
  const answerRef = useRef<((t: string) => void) | null>(null);
  const recRef = useRef<Recog | null>(null);
  const voiceRef = useRef(voice);
  const soundRef = useRef(soundOn);
  const langRef = useRef<Lang>("te");
  voiceRef.current = voice;
  soundRef.current = soundOn;

  useEffect(() => {
    setVoice(getRecognition() ? "ok" : "unsupported");
    if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices(); // starts loading voices
    const run = runId;
    const rec = recRef;
    return () => {
      run.current++; // cancels any call in progress
      stopSound();
      rec.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (phase === "idle" && store.loaded) setFam(store.family);
  }, [phase, store.loaded, store.family]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [phase]);

  /** Starts speech recognition for the pending answer. */
  const listen = useCallback(() => {
    const finish = answerRef.current;
    if (!finish || voiceRef.current !== "ok") return;
    setActivity("listening");
    listenOnce(speechLang[langRef.current], (t) => setSaid({ text: t }), (r) => (recRef.current = r))
      .then((t) => {
        recRef.current = null;
        finish(t); // "" on silence: the flow asks again once
      })
      .catch((e: Error) => {
        recRef.current = null;
        const v = e.message === "denied" ? "denied" : "unsupported";
        setVoice(v);
        voiceRef.current = v;
        setActivity("waiting"); // keep waiting for a typed answer
      });
  }, []);

  const start = useCallback(
    async (scenarioId?: ScenarioId) => {
      const id = ++runId.current;
      stopSound();
      recRef.current?.abort();
      const s = storeRef.current;
      const demo: Scenario | null = scenarioId ? scenarios[scenarioId] : null;
      const f = demo ? demoFamily : s.family;
      const lang = f.language;
      langRef.current = lang;
      const v: Vars = {
        parent: f.callName,
        child: f.childName,
        code: f.codeWord,
        contacts: [f.childName, ...f.contacts.map((c) => c.name)].join(", "),
        med: "",
      };
      const firstCall = demo ? demo.firstCall : !s.consent;
      let consented = !firstCall;
      let newConsent: Consent | null = null;
      const log: Turn[] = [];
      startedAt.current = Date.now();

      setFam(f);
      setMissed(null);
      // On phones the controls sit above the phone: bring the call into view.
      if (window.innerWidth < 1024) phoneRef.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      setIsDemo(!!demo);
      setPhase("running");
      setTurns([]);
      setResult(null);
      setEmergency(null);
      setCaption(null);
      setSaid(null);
      setElapsed(0);

      const check = () => {
        if (runId.current !== id) throw new Cancelled();
      };
      const push = (t: Turn) => {
        log.push(t);
        setTurns([...log]);
      };

      const sayLine = async (l: Line, clip?: string) => {
        check();
        setCaption(l);
        setSaid(null);
        push({ role: "helper", key: null, text: l.en });
        setActivity("speaking");
        const url = lang === "te" && clip && clips[clip] ? `/audio/${clips[clip]}` : null;
        const ok = soundRef.current && ((url && (await playUrl(url))) || (await tts(l.native, speechLang[lang])));
        if (!ok) await sleep(Math.min(7000, 1400 + l.native.length * 40)); // caption-only reading time
        check();
        setActivity(null);
      };
      const say = (k: LineKey, med = "") => sayLine(line(k, lang, { ...v, med }), clipNames[k]);

      const playNote = async (url: string) => {
        check();
        setActivity("speaking");
        const played = soundRef.current && (await playUrl(url));
        check();
        setActivity(null);
        return played;
      };

      const waitAnswer = (maxMs?: number) =>
        new Promise<string>((resolve) => {
          let done = false;
          const finish = (t: string) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            answerRef.current = null;
            recRef.current?.abort();
            setActivity(null);
            resolve(t);
          };
          answerRef.current = finish;
          const timer = setTimeout(() => finish(""), maxMs ?? (voiceRef.current === "ok" ? 15000 : 180000));
          if (voiceRef.current === "ok") listen();
          else setActivity("waiting");
        });

      const typeOut = async (native: string) => {
        setActivity("parent");
        await sleep(700);
        for (let i = 2; i <= native.length + 1; i += 2) {
          check();
          setSaid({ native: native.slice(0, i), text: "" });
          await sleep(55);
        }
        await sleep(500);
      };

      const hear = async (key: QKey, med?: string, maxMs?: number) => {
        check();
        let native: string | undefined;
        let text = "";
        if (demo) {
          const a = key === "med" ? demo.answers.med?.[med ?? ""] : demo.answers[key as Exclude<QKey, "med">];
          if (a) {
            [native, text] = a;
            await typeOut(native);
          }
        } else text = await waitAnswer(maxMs);
        check();
        push({ role: "parent", key, med, text, native });
        setSaid({ native, text: text || "(no answer)" });
        setActivity(null);
        return text;
      };

      const endCall = async (outcome: Outcome) => {
        if (runId.current !== id) return;
        setPhase("summarising");
        setActivity(null);
        const durationSec = Math.round((Date.now() - startedAt.current) / 1000);
        // No consent: no summary. Emergencies are always summarised so the family knows what happened.
        const x = consented || outcome === "emergency" ? await summarise(log, f) : null;
        if (runId.current !== id) return;
        const rec: CallRecord = {
          id: crypto.randomUUID(),
          at: new Date(startedAt.current).toISOString(),
          durationSec,
          outcome,
          demo: !!demo,
          source: x?.source ?? "local",
          ...(x?.fallback ? { fallback: x.fallback } : {}),
          extraction: x?.extraction ?? null,
        };
        storeRef.current.update((st) => ({ calls: [rec, ...st.calls].slice(0, 30) }));
        setResult(rec);
        setPhase("ended");
        // Server keeps the summary (never the transcript) and sends it to the child's WhatsApp.
        const r = await post<{ message?: PublicMessage | null; skipped?: string; error?: string }>("/api/calls", {
          call: rec,
          ...(newConsent ? { consent: newConsent } : {}),
        });
        const patch = r ? { message: r.message ?? null, skipped: r.skipped ?? r.error } : { message: null, skipped: "Couldn't reach the server, so nothing was sent." };
        storeRef.current.update((st) => ({ calls: st.calls.map((c) => (c.id === rec.id ? { ...c, ...patch } : c)) }));
        setResult((cur) => (cur?.id === rec.id ? { ...cur, ...patch } : cur));
      };

      // Emergency words stop the normal flow immediately.
      const raise = async (words: string): Promise<never> => {
        const ev: EmergencyEvent = { at: new Date().toISOString(), words };
        setEmergency(ev);
        storeRef.current.update((st) => ({ emergencies: [ev, ...st.emergencies].slice(0, 20) }));
        // Alerts go out while the helper is still speaking.
        post<{ alerts?: Alert[]; error?: string }>("/api/emergency", { at: ev.at, kind: emergencyKind(words) }).then((r) => {
          const done: EmergencyEvent = r?.alerts ? { ...ev, alerts: r.alerts } : { ...ev, error: r?.error ?? "Couldn't reach the server, so no alerts were sent." };
          setEmergency((cur) => (cur?.at === ev.at ? done : cur));
          storeRef.current.update((st) => ({ emergencies: st.emergencies.map((e) => (e.at === ev.at ? done : e)) }));
        });
        await say("emergency");
        throw new EndCall("emergency");
      };
      const guard = async (a: string) => {
        const e = detectEmergency(a);
        if (e === "strong") await raise(a);
        if (e === "weak") {
          await say("emConfirm");
          const c = await hear("emConfirm", undefined, 10000); // no answer in 10s: alert anyway
          if (!c.trim() || yesNo(c) === "yes" || detectEmergency(c)) await raise(`${a} / ${c || "no answer in 10 seconds"}`);
        }
        if (isStop(a)) {
          await say("later");
          throw new EndCall("ended-early");
        }
      };
      const ask = async (k: LineKey, q: QKey, med?: string) => {
        await say(k, med);
        let a = await hear(q, med);
        if (!a.trim() && !demo) {
          await say("repeat");
          a = await hear(q, med);
        }
        await guard(a);
        return a;
      };

      try {
        await say("greeting");
        if (!demo && s.queuedNote) {
          await say("queuedNote");
          await playNote(s.queuedNote);
          storeRef.current.update({ queuedNote: null }); // deleted once played
        }
        if (!demo) {
          // Voice notes the family sent on WhatsApp.
          const r = await fetch("/api/notes").then((x) => x.json()).catch(() => null);
          for (const n of (r?.notes ?? []).slice(0, 1) as { id: string }[]) {
            await say("queuedNote");
            if (await playNote(`/api/notes/${n.id}`)) fetch(`/api/notes/${n.id}`, { method: "DELETE" }).catch(() => {}); // deleted once played
          }
        }
        if (firstCall) {
          if (s.introNote) {
            await say("introNote");
            await playNote(s.introNote);
          }
          const a = await ask("consent", "consent");
          if (yesNo(a) !== "yes") {
            await say("noConsent");
            await say("goodbye");
            throw new EndCall("no-consent");
          }
          consented = true;
          if (!demo) {
            newConsent = { at: new Date().toISOString(), words: a.slice(0, 200) };
            storeRef.current.update({ consent: newConsent });
          }
        }
        const meds: { name: string; taken: YesNo }[] = [];
        for (const m of f.medicines) meds.push({ name: m.name, taken: yesNo(await ask("med", "med", m.name)) });
        await ask("health", "health");
        await ask("meals", "meals");
        await ask("mood", "mood");
        await ask("needs", "needs");
        const sure = meds.filter((m) => m.taken !== "unclear");
        if (sure.length) {
          await sayLine(confirmLine(lang, sure));
          await guard(await hear("confirm"));
        }
        await say("goodbye");
        endCall("completed");
      } catch (e) {
        if (e instanceof Cancelled) return;
        if (e instanceof EndCall) return endCall(e.outcome);
        console.error(e);
        endCall("ended-early");
      }
    },
    [clips, listen],
  );

  // "Run the demo" from the landing page arrives as ?demo=1 (or ?demo=fall).
  // Cleared after starting, so the same link starts a fresh demo when clicked again.
  const demoParam = useSearchParams().get("demo");
  const router = useRouter();
  useEffect(() => {
    if (!store.loaded || !demoParam) return;
    start(demoParam === "fall" ? "fall" : "normal");
    router.replace("/app/call", { scroll: false });
  }, [store.loaded, demoParam, start, router]);

  const hangUp = () => {
    runId.current++;
    stopSound();
    answerRef.current?.("");
    recRef.current?.abort();
    setPhase("idle");
    setActivity(null);
    setCaption(null);
    setSaid(null);
  };

  /** No answer: retry once after a short wait, then tell the child on WhatsApp. */
  const simulateMissed = async () => {
    hangUp();
    setResult(null);
    setEmergency(null);
    for (const step of ["Calling… no answer.", "Trying again in a moment…", "Calling again… no answer."]) {
      setMissed({ step });
      await sleep(2500);
    }
    setMissed({ step: `Letting ${fam.childName} know on WhatsApp…` });
    const r = await post<{ message?: PublicMessage; error?: string }>("/api/missed");
    const step = `${fam.callName} didn't pick up, even after a retry.`;
    setMissed(r?.message ? { step, message: r.message } : { step, error: r?.error ?? "Couldn't reach the server, so nothing was sent." });
  };

  const submitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typed.trim() || !answerRef.current) return;
    answerRef.current(typed.trim());
    setTyped("");
  };

  const lang = fam.language;
  const waiting = activity === "listening" || activity === "waiting";
  const mm = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const btn = "inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold transition-colors duration-500 disabled:opacity-50";

  return (
    <div className="rise mx-auto grid max-w-6xl gap-10 lg:grid-cols-[370px_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-8">
      {/* Title and demo controls (first on phones, top-right on desktop) */}
      <section className="min-w-0 space-y-6 lg:col-start-2 lg:row-start-1">
        <header>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-terracotta">Call simulator</p>
          <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">The evening call</h1>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink-soft">
            Call {store.family.callName} yourself and answer in their place, or play a scripted demo. The demos need no microphone and no keys.
          </p>
        </header>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => start("normal")} className={`${btn} bg-terracotta text-paper hover:bg-terracotta-deep`}>
            <Play aria-hidden className="size-4" /> Demo: a normal evening
          </button>
          <button type="button" onClick={() => start("fall")} className={`${btn} border-2 border-ink px-5 py-2.5 hover:bg-ink hover:text-paper`}>
            <Siren aria-hidden className="size-4" /> Demo: a fall
          </button>
          <button type="button" onClick={simulateMissed} className={`${btn} border-2 border-ink/30 px-5 py-2.5 hover:border-ink`}>
            <PhoneMissed aria-hidden className="size-4" /> Simulate no answer
          </button>
          <button type="button" onClick={() => setSoundOn((x) => !x)} aria-pressed={soundOn} className={`${btn} px-4 text-ink-soft hover:text-ink`}>
            {soundOn ? <Volume2 aria-hidden className="size-4" /> : <VolumeX aria-hidden className="size-4" />} Sound {soundOn ? "on" : "off"}
          </button>
        </div>
      </section>

      {/* Amma's phone */}
      <section ref={phoneRef} aria-label={`${fam.callName}'s phone`} className="mx-auto w-full max-w-[370px] scroll-mt-4 lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
        <div className="rounded-[2.75rem] bg-ink p-2.5 shadow-[0_30px_60px_-30px_rgba(30,27,24,0.7)]">
          <div className="flex min-h-[620px] flex-col rounded-[2.25rem] bg-indigo-night px-6 pb-7 pt-8 text-paper">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-paper/60">
                {phase === "running" ? (isDemo ? "Demo call" : "On call") : phase === "ended" ? "Call ended" : `${fam.callName}'s phone`}
              </p>
              <p className="mt-2 font-display text-2xl">{fam.childName}&rsquo;s helper</p>
              <p className="mt-1 tabular-nums text-paper/70" aria-label={`Call time ${mm}`}>{phase === "idle" ? fam.parentPhone : mm}</p>
            </div>

            <div aria-live="polite" className="mt-8 flex-1 space-y-5">
              {phase === "idle" && (
                <p className="text-center leading-relaxed text-paper/70">
                  Press the green button to call {fam.callName}. Speak the answers, or type them.
                </p>
              )}
              {caption && (
                <div>
                  <p lang={lang} className={`text-[1.6rem] leading-snug ${scriptFont[lang]}`}>{caption.native}</p>
                  {caption.roman && <p className="mt-2 leading-snug text-paper/80">{caption.roman}</p>}
                  {caption.roman && <p className="mt-1 text-sm leading-snug text-paper/60">{caption.en}</p>}
                </div>
              )}
              {said && (said.native || said.text) && (
                <div className="ml-auto max-w-[88%] rounded-2xl rounded-br-sm bg-marigold px-4 py-3 text-ink">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink/65">{fam.callName}</p>
                  {said.native && <p lang={lang} className={`text-lg leading-snug ${scriptFont[lang]}`}>{said.native}</p>}
                  {said.text && <p className="text-sm leading-snug">{said.text}</p>}
                </div>
              )}
            </div>

            <div className="wave my-6 flex h-10 items-center justify-center gap-1.5" aria-hidden>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className={`h-full w-1.5 rounded-full ${activity === "parent" || activity === "listening" ? "bg-marigold" : "bg-paper/70"} ${activity && activity !== "waiting" ? "" : "paused"}`}
                  style={{ animationDelay: `${(i % 5) * 120}ms` }} />
              ))}
            </div>

            {phase === "running" && waiting && (
              <form onSubmit={submitTyped} className="mb-5 flex gap-2">
                <label htmlFor="typed" className="sr-only">Type {fam.callName}&rsquo;s answer</label>
                <input id="typed" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={`Type ${fam.callName}'s answer`} autoComplete="off"
                  className="min-w-0 flex-1 rounded-full bg-paper/10 px-4 py-2.5 text-paper placeholder:text-paper/50 focus:bg-paper/15 focus:outline-none" />
                <button type="submit" aria-label="Send answer" className="rounded-full bg-paper/15 p-3 hover:bg-paper/25"><Send aria-hidden className="size-4" /></button>
              </form>
            )}

            <div className="flex items-center justify-center gap-8">
              {phase === "running" ? (
                <>
                  <button type="button" onClick={() => (activity === "listening" ? recRef.current?.stop() : listen())}
                    disabled={voice !== "ok" || !waiting} aria-pressed={activity === "listening"}
                    aria-label={activity === "listening" ? "Stop listening" : "Speak answer"}
                    className={`grid size-20 place-items-center rounded-full transition-colors duration-500 disabled:opacity-40 ${activity === "listening" ? "bg-marigold text-ink" : "bg-paper/15 text-paper hover:bg-paper/25"}`}>
                    {voice === "ok" ? <Mic aria-hidden className="size-8" /> : <MicOff aria-hidden className="size-8" />}
                  </button>
                  <button type="button" onClick={hangUp} aria-label="End call" className="grid size-16 place-items-center rounded-full bg-terracotta text-paper hover:bg-terracotta-deep">
                    <PhoneOff aria-hidden className="size-7" />
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => start()} aria-label={`Call ${fam.callName}`} className="grid size-20 place-items-center rounded-full bg-leaf text-paper hover:brightness-110">
                  <Phone aria-hidden className="size-8" />
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-xs leading-relaxed text-ink-soft">
          Prototype: in production this is a normal phone call via a telephony API (Exotel/Twilio Voice).
        </p>
      </section>

      {/* Transcript, statuses, result */}
      <section className="min-w-0 space-y-8 lg:col-start-2 lg:row-start-2">
        {voice === "unsupported" && (
          <p role="status" className="flex gap-3 rounded-xl bg-paper-deep p-4 text-sm leading-relaxed">
            <TriangleAlert aria-hidden className="size-5 shrink-0 text-terracotta" />
            Voice works best in Chrome or Edge. Here you can type {fam.callName}&rsquo;s answers, or run a demo.
          </p>
        )}
        {voice === "denied" && (
          <p role="status" className="flex gap-3 rounded-xl bg-paper-deep p-4 text-sm leading-relaxed">
            <TriangleAlert aria-hidden className="size-5 shrink-0 text-terracotta" />
            The microphone is blocked, and that&rsquo;s fine. Type the answers in the phone, run a demo, or allow the mic from the address bar and reload.
          </p>
        )}

        {emergency && (
          <div role="alert" className="rounded-2xl bg-terracotta p-6 text-paper">
            <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em]"><Siren aria-hidden className="size-5" /> Emergency detected · {time(emergency.at)}</p>
            <p className="mt-3 font-display text-2xl leading-snug">{fam.callName} said: &ldquo;{emergency.words}&rdquo;</p>
            <p className="mt-3 leading-relaxed text-paper/90">The normal call stopped. Alerting the family on WhatsApp now.</p>
            {emergency.alerts ? (
              <ul className="mt-4 space-y-3 rounded-xl bg-paper p-4 text-ink">
                {emergency.alerts.map((a) => (
                  <li key={a.message.id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">{a.name} <span className="font-normal text-ink-soft">· {a.relation} · {a.message.to}</span></span>
                    <StatusChip m={tracked.msgs[a.message.id] ?? a.message} onRetry={tracked.retry} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-sm text-ink">{emergency.error ?? "Sending alerts…"}</p>
            )}
            <Link href="/app/emergency" className="mt-4 inline-block font-semibold underline underline-offset-4">Open the alert timeline</Link>
          </div>
        )}

        {missed && (
          <div role="status" className="rounded-2xl bg-paper-deep p-5">
            <p className="font-semibold">{missed.step}</p>
            {missed.message && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                <span>WhatsApp to {fam.childName}:</span>
                <StatusChip m={tracked.msgs[missed.message.id] ?? missed.message} onRetry={tracked.retry} />
              </div>
            )}
            {missed.error && <p className="mt-2 text-sm text-terracotta-deep">{missed.error}</p>}
          </div>
        )}

        {phase === "summarising" && (
          <p role="status" className="text-sm font-semibold text-ink-soft">Writing {fam.childName}&rsquo;s summary…</p>
        )}

        {result && (
          <div className="space-y-4">
            <p className="text-sm font-semibold">
              {outcomeText[result.outcome]} · {Math.floor(result.durationSec / 60)}m {result.durationSec % 60}s{result.demo ? " · demo" : ""}
            </p>
            {result.extraction ? (
              <>
                <SummaryCard x={result.extraction} callName={fam.callName} />
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-semibold">WhatsApp to {fam.childName}:</span>
                  {result.message ? (
                    <StatusChip m={tracked.msgs[result.message.id] ?? result.message} onRetry={tracked.retry} />
                  ) : (
                    <span className="text-ink-soft">{result.skipped ?? "Sending…"}</span>
                  )}
                </div>
                <p className="text-sm text-ink-soft">
                  {result.source === "llm" ? "Summarised by AI." : "Summarised by the on-device extractor."}{" "}
                  <Link href="/app/summary" className="font-semibold text-ink underline decoration-marigold decoration-2 underline-offset-4">See the message to {fam.childName}</Link>
                </p>
              </>
            ) : (
              <p className="rounded-xl bg-paper-deep p-4 text-sm leading-relaxed">
                {fam.callName} didn&rsquo;t agree, so no summary is made and nothing is sent to {fam.childName}.
              </p>
            )}
          </div>
        )}

        {turns.length > 0 && (
          <details open={phase === "running"} className="rounded-2xl ring-1 ring-ink/15">
            <summary className="cursor-pointer px-5 py-4 font-semibold">Live transcript (stays on this device)</summary>
            <ol className="max-h-80 space-y-2 overflow-y-auto px-5 pb-5 text-sm">
              {turns.map((t, i) => (
                <li key={i} className={t.role === "parent" ? "pl-6" : ""}>
                  <span className="font-semibold">{t.role === "parent" ? fam.callName : "Helper"}:</span>{" "}
                  {t.native && <span lang={lang} className={scriptFont[lang]}>{t.native} </span>}
                  <span className="text-ink-soft">{t.text || "(no answer)"}</span>
                </li>
              ))}
            </ol>
          </details>
        )}
      </section>
    </div>
  );
}
