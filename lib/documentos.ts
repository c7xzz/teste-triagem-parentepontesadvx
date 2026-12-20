import { put, get, del } from "@vercel/blob";
import { randomUUID } from "node:crypto";
export const limitePorArquivo = 8 * 1024 * 1024;
export const maxArquivos = 3;
const tipos = {
  "application/pdf": ".pdf", "image/jpeg": ".jpg",
  "image/png": ".png", "image/webp": ".webp"
} as const;
export type TipoPermitido = keyof typeof tipos;
export function identificarTipo(bytes: Buffer): TipoPermitido | null {
  if (bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}
const pasta = "documentos/";
export async function guardarArquivo(bytes: Buffer, mime: TipoPermitido) {
  const arquivo = randomUUID() + tipos[mime];
  await put(pasta + arquivo, bytes, { access: "private", contentType: mime, addRandomSuffix: false });
  return arquivo;
}
export async function apagarArquivo(nome: string) {
  await del(pasta + nome);
}
export async function carregarArquivo(nome: string) {
  if (!/^[a-f0-9-]{36}\.(pdf|jpg|png|webp)$/.test(nome)) throw new Error("Nome de arquivo inválido");
  const r = await get(pasta + nome, { access: "private" });
  if (!r || r.statusCode !== 200) throw new Error("Arquivo não encontrado");
  return Buffer.from(await new Response(r.stream).arrayBuffer());
}
