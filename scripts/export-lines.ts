/** Writes public/audio/lines.json: every demo line with its voice settings, for scripts/generate-audio.py. */
import { writeFileSync, mkdirSync } from "node:fs";
import { demoLines, voiceFor } from "../src/lib/audio.ts";
import type { Lang } from "../src/lib/types.ts";

const lines = demoLines().map((l) => ({ ...l, ...voiceFor(l.key.split("/")[0] as Lang, l.role) }));
mkdirSync("public/audio", { recursive: true });
writeFileSync("public/audio/lines.json", JSON.stringify(lines, null, 1));
console.log(`Wrote ${lines.length} lines to public/audio/lines.json`);
