import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";
import type { Colaborador } from "./types";

export const cookieNome = "ppadv_sessao";
export const duracaoSessaoSegundos = 8 * 60 * 60;
export const tokenHash = (token: string): string => createHash("sha256").update(token).digest("hex");
export const criarToken = (): string => randomBytes(32).toString("base64url");

export function verificarSenha(senha: string, hash: string): boolean {
  const partes = hash.split(":");
  if (partes.length !== 3 || partes[0] !== "scrypt") return false;
  const esperado = Buffer.from(partes[2], "hex");
  if (esperado.length !== 64) return false;
  const calculado = scryptSync(senha, partes[1], 64);
  return timingSafeEqual(esperado, calculado);
}

export async function usuarioAtual(): Promise<Colaborador | null> {
  const token = (await cookies()).get(cookieNome)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { rows } = await getDb().query<Colaborador>(`
    SELECT c.id, c.nome, c.email, c.perfil
    FROM sessoes s JOIN colaboradores c ON c.id = s.colaborador_id
    WHERE s.token_hash = $1 AND s.expira_em > now() AND c.ativo = TRUE`, [tokenHash(token)]);
  return rows[0] ?? null;
}

export function mesmaOrigem(req: Request): boolean {
  const origem = req.headers.get("origin");
  const esperado = process.env.APP_ORIGIN;
  if (!origem) return false;
  // Aceita APP_ORIGIN ou o próprio host da requisição (URLs de preview da Vercel mudam a cada deploy).
  try {
    const o = new URL(origem).origin;
    return o === new URL(req.url).origin || (!!esperado && o === new URL(esperado).origin);
  }
  catch { return false; }
}
