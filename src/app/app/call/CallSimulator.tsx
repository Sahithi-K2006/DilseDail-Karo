"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Headset, Mic, MicOff, Pause, Phone, PhoneMissed, PhoneOff, Play, RotateCcw, Send, Siren, Volume2, VolumeX, TriangleAlert } from "lucide-react";
import { useStore, type StoredCall } from "@/lib/store";
import { demoFamilyFor, scenarios, type Scenario, type ScenarioId } from "@/lib/demoData";
import { base, confirmLine, isMixed, line, speechLang, type Line, type LineKey } from "@/lib/i18n";
import { parentLineId, textHash, varsFor, type Role } from "@/lib/audio";
import { toSpeak } from "@/lib/pronunciation";
import { detectEmergency, emergencyKind, isStop, yesNo } from "@/lib/keywords";
import { extractLocal } from "@/lib/extract-local";
import { getRecognition, listenOnce, pauseSound, playUrl, restartSound, resumeSound, setSoundRate, stopSound, tts } from "@/lib/voice";
import { languages, type Alert, type CallRecord, type Consent, type EmergencyEvent, type Extraction, type Fallback, type PublicMessage, type Family, type Lang, type Outcome, type QKey, type Turn, type YesNo } from "@/lib/types";
import { SummaryCard } from "@/components/SummaryCard";
import { StatusChip, useMessages } from "@/components/MessageStatus";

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
type Spoken = Pick<Line, "id" | "display" | "roman" | "speak"> & { en?: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const fontFor = (l: Lang) => (base(l) === "hi" ? "font-devanagari" : "font-telugu");
const GAP_MS = 800; // after each line's audio ends
const SPEEDS = [0.75, 1, 1.25] as const;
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

function Avatar({ name, sub, active, tone, icon }: { name: string; sub: string; active: boolean; tone: "helper" | "parent"; icon?: React.ReactNode }) {
  return (
    <div className={`flex items-center gap-2.5 rounded-full py-1 pl-1 pr-3 transition-all duration-500 ${active ? "bg-paper/15 ring-2 ring-marigold" : "opacity-60"}`}>
      <span className={`grid size-9 place-items-center rounded-full font-display text-lg font-semibold ${tone === "helper" ? "bg-marigold text-ink" : "bg-paper text-indigo-night"} ${active ? "speaking-pulse" : ""}`}>
        {icon ?? name.slice(0, 1)}
      </span>
      <span className="text-left leading-tight">
        <span className="block text-sm font-semibold">{name}</span>
        <span className="block text-[11px] text-paper/70">{active ? "speaking" : sub}</span>
      </span>
    </div>
  );
}

export function CallSimulator({ audio }: { audio: Record<string, string> }) {
  const store = useStore();
  const storeRef = useRef(store);
  storeRef.current = store;

  const [phase, setPhase] = useState<"idle" | "running" | "summarising" | "ended">("idle");
  const [fam, setFam] = useState<Family>(store.family);
  const [isDemo, setIsDemo] = useState(false);
  const [demoLang, setDemoLang] = useState<Lang>(store.family.language);
  const [caption, setCaption] = useState<Spoken | null>(null);
  const [said, setSaid] = useState<{ display?: string; roman: string } | null>(null);
  const [speaker, setSpeaker] = useState<Role | null>(null);
  const [activity, setActivity] = useState<Activity>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [result, setResult] = useState<StoredCall | null>(null);
  const [emergency, setEmergency] = useState<EmergencyEvent | null>(null);
  const [voice, setVoice] = useState<"unknown" | "ok" | "unsupported" | "denied">("unknown");
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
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
  const pausedRef = useRef(false);
  const speedRef = useRef<number>(1);
  const replayRef = useRef(false);
  const lastRef = useRef<{ role: Role; line: Spoken } | null>(null);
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
    if (phase === "idle" && store.loaded) {
      setFam(store.family);
      setDemoLang(store.family.language);
    }
  }, [phase, store.loaded, store.family]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      if (!pausedRef.current) setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);

  /** Generated mp3 for this line, only if its recorded text matches what we're about to say. */
  const audioUrl = useCallback((mode: Lang, l: Spoken) => (audio[`${mode}/${l.id}`] === textHash(l.speak) ? `/audio/${mode}/${l.id}.mp3` : null), [audio]);

  /**
   * One line, helper or parent: caption appears when its audio starts; the next line waits for the audio to end + 800 ms.
   * Fallback: generated mp3 -> browser te-IN/hi-IN voice -> caption only (with reading time).
   */
  const playLine = useCallback(
    async (role: Role, l: Spoken, mode: Lang, reveal: () => void) => {
      setSpeaker(role);
      setActivity(role === "helper" ? "speaking" : "parent");
      const url = audioUrl(mode, l);
      const opts = { rate: speedRef.current, onStart: reveal };
      let ok = false;
      if (soundRef.current) {
        ok = !!url && (await playUrl(url, opts));
        if (!ok) ok = await tts(l.speak, speechLang(mode), { ...opts, rate: (role === "helper" ? 0.9 : 0.85) * speedRef.current, pitch: role === "helper" ? 1 : 0.8 });
      }
      if (!ok) {
        reveal();
        return Math.min(7000, 1200 + l.speak.length * 45); // reading time owed, caption-only
      }
      return 0;
    },
    [audioUrl],
  );

  /** Starts speech recognition for the pending answer. */
  const listen = useCallback(() => {
    const finish = answerRef.current;
    if (!finish || voiceRef.current !== "ok") return;
    setActivity("listening");
    listenOnce(speechLang(langRef.current), (t) => setSaid({ roman: t }), (r) => (recRef.current = r))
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
    async (scenarioId?: ScenarioId, mode?: Lang) => {
      const id = ++runId.current;
      stopSound();
      recRef.current?.abort();
      pausedRef.current = false;
      replayRef.current = false;
      lastRef.current = null;
      setPaused(false);
      const s = storeRef.current;
      const lang = scenarioId ? (mode ?? s.family.language) : s.family.language;
      const demo: Scenario | null = scenarioId ? scenarios[lang][scenarioId] : null;
      const f = demo ? demoFamilyFor(lang) : s.family;
      langRef.current = lang;
      const v = varsFor(f);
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
      setSpeaker(null);
      setElapsed(0);

      const check = () => {
        if (runId.current !== id) throw new Cancelled();
      };
      const push = (t: Turn) => {
        log.push(t);
        setTurns([...log]);
      };

      /** Replays the last line on request (also while paused). */
      const replayIfAsked = async () => {
        if (!replayRef.current || !lastRef.current) return;
        replayRef.current = false;
        const { role, line: l } = lastRef.current;
        const owed = await playLine(role, l, lang, () => (role === "helper" ? setCaption(l) : setSaid({ display: l.display, roman: l.roman })));
        if (owed) await sleep(owed / speedRef.current);
        check();
        setActivity(null);
        setSpeaker(null);
      };
      /** Waits that respect Pause and Speed; never advances while paused. */
      const wait = async (ms: number) => {
        let left = ms;
        while (left > 0 || pausedRef.current) {
          check();
          await replayIfAsked();
          await sleep(50);
          if (!pausedRef.current) left -= 50 * speedRef.current;
        }
        check();
      };

      const speak = async (role: Role, l: Spoken, reveal: () => void) => {
        await wait(0);
        lastRef.current = { role, line: l };
        const owed = await playLine(role, l, lang, reveal);
        check();
        await wait(owed + GAP_MS);
        setActivity(null);
        setSpeaker(null);
      };

      const sayLine = async (l: Line) => {
        setSaid(null);
        setCaption(null);
        push({ role: "helper", key: null, text: l.en, native: l.display });
        await speak("helper", l, () => setCaption(l));
      };
      const say = (k: LineKey, med = "") => sayLine(line(k, lang, { ...v, med }));

      const playNote = async (url: string) => {
        await wait(0);
        setSpeaker(null);
        setActivity("speaking");
        const played = soundRef.current && (await playUrl(url, { rate: 1 }));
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

      const hear = async (key: QKey, med?: string, maxMs?: number) => {
        check();
        let native: string | undefined;
        let text = "";
        if (demo) {
          const a = key === "med" ? demo.answers.med?.[med ?? ""] : demo.answers[key as Exclude<QKey, "med">];
          if (a) {
            [native, text] = a;
            const speakText = toSpeak(native, base(lang));
            const l: Spoken = { id: parentLineId(scenarioId!, key, med), display: isMixed(lang) ? native : speakText, roman: text, speak: speakText };
            await speak("parent", l, () => setSaid({ display: l.display, roman: l.roman }));
          }
        } else {
          text = await waitAnswer(maxMs);
          setSaid({ roman: text || "(no answer)" });
        }
        check();
        push({ role: "parent", key, med, text, native });
        return text;
      };

      const who = demo ? { parentName: f.parentName, callName: f.callName } : undefined;
      const endCall = async (outcome: Outcome) => {
        if (runId.current !== id) return;
        setPhase("summarising");
        setActivity(null);
        setSpeaker(null);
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
          ...(who ? { who } : {}),
        };
        const stored: StoredCall = { ...rec, family: { callName: f.callName, childName: f.childName, parentPhone: f.parentPhone, childWhatsApp: f.childWhatsApp } };
        storeRef.current.update((st) => ({ calls: [stored, ...st.calls].slice(0, 30) }));
        setResult(stored);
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
        post<{ alerts?: Alert[]; error?: string }>("/api/emergency", { at: ev.at, kind: emergencyKind(words), ...(who ? { who } : {}) }).then((r) => {
          const done: EmergencyEvent = r?.alerts ? { ...ev, alerts: r.alerts } : { ...ev, error: r?.error ?? "Couldn't reach the server, so no alerts were sent." };
          setEmergency((cur) => (cur?.at === ev.at ? done : cur));
          storeRef.current.update((st) => ({ emergencies: st.emergencies.map((e) => (e.at === ev.at ? done : e)) }));
        });
        await say("emergency");
        throw new EndCall("emergency");
      };
      const guard = async (a: string, native?: string) => {
        const heard = `${a} ${native ?? ""}`;
        const e = detectEmergency(heard);
        if (e === "strong") await raise(native ?? a);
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
        await guard(a, log.at(-1)?.native);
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
          if (!demo && s.introNote) {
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
    [listen, playLine],
  );

  // "Run the demo" links arrive as ?demo=1 or ?demo=fall (optional &lang=hi). Cleared after starting.
  const params = useSearchParams();
  const demoParam = params.get("demo");
  const langParam = params.get("lang");
  const router = useRouter();
  useEffect(() => {
    if (!store.loaded || !demoParam) return;
    const mode = langParam && langParam in languages ? (langParam as Lang) : store.family.language;
    setDemoLang(mode);
    start(demoParam === "fall" ? "fall" : "normal", mode);
    router.replace("/app/call", { scroll: false });
  }, [store.loaded, demoParam, langParam, start, router, store.family.language]);

  const hangUp = () => {
    runId.current++;
    stopSound();
    answerRef.current?.("");
    recRef.current?.abort();
    pausedRef.current = false;
    setPaused(false);
    setPhase("idle");
    setActivity(null);
    setSpeaker(null);
    setCaption(null);
    setSaid(null);
  };

  const togglePause = () => {
    const p = !pausedRef.current;
    pausedRef.current = p;
    setPaused(p);
    if (p) pauseSound();
    else resumeSound();
  };
  const replay = () => {
    if (!restartSound()) replayRef.current = true; // between lines or paused: the flow replays it next
  };
  const changeSpeed = (s: (typeof SPEEDS)[number]) => {
    speedRef.current = s;
    setSpeed(s);
    setSoundRate(s);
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
  const font = fontFor(lang);
  const waiting = activity === "listening" || activity === "waiting";
  const mm = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  const btn = "inline-flex items-center gap-2 rounded-full px-6 py-3 font-semibold transition-colors duration-500 disabled:opacity-50";
  const demoFam = demoFamilyFor(demoLang);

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

        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-semibold">
            Demo language
            <select value={demoLang} onChange={(e) => setDemoLang(e.target.value as Lang)} className="mt-1.5 block rounded-lg border border-ink/25 bg-white/70 px-3 py-2.5 font-normal focus:border-terracotta focus:outline-none">
              {Object.entries(languages).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </label>
          <p className="pb-2.5 text-sm text-ink-soft">{demoFam.parentName}, {demoFam.age}, {demoFam.city}. Child: {demoFam.childName}.</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => start("normal", demoLang)} className={`${btn} bg-terracotta text-paper hover:bg-terracotta-deep`}>
            <Play aria-hidden className="size-4" /> Demo: a normal evening
          </button>
          <button type="button" onClick={() => start("fall", demoLang)} className={`${btn} border-2 border-ink px-5 py-2.5 hover:bg-ink hover:text-paper`}>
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

      {/* The parent's phone */}
      <section ref={phoneRef} aria-label={`${fam.callName}'s phone`} className="mx-auto w-full max-w-[370px] scroll-mt-4 lg:sticky lg:top-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
        <div className="rounded-[2.75rem] bg-ink p-2.5 shadow-[0_30px_60px_-30px_rgba(30,27,24,0.7)]">
          <div className="flex min-h-[640px] flex-col rounded-[2.25rem] bg-indigo-night px-5 pb-7 pt-7 text-paper">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-paper/60">
                {phase === "running" ? (paused ? "Paused" : isDemo ? "Demo call" : "On call") : phase === "ended" ? "Call ended" : `${fam.callName}'s phone`}
              </p>
              <p className="mt-1 tabular-nums text-paper/70" aria-label={`Call time ${mm}`}>{phase === "idle" ? fam.parentPhone : mm}</p>
            </div>

            <div className="mt-4 flex justify-center gap-2" aria-live="polite">
              <Avatar name="Kavya" sub={`${fam.childName}'s helper`} active={speaker === "helper"} tone="helper" icon={<Headset aria-hidden className="size-4" />} />
              <Avatar name={fam.callName} sub={fam.city || "Parent"} active={speaker === "parent" || activity === "listening"} tone="parent" />
            </div>

            <div aria-live="polite" className="mt-6 flex-1 space-y-4">
              {phase === "idle" && (
                <p className="text-center leading-relaxed text-paper/70">
                  Press the green button to call {fam.callName}. Speak the answers, or type them.
                </p>
              )}
              {caption && (
                <div className={`transition-opacity duration-500 ${speaker === "parent" ? "opacity-60" : ""}`}>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-marigold">Kavya</p>
                  <p lang={base(lang)} className={`mt-1 text-[1.45rem] leading-snug ${font}`}>{caption.display}</p>
                  <p className="mt-2 leading-snug text-paper/80">{caption.roman}</p>
                  {caption.en && <p className="mt-1 text-sm leading-snug text-paper/60">{caption.en}</p>}
                </div>
              )}
              {said && (said.display || said.roman) && (
                <div className="ml-auto max-w-[90%] rounded-2xl rounded-br-sm bg-marigold px-4 py-3 text-ink">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-ink/65">{fam.callName}</p>
                  {said.display && <p lang={base(lang)} className={`text-lg leading-snug ${font}`}>{said.display}</p>}
                  {said.roman && <p className="text-sm leading-snug">{said.roman}</p>}
                </div>
              )}
            </div>

            <div className="wave my-5 flex h-10 items-center justify-center gap-1.5" aria-hidden>
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className={`h-full w-1.5 rounded-full ${speaker === "parent" || activity === "listening" ? "bg-marigold" : "bg-paper/70"} ${activity && activity !== "waiting" && !paused ? "" : "paused"}`}
                  style={{ animationDelay: `${(i % 5) * 120}ms` }} />
              ))}
            </div>

            {phase === "running" && isDemo && (
              <div className="mb-5 flex items-center justify-center gap-2" role="group" aria-label="Demo playback">
                <button type="button" onClick={togglePause} aria-pressed={paused} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-paper/15 px-3 py-2 text-sm font-semibold hover:bg-paper/25">
                  {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />} {paused ? "Resume" : "Pause"}
                </button>
                <button type="button" onClick={replay} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-paper/15 px-3 py-2 text-sm font-semibold hover:bg-paper/25">
                  <RotateCcw aria-hidden className="size-4" /> Replay line
                </button>
                <div className="flex rounded-full bg-paper/10 p-0.5" role="radiogroup" aria-label="Speed">
                  {SPEEDS.map((s) => (
                    <button key={s} type="button" role="radio" aria-checked={speed === s} onClick={() => changeSpeed(s)}
                      className={`rounded-full px-2.5 py-1.5 text-xs font-semibold tabular-nums ${speed === s ? "bg-marigold text-ink" : "text-paper/80 hover:text-paper"}`}>
                      {s}x
                    </button>
                  ))}
                </div>
              </div>
            )}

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
                  {!isDemo && (
                    <button type="button" onClick={() => (activity === "listening" ? recRef.current?.stop() : listen())}
                      disabled={voice !== "ok" || !waiting} aria-pressed={activity === "listening"}
                      aria-label={activity === "listening" ? "Stop listening" : "Speak answer"}
                      className={`grid size-20 place-items-center rounded-full transition-colors duration-500 disabled:opacity-40 ${activity === "listening" ? "bg-marigold text-ink" : "bg-paper/15 text-paper hover:bg-paper/25"}`}>
                      {voice === "ok" ? <Mic aria-hidden className="size-8" /> : <MicOff aria-hidden className="size-8" />}
                    </button>
                  )}
                  <button type="button" onClick={hangUp} aria-label="End call" className="grid size-16 place-items-center rounded-full bg-terracotta text-paper hover:bg-terracotta-deep">
                    <PhoneOff aria-hidden className="size-7" />
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => start()} aria-label={`Call ${store.family.callName}`} className="grid size-20 place-items-center rounded-full bg-leaf text-paper hover:brightness-110">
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
            <p className={`mt-3 text-2xl leading-snug ${font}`}>{fam.callName} said: &ldquo;{emergency.words}&rdquo;</p>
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
                  <span className="font-semibold">{t.role === "parent" ? fam.callName : "Kavya"}:</span>{" "}
                  {t.native && <span lang={base(lang)} className={font}>{t.native} </span>}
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
