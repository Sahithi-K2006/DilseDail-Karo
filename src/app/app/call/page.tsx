import fs from "node:fs";
import path from "node:path";
import { Suspense } from "react";
import { CallSimulator } from "./CallSimulator";

/** Lists the clips present in /public/audio at build time, so the client never requests a missing file. */
function availableClips() {
  const clips: Record<string, string> = {};
  try {
    for (const f of fs.readdirSync(path.join(process.cwd(), "public/audio")).sort()) {
      const m = f.match(/^(.+)\.(mp3|wav)$/);
      if (m) clips[m[1]] ??= f; // mp3 sorts before wav, so it wins
    }
  } catch {
    /* no audio folder: speechSynthesis + captions */
  }
  return clips;
}

export default function CallPage() {
  return (
    <Suspense>
      <CallSimulator clips={availableClips()} />
    </Suspense>
  );
}
