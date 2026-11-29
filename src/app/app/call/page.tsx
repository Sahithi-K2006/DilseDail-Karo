import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { CallSimulator } from "./CallSimulator";
import { textHash } from "@/lib/audio";

/**
 * Which generated mp3s exist and what each one says (from scripts/generate-audio), read at build time.
 * The client only plays a file whose text hash matches the line it is about to speak.
 */
function availableAudio() {
  const out: Record<string, string> = {};
  const dir = path.join(process.cwd(), "public/audio");
  try {
    const said: Record<string, string> = JSON.parse(fs.readFileSync(path.join(dir, "generated.json"), "utf8"));
    for (const [key, speak] of Object.entries(said)) if (fs.existsSync(path.join(dir, `${key}.mp3`))) out[key] = textHash(speak);
  } catch {
    /* no generated audio: browser voice or captions */
  }
  return out;
}

export default function CallPage() {
  return (
    <Suspense>
      <CallSimulator audio={availableAudio()} />
    </Suspense>
  );
}
