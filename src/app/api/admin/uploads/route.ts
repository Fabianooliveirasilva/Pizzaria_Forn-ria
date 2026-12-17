import { ApiError, route } from "@/lib/http";
import { requireApiAdmin } from "@/lib/require-user";
import { MAX_UPLOAD_BYTES, saveImage } from "@/server/uploads";

const tooLarge = () => new ApiError(413, "TOO_LARGE", "A imagem passa de 5 MB.");

export const POST = route(
  async (request) => {
    await requireApiAdmin(request!);
    // o tamanho declarado é conferido antes de ler o corpo; sem ele (corpo em pedaços) a leitura nem começa
    const declared = Number(request!.headers.get("content-length"));
    if (!declared) throw new ApiError(411, "LENGTH_REQUIRED", "Envie o tamanho da imagem.");
    if (declared > MAX_UPLOAD_BYTES + 10_000) throw tooLarge();
    const file = (await request!.formData().catch(() => null))?.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "NO_FILE", "Envie uma imagem.");
    if (file.size > MAX_UPLOAD_BYTES) throw tooLarge();
    const url = await saveImage(Buffer.from(await file.arrayBuffer()));
    if (!url) throw new ApiError(415, "UNSUPPORTED", "Envie uma foto JPG, PNG ou WebP.");
    return { url };
  },
  { limit: 30 },
);
