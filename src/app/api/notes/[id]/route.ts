import { error, guard } from "@/lib/server/guard";
import * as kv from "@/lib/server/kv";
import type { StoredNote } from "../../whatsapp/webhook/route";

// ponytail: in production the note plays over the phone line server-side; the browser call simulator
// fetches it here, so this is unauthenticated and relies on unguessable ids.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(req, undefined, 60);
  if ("res" in g) return g.res;
  const note = await kv.get<StoredNote>(`note:${(await params).id}`);
  if (!note) return error(404, "Not found");
  return new Response(Buffer.from(note.b64, "base64"), { headers: { "Content-Type": note.mime, "Cache-Control": "no-store" } });
}

/** Deleted once played. */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  await kv.del(`note:${(await params).id}`);
  return Response.json({ ok: true });
}
