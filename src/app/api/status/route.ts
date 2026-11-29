import { guard } from "@/lib/server/guard";
import { storageMode } from "@/lib/server/db";

export const dynamic = "force-dynamic";

/** Which real services are connected, so the UI can be honest about it. Never returns secrets. */
export async function GET(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  return Response.json({
    storage: storageMode,
    llm: process.env.LLM_API_KEY ? (process.env.LLM_PROVIDER === "groq" ? "groq" : "gemini") : null,
  });
}
