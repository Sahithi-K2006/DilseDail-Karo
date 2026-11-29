#!/usr/bin/env python3
"""
Generates every spoken line as mp3 with Microsoft Edge neural voices (free edge-tts package).

  pip install edge-tts
  npm run audio            # = node scripts/export-lines.ts && python3 scripts/generate-audio.py

Reads public/audio/lines.json, writes public/audio/{mode}/{lineId}.mp3 and public/audio/generated.json
(the exact text each file says, so the app never plays a stale clip after a line changes).
Only lines whose text changed are regenerated; pass --all to redo everything.
"""
import asyncio, json, os, sys

try:
    import edge_tts
except ImportError:
    sys.exit("edge-tts is not installed. Run: pip install edge-tts")

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")
LINES = os.path.join(ROOT, "lines.json")
DONE = os.path.join(ROOT, "generated.json")


async def make(line, sem):
    path = os.path.join(ROOT, line["key"] + ".mp3")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(line["speak"], line["voice"], rate=line["rate"], pitch=line["pitch"]).save(path)
                return line["key"], line["speak"]
            except Exception as e:  # network hiccup: retry
                if attempt == 2:
                    print(f"  failed {line['key']}: {e}")
                await asyncio.sleep(1 + attempt)
    return line["key"], None


async def main():
    lines = json.load(open(LINES, encoding="utf-8"))
    done = json.load(open(DONE, encoding="utf-8")) if os.path.exists(DONE) else {}
    redo_all = "--all" in sys.argv
    todo = [l for l in lines if redo_all or done.get(l["key"]) != l["speak"] or not os.path.exists(os.path.join(ROOT, l["key"] + ".mp3"))]
    print(f"{len(lines)} lines, {len(todo)} to generate")
    sem = asyncio.Semaphore(4)
    for key, speak in await asyncio.gather(*(make(l, sem) for l in todo)):
        if speak:
            done[key] = speak
            print(f"  ok {key}")
    keep = {l["key"] for l in lines}
    done = {k: v for k, v in done.items() if k in keep}
    json.dump(done, open(DONE, "w", encoding="utf-8"), ensure_ascii=False, indent=1, sort_keys=True)
    print(f"Done. {len(done)} of {len(lines)} lines have audio.")


asyncio.run(main())
