import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const FILE_NAME = /^[a-f0-9]{32}\.webp$/;
const folder = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR ?? "storage/uploads");

/**
 * Decodifica de verdade e grava uma imagem nova: o arquivo enviado nunca é servido.
 * Nome aleatório, sem metadados. Devolve null quando o conteúdo não é uma foto aceita.
 */
export async function saveImage(bytes: Buffer): Promise<string | null> {
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 40_000_000 });
    const { format } = await image.metadata();
    // SVG fica de fora: é um documento, pode carregar script
    if (!format || !["jpeg", "png", "webp"].includes(format)) return null;
    output = await image.rotate().resize(900, 900, { fit: "cover" }).webp({ quality: 84 }).toBuffer();
  } catch {
    return null;
  }
  const name = `${randomBytes(16).toString("hex")}.webp`;
  await mkdir(folder(), { recursive: true });
  await writeFile(path.join(folder(), name), output);
  return `/media/${name}`;
}

export async function readImage(name: string): Promise<Buffer | null> {
  if (!FILE_NAME.test(name)) return null;
  return readFile(path.join(folder(), name)).catch(() => null);
}
