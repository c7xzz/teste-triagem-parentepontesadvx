import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { lerCorpoLimitado } from "@/lib/corpo";
import { cookieNome, criarToken, duracaoSessaoSegundos, mesmaOrigem, tokenHash, verificarSenha } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
  let body: unknown;
  try { body = JSON.parse((await lerCorpoLimitado(req, 2048)).toString("utf8")); }
  catch { return NextResponse.json({ erro: "Dados inválidos ou requisição muito grande." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ erro: "Dados inválidos." }, { status: 400 });
  const { email, senha } = body as { email?: unknown; senha?: unknown };
  if (typeof email !== "string" || typeof senha !== "string" || email.length > 250 || senha.length > 500) return NextResponse.json({ erro: "Credenciais inválidas." }, { status: 400 });
  const chave = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(chave)) return NextResponse.json({ erro: "Credenciais inválidas." }, { status: 400 });
  const { rows: tentativas } = await getDb().query<{ tentativas: number; bloqueado_ate: Date | null }>("SELECT tentativas,bloqueado_ate FROM tentativas_login WHERE email=$1", [chave]);
  if (tentativas[0]?.bloqueado_ate && new Date(tentativas[0].bloqueado_ate).getTime() > Date.now()) {
    return NextResponse.json({ erro: "Acesso temporariamente bloqueado. Tente mais tarde." }, { status: 429 });
  }
  const { rows } = await getDb().query<{ id: string; senha_hash: string }>("SELECT id, senha_hash FROM colaboradores WHERE email=$1 AND ativo=true", [chave]);
  const valido = !!rows[0] && verificarSenha(senha, rows[0].senha_hash);
  if (!valido) {
    await getDb().query(`INSERT INTO tentativas_login (email,tentativas,bloqueado_ate,atualizado_em)
      VALUES ($1,1,NULL,now()) ON CONFLICT (email) DO UPDATE
      SET tentativas = CASE WHEN tentativas_login.atualizado_em < now() - interval '15 minutes' THEN 1 ELSE tentativas_login.tentativas + 1 END,
          bloqueado_ate = CASE WHEN (CASE WHEN tentativas_login.atualizado_em < now() - interval '15 minutes' THEN 1 ELSE tentativas_login.tentativas + 1 END) >= 5 THEN now() + interval '15 minutes' ELSE NULL END,
          atualizado_em=now()`, [chave]);
    return NextResponse.json({ erro: "E-mail ou senha incorretos." }, { status: 401 });
  }
  await getDb().query("DELETE FROM tentativas_login WHERE email=$1", [chave]);
  const token = criarToken();
  await getDb().query("INSERT INTO sessoes (token_hash, colaborador_id, expira_em) VALUES ($1,$2,now() + interval '8 hours')", [tokenHash(token), rows[0].id]);
  const resposta = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  resposta.cookies.set(cookieNome, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: duracaoSessaoSegundos });
  return resposta;
}
