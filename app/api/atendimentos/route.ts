import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { getDb } from "@/lib/db";
import { lerCorpoLimitado } from "@/lib/corpo";
import { criarToken, mesmaOrigem, tokenHash } from "@/lib/auth";
import { formularioSchema, avisoVersao } from "@/lib/validacao";
import { guardarArquivo, identificarTipo, limitePorArquivo, maxArquivos, apagarArquivo } from "@/lib/documentos";

export const runtime = "nodejs";
export async function POST(req: Request) {
  if (!mesmaOrigem(req)) return NextResponse.json({ erro: "Origem não permitida." }, { status: 403 });
  if (!req.headers.get("content-type")?.startsWith("multipart/form-data;"))
    return NextResponse.json({ erro: "Formato de envio inválido." }, { status: 415 });
  const arquivosCriados: string[] = [];
  let client;
  try {
    const conteudo = await lerCorpoLimitado(req, 26 * 1024 * 1024);
    const multipart = new Request(req.url, {
      method: "POST", headers: { "content-type": req.headers.get("content-type") || "" },
      body: new Uint8Array(conteudo)
    });
    const form = await multipart.formData();
    const raw = form.get("dados");
    if (typeof raw !== "string" || raw.length > 18000) throw new Error("Formulário inválido.");
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new Error("Dados inválidos."); }
    const validado = formularioSchema.safeParse(parsed);
    if (!validado.success) throw new Error("Confira os campos obrigatórios do formulário.");
    const dados = validado.data;
    const recebidos = form.getAll("documentos");
    if (recebidos.length > maxArquivos) throw new Error("Envie no máximo 3 documentos.");
    const verificados: { bytes: Buffer; nome: string; mime: NonNullable<ReturnType<typeof identificarTipo>> }[] = [];
    for (const item of recebidos) {
      if (!(item instanceof File) || item.size < 1 || item.size > limitePorArquivo) throw new Error("Arquivo inválido ou acima de 8 MB.");
      const bytes = Buffer.from(await item.arrayBuffer());
      const mime = identificarTipo(bytes);
      if (!mime) throw new Error("Somente PDF, JPG, PNG ou WEBP são aceitos.");
      verificados.push({ bytes, mime, nome: path.basename(item.name).replace(/[\r\n]/g, " ").slice(0, 250) || "documento" });
    }
    const id = randomUUID();
    const protocolo = `PP-${new Date().getFullYear()}-${randomBytes(5).toString("hex").toUpperCase()}`;
    const token = criarToken();
    client = await getDb().connect();
    await client.query("BEGIN");
    await client.query(`INSERT INTO atendimentos (id, protocolo, token_acompanhamento_hash, nome, telefone, email, cidade, area, assunto, descricao, detalhes, aviso_versao, aceito_em, disponibilidade)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,now(),$13::jsonb)`,
      [id, protocolo, tokenHash(token), dados.nome, dados.telefone, dados.email || null, dados.cidade, dados.area, dados.assunto, dados.descricao, JSON.stringify(dados.detalhes), avisoVersao, dados.disponibilidade ? JSON.stringify(dados.disponibilidade) : null]);
    for (const arquivo of verificados) {
      const nomeArmazenado = await guardarArquivo(arquivo.bytes, arquivo.mime);
      arquivosCriados.push(nomeArmazenado);
      await client.query(`INSERT INTO documentos (id, atendimento_id, nome_original, nome_armazenado, tipo_mime, tamanho) VALUES ($1,$2,$3,$4,$5,$6)`,
        [randomUUID(), id, arquivo.nome, nomeArmazenado, arquivo.mime, arquivo.bytes.length]);
    }
    await client.query("INSERT INTO historico (id, atendimento_id, acao, observacao) VALUES ($1,$2,'RECEBIDO','Solicitação enviada pelo cliente')", [randomUUID(), id]);
    await client.query("COMMIT");
    return NextResponse.json({ protocolo, link: `/acompanhar/${token}` }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    if (client) await client.query("ROLLBACK").catch(() => {});
    await Promise.all(arquivosCriados.map(nome => apagarArquivo(nome).catch(() => {})));
    if (erro instanceof Error && erro.message === "TAMANHO")
      return NextResponse.json({ erro: "Envio maior que o limite permitido." }, { status: 413 });
    const mensagem = erro instanceof Error && /^(Formulário|Dados|Confira|Envie|Arquivo|Somente|CORPO_AUSENTE)/.test(erro.message) ? erro.message : "Não foi possível enviar. Tente novamente.";
    return NextResponse.json({ erro: mensagem === "CORPO_AUSENTE" ? "Envio vazio." : mensagem }, { status: mensagem.startsWith("Não foi") ? 500 : 400 });
  } finally { client?.release(); }
}
