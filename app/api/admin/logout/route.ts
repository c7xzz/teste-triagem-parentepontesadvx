import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { cookieNome, mesmaOrigem, tokenHash } from "@/lib/auth";
import { getDb } from "@/lib/db";
export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
  const token = (await cookies()).get(cookieNome)?.value;
  if (token) await getDb().query("DELETE FROM sessoes WHERE token_hash=$1", [tokenHash(token)]);
  const resposta = NextResponse.json({ ok: true });
  resposta.cookies.set(cookieNome, "", { maxAge: 0, path: "/" });
  return resposta;
}
