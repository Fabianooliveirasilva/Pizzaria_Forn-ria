import { connection } from "next/server";
import { readImage } from "@/server/uploads";

export async function GET(_request: Request, context: RouteContext<"/media/[file]">) {
  await connection();
  const bytes = await readImage((await context.params).file);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
