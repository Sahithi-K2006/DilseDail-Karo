"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* ---------- speech out ---------- */

let current: HTMLAudioElement | null = null;
type PlayOpts = { rate?: number; onStart?: () => void };

/** Plays a URL; resolves true when it ends, false if it can't play (missing file, autoplay blocked). Pausing keeps it pending. */
export function playUrl(url: string, { rate = 1, onStart }: PlayOpts = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const a = new Audio(url);
    a.playbackRate = rate;
    current = a;
    a.onplaying = () => onStart?.();
    a.onended = () => resolve(true);
    a.onerror = () => resolve(false);
    a.play().catch(() => resolve(false));
  });
}

/**
 * Speaks with a browser voice for that language (te-IN / hi-IN only, never an English voice).
 * Resolves false if no such voice exists, so the caller can fall back to caption-only.
 */
export function tts(text: string, bcp47: string, { rate = 1, pitch = 1, onStart }: PlayOpts & { pitch?: number } = {}): Promise<boolean> {
  if (typeof speechSynthesis === "undefined") return Promise.resolve(false);
  const prefix = bcp47.slice(0, 2).toLowerCase();
  const voice = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().replace("_", "-").startsWith(prefix));
  if (!voice) return Promise.resolve(false);
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = rate;
    u.pitch = pitch;
    u.onstart = () => onStart?.();
    u.onend = () => resolve(true);
    u.onerror = () => resolve(true);
    speechSynthesis.speak(u);
  });
}

export function stopSound() {
  if (current) {
    current.pause();
    current.dispatchEvent(new Event("ended")); // settle a pending playUrl
  }
  current = null;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}
export function pauseSound() {
  current?.pause();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.pause();
}
export function resumeSound() {
  if (current && !current.ended) current.play().catch(() => {});
  if (typeof speechSynthesis !== "undefined") speechSynthesis.resume();
}
export function setSoundRate(rate: number) {
  if (current) current.playbackRate = rate;
}
/** Restarts the clip that is playing now; false if nothing is playing. */
export function restartSound() {
  if (!current || current.ended) return false;
  current.currentTime = 0;
  return true;
}

/* ---------- speech in ---------- */

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

export function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * One utterance. onInterim shows live captions; resolves with the final text,
 * "" on silence, or rejects with "denied" if the mic is blocked.
 */
export function listenOnce(lang: string, onInterim: (t: string) => void, handle: (r: Recognition) => void): Promise<string> {
  const Ctor = getRecognition();
  if (!Ctor) return Promise.reject(new Error("unsupported"));
  return new Promise((resolve, reject) => {
    const r = new Ctor();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    let final = "";
    let failed = false;
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) final += res[0].transcript;
        else interim += res[0].transcript;
      }
      onInterim(final + interim);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // silence or our own abort: resolve on end
      failed = true;
      // not-allowed = mic blocked; network/audio-capture/etc = recognition unusable in this browser
      reject(new Error(e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied" : "unavailable"));
    };
    r.onend = () => { if (!failed) resolve(final.trim()); };
    handle(r);
    try {
      r.start();
    } catch {
      resolve("");
    }
  });
}

/* ---------- child's voice note ---------- */

export function useRecorder(maxSeconds = 60) {
  const [state, setState] = useState<"idle" | "recording" | "denied" | "unsupported">("idle");
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (state !== "recording") return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);

  useEffect(() => {
    if (seconds >= maxSeconds) rec.current?.stop();
  }, [seconds, maxSeconds]);

  useEffect(() => () => rec.current?.stream.getTracks().forEach((t) => t.stop()), []);

  const start = useCallback(async (onDone: (dataUrl: string) => void) => {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) return setState("unsupported");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const reader = new FileReader();
        reader.onload = () => onDone(String(reader.result));
        reader.readAsDataURL(new Blob(chunks, { type: r.mimeType }));
        setState("idle");
      };
      rec.current = r;
      setSeconds(0);
      r.start();
      setState("recording");
    } catch {
      setState("denied");
    }
  }, []);

  const stop = useCallback(() => rec.current?.stop(), []);
  return { state, seconds, start, stop };
}
