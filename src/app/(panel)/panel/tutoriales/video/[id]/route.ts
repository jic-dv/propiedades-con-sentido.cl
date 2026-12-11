import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { getAuthUser } from "@/lib/auth/dal";
import { canSeeAudience } from "@/features/tutorials/access";
import { TUTORIAL_DIRS, tutorialById } from "@/features/tutorials/videos";

/**
 * Entrega un video de tutorial solo a quien le corresponde (administradores: todos; ejecutivos: los suyos), con soporte de rangos (Range) para poder adelantar y
 * retroceder sin descargar el archivo completo. Solo se sirven los archivos de la lista de tutoriales.
 */
export async function GET(request: Request, ctx: RouteContext<"/panel/tutoriales/video/[id]">) {
  const user = await getAuthUser();
  if (!user || user.status !== "active") return new Response("No autorizado", { status: 401 });

  const tutorial = tutorialById((await ctx.params).id);
  // Mismo 404 para "no existe" y "no te corresponde": no se revela que hay videos de otro publico.
  if (!tutorial || !canSeeAudience(user, tutorial.audience)) {
    return new Response("No encontrado", { status: 404 });
  }
  const file = path.join(process.cwd(), TUTORIAL_DIRS[tutorial.audience], tutorial.file);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return new Response("No encontrado", { status: 404 });

  const size = info.size;
  const headers = new Headers({
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=300",
  });

  const range = request.headers.get("range");
  let start = 0;
  let end = size - 1;
  let status = 200;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m || (m[1] === "" && m[2] === "")) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    if (m[1] === "") {
      // "bytes=-500": los ultimos 500 bytes.
      start = Math.max(0, size - Number(m[2]));
    } else {
      start = Number(m[1]);
      if (m[2] !== "") end = Math.min(Number(m[2]), size - 1);
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));

  const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream;
  return new Response(stream, { status, headers });
}
