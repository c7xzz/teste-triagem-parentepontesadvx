import { NextResponse } from "next/server";
import { usuarioAtual } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { carregarArquivo } from "@/lib/documentos";
export const runtime = "nodejs";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioAtual();
  if (!usuario) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  const { id } = await params;
  if (!/^[a-f\d-]{36}$/i.test(id)) return NextResponse.json({ erro: "Arquivo inválido." }, { status: 400 });
  const { rows } = await getDb().query<{ nome_armazenado: string; nome_original: string; tipo_mime: string }>(
    "SELECT nome_armazenado, nome_original, tipo_mime FROM documentos WHERE id=$1", [id]);
  if (!rows[0]) return NextResponse.json({ erro: "Não encontrado." }, { status: 404 });
  try {
    const bytes = await carregarArquivo(rows[0].nome_armazenado);
    const nome = rows[0].nome_original.replace(/[\r\n"\\]/g, "_").replace(/[^\x20-\x7E]/g, "_");
    return new NextResponse(new Uint8Array(bytes), { headers: {
      "Content-Type": rows[0].tipo_mime,
      "Content-Disposition": `attachment; filename="${nome}"`,
      "Content-Length": String(bytes.length), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"
    } });
  } catch { return NextResponse.json({ erro: "Arquivo indisponível." }, { status: 404 }); }
}
