import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";
import { mesmaOrigem, usuarioAtual } from "@/lib/auth";
import { mudancaSchema } from "@/lib/validacao";
export const runtime = "nodejs";
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!mesmaOrigem(req)) return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
  const usuario = await usuarioAtual();
  if (!usuario) return NextResponse.json({ erro: "Não autorizado." }, { status: 401 });
  const { id } = await params;
  if (!/^[a-f\d-]{36}$/i.test(id)) return NextResponse.json({ erro: "Atendimento inválido." }, { status: 400 });
  let payload: unknown;
  try { payload = await req.json(); } catch { return NextResponse.json({ erro: "Dados inválidos." }, { status: 400 }); }
  const validado = mudancaSchema.safeParse(payload);
  if (!validado.success) return NextResponse.json({ erro: "Atualização inválida." }, { status: 400 });
  const { situacao, observacao, responsavelId, horarioConfirmado } = validado.data;
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    if (responsavelId) {
      const { rowCount } = await client.query("SELECT 1 FROM colaboradores WHERE id=$1 AND ativo=true", [responsavelId]);
      if (!rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ erro: "Responsável inválido." }, { status: 400 }); }
    }
    const { rowCount } = await client.query(`UPDATE atendimentos SET situacao=$1, responsavel_id=$2, horario_confirmado=$4, atualizado_em=now() WHERE id=$3`, [situacao, responsavelId || null, id, horarioConfirmado || null]);
    if (!rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ erro: "Atendimento não encontrado." }, { status: 404 }); }
    await client.query(`INSERT INTO historico (id, atendimento_id, colaborador_id, acao, observacao) VALUES ($1,$2,$3,'ATUALIZADO',$4)`,
      [randomUUID(), id, usuario.id, `Etapa: ${situacao}.${horarioConfirmado ? ` Visita marcada: ${horarioConfirmado.replace("T", " ")}.` : ""}${observacao ? ` Nota interna: ${observacao}` : ""}`]);
    await client.query("COMMIT");
    return NextResponse.json({ ok: true });
  } catch {
    await client.query("ROLLBACK").catch(() => {});
    return NextResponse.json({ erro: "Falha ao atualizar." }, { status: 500 });
  } finally { client.release(); }
}
