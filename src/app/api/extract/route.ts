import { z } from "zod";
import { guard } from "@/lib/server/guard";
import { extractWithLLM } from "@/lib/server/llm";
import { extractLocal } from "@/lib/extract-local";
import { detectEmergency } from "@/lib/keywords";
import { turnSchema } from "@/lib/types";

const body = z.strictObject({
  turns: z.array(turnSchema).min(1).max(80),
  medicines: z.array(z.string().trim().min(1).max(30)).min(1).max(10),
  callName: z.string().trim().min(1).max(20),
});

export async function POST(req: Request) {
  const g = await guard(req, body);
  if ("res" in g) return g.res;
  const { turns, medicines, callName } = g.data;

  const llm = await extractWithLLM(turns, medicines, callName);
  if (typeof llm === "string") {
    console.warn(`extract: on-device fallback (${llm})`); // no personal data in logs
    return Response.json({ extraction: extractLocal(turns, medicines, callName), source: "local", fallback: llm });
  }
  // The local keyword check always gets a vote, so the AI can never talk an emergency away.
  const emergency = llm.emergency || turns.some((t) => t.role === "parent" && detectEmergency(t.text) === "strong");
  const summary_en = llm.summary_en.split(/\s+/).slice(0, 60).join(" ");
  return Response.json({ extraction: { ...llm, emergency, summary_en, nudge: emergency ? null : llm.nudge }, source: "llm" });
}
