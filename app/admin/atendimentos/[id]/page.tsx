import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { usuarioAtual } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AREAS, SITUACOES, descreverDisponibilidade, formatarHorario, type Atendimento, type Documento, type Historico } from "@/lib/types";
import Atualizar from "./Atualizar";
export const dynamic = "force-dynamic";
export default async function DetalheAtendimento({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await usuarioAtual(); if (!usuario) redirect("/admin/login");
  const { id } = await params;
  if (!/^[a-f\d-]{36}$/i.test(id)) notFound();
  const [resultado, docs, eventos, colaboradores] = await Promise.all([
    getDb().query<Atendimento>(`SELECT a.*,c.nome AS responsavel_nome FROM atendimentos a LEFT JOIN colaboradores c ON c.id=a.responsavel_id WHERE a.id=$1`, [id]),
    getDb().query<Documento>("SELECT id,nome_original,tipo_mime,tamanho,criado_em FROM documentos WHERE atendimento_id=$1 ORDER BY criado_em", [id]),
    getDb().query<Historico>(`SELECT h.id,h.acao,h.observacao,h.criado_em,c.nome AS colaborador_nome FROM historico h LEFT JOIN colaboradores c ON c.id=h.colaborador_id WHERE h.atendimento_id=$1 ORDER BY h.criado_em DESC`, [id]),
    getDb().query<{ id: string; nome: string }>("SELECT id,nome FROM colaboradores WHERE ativo=true ORDER BY nome")
  ]);
  const atendimento = resultado.rows[0]; if (!atendimento) notFound();
  return <section className="container section"><Link className="voltar" href="/admin">← Voltar ao painel</Link><div className="admin-topo"><div><span className="kicker kicker-dark">ATENDIMENTO {atendimento.protocolo}</span><h1>{atendimento.nome}</h1><div className="admin-tags"><span className="pill">{SITUACOES[atendimento.situacao]}</span><span className="pill pill-clara">{AREAS[atendimento.area]}</span><span className="muted">Responsável: {atendimento.responsavel_nome || "não atribuído"}</span></div></div></div>
    <div className="detalhe-grid"><div className="detalhe-principal"><article className="panel detalhe-card"><h2>Informações do cliente</h2><dl className="detalhes">
      <div><dt>Nome</dt><dd>{atendimento.nome}</dd></div><div><dt>Telefone / WhatsApp</dt><dd>{atendimento.telefone}</dd></div>
      <div><dt>E-mail</dt><dd>{atendimento.email || "Não informado"}</dd></div><div><dt>Cidade</dt><dd>{atendimento.cidade}</dd></div>
      <div><dt>Área</dt><dd>{AREAS[atendimento.area]}</dd></div><div><dt>Assunto</dt><dd>{atendimento.assunto}</dd></div>
      <div><dt>Recebido em</dt><dd>{new Date(atendimento.criado_em).toLocaleString("pt-BR",{timeZone:"America/Fortaleza"})}</dd></div>
    </dl></article>
    <article className="panel detalhe-card"><h2>Relato do cliente</h2><p className="relato">{atendimento.descricao}</p>
      {Object.keys(atendimento.detalhes || {}).length > 0 && <><h3>Respostas específicas</h3><dl className="detalhes">{Object.entries(atendimento.detalhes).map(([chave,valor])=><div key={chave}><dt>{({ocupacao:"Ocupação",situacaoInss:"Situação no INSS",exerceAtividade:"Exerce atividade",localImovel:"Localização do imóvel",tipoDireito:"Relação com o imóvel",documentacao:"Documentação disponível"} as Record<string,string>)[chave] || chave}</dt><dd>{String(valor || "Não informado")}</dd></div>)}</dl></>}
    </article>
    <article className="panel detalhe-card"><h2>Visita ao escritório</h2>
      {atendimento.horario_confirmado && <p className="alerta"><strong>Visita marcada:</strong> {formatarHorario(atendimento.horario_confirmado)}</p>}
      {atendimento.disponibilidade ? <p><strong>Cliente pode vir</strong> {descreverDisponibilidade(atendimento.disponibilidade)}.</p> : <p className="muted">O cliente não informou período para visita.</p>}
    </article>
    <article className="panel detalhe-card"><h2>Documentos anexados</h2>{docs.rows.length ? <ul className="documentos-lista">{docs.rows.map(doc=><li key={doc.id}><span>📄 {doc.nome_original}<small>{(doc.tamanho/1024/1024).toFixed(2)} MB</small></span><a href={`/api/admin/documentos/${doc.id}`} className="link-destaque">Baixar</a></li>)}</ul> : <p className="muted">Nenhum documento foi anexado pelo cliente.</p>}</article>
    </div><aside className="detalhe-lateral"><div className="panel detalhe-card"><h2>Gerenciar atendimento</h2><p className="muted">Defina a próxima etapa e quem ficará responsável pelo caso.</p><Atualizar id={id} situacaoAtual={atendimento.situacao} responsavelAtual={atendimento.responsavel_id} colaboradores={colaboradores.rows} horarioAtual={atendimento.horario_confirmado} disponibilidade={atendimento.disponibilidade} area={atendimento.area} /></div><div className="panel detalhe-card"><h2>Histórico interno</h2><div className="timeline">{eventos.rows.map(evento=><div className="timeline-item" key={evento.id}><strong>{evento.acao === "RECEBIDO" ? "Solicitação recebida" : "Atendimento atualizado"}</strong><small>{new Date(evento.criado_em).toLocaleString("pt-BR",{timeZone:"America/Fortaleza"})} · {evento.colaborador_nome || "Sistema"}</small>{evento.observacao && <p>{evento.observacao}</p>}</div>)}</div></div></aside></div>
  </section>;
}
