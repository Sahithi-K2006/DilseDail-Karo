import { guard } from "@/lib/server/guard";
import { storageMode } from "@/lib/server/kv";
import { configured, provider } from "@/lib/server/whatsapp";

export const dynamic = "force-dynamic";

/** Which real services are connected, so the UI can be honest about it. Never returns secrets. */
export async function GET(req: Request) {
  const g = await guard(req, undefined, 60);
  if ("res" in g) return g.res;
  return Response.json({
    storage: storageMode,
    llm: process.env.LLM_API_KEY ? (process.env.LLM_PROVIDER === "groq" ? "groq" : "gemini") : null,
    whatsapp: configured ? provider : null,
    // The one number every message comes from (public business/sandbox number, not personal data).
    sender: configured && provider === "twilio" ? process.env.TWILIO_WHATSAPP_FROM?.replace(/^whatsapp:/, "") ?? null : null,
  });
}
