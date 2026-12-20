import Link from "next/link";
import { FilterIcon } from "lucide-react";
import { SelectIcone } from "@/components/select-icone";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AREAS, SITUACOES, descreverDisponibilidade, formatarHorario, type Atendimento, type Situacao } from "@/lib/types";
import BotaoSair from "./BotaoSair";
import AutoAtualizar from "./AutoAtualizar";
export const dynamic = "force-dynamic";
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ situacao?: string; busca?: string }> }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/admin/login");
  const parametros = await searchParams;
  const situacao = parametros.situacao && Object.prototype.hasOwnProperty.call(SITUACOES, parametros.situacao) ? parametros.situacao as Situacao : "";
  const busca = (parametros.busca || "").trim().slice(0, 100);
  const { rows } = await getDb().query<Atendimento>(`
    SELECT a.id,a.protocolo,a.nome,a.area,a.assunto,a.situacao,a.criado_em,c.nome AS responsavel_nome
    FROM atendimentos a LEFT JOIN colaboradores c ON c.id=a.responsavel_id
    WHERE ($1::text = '' OR a.situacao = $1) AND ($2::text = '' OR a.nome ILIKE '%'||$2||'%' OR a.protocolo ILIKE '%'||$2||'%')
    ORDER BY a.criado_em DESC LIMIT 100`, [situacao, busca]);
  const { rows: contagem } = await getDb().query<{ situacao: Situacao; total: string }>("SELECT situacao,COUNT(*)::text AS total FROM atendimentos GROUP BY situacao");
  // Agenda da equipe: visitas confirmadas a partir de hoje e pedidos ainda sem confirmação.
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Fortaleza" });
  const { rows: agenda } = await getDb().query<Atendimento>(`
    SELECT a.id,a.protocolo,a.nome,a.telefone,a.horario_confirmado,a.disponibilidade,c.nome AS responsavel_nome
    FROM atendimentos a LEFT JOIN colaboradores c ON c.id=a.responsavel_id
    WHERE a.situacao <> 'CONCLUIDO' AND (a.horario_confirmado >= $1 OR (a.horario_confirmado IS NULL AND a.disponibilidade IS NOT NULL))
    ORDER BY a.horario_confirmado NULLS LAST, a.disponibilidade->>'inicio', a.criado_em LIMIT 50`, [hoje]);
  const totais = Object.fromEntries(contagem.map(a => [a.situacao, Number(a.total)]));
  const total = Object.values(totais).reduce((s: number, n) => s + n, 0);
  return <section className="container section admin-layout"><div className="admin-topo"><div><span className="kicker kicker-dark">CENTRAL INTERNA</span><h1>Painel de pré-atendimentos</h1><p className="muted">Olá, {usuario.nome}. Visualize, organize e encaminhe as solicitações recebidas.</p></div><div className="admin-acoes"><BotaoSair /><AutoAtualizar /></div></div>
    <nav className="stats" aria-label="Filtrar por etapa"><Link href="/admin" className={`stat${situacao ? "" : " ativo"}`} aria-current={situacao ? undefined : "page"}><small>Todas as solicitações</small><strong>{total}</strong></Link>
      {Object.entries(SITUACOES).map(([k, label])=><Link key={k} href={`/admin?situacao=${k}`} className={`stat${situacao === k ? " ativo" : ""}`} aria-current={situacao === k ? "page" : undefined}><small>{label}</small><strong>{totais[k] || 0}</strong></Link>)}</nav>
    <div className="panel list-panel"><div className="list-head"><h2>Solicitações</h2><span className="muted">Exibindo até 100 resultados recentes</span></div>
      <form action="/admin" method="get" className="filtros"><input name="busca" defaultValue={busca} placeholder="Buscar cliente ou protocolo" aria-label="Busca" />
        <div className="flex-1"><SelectIcone name="situacao" defaultValue={situacao || ""} ariaLabel="Filtrar por etapa" className="m-0" icon={<FilterIcon/>} opcoes={[{label:"Todas as etapas",value:""},...Object.entries(SITUACOES).map(([k, label])=>({label,value:k}))]} /></div>
        <button className="btn btn-primary btn-small">Filtrar</button>{(busca || situacao) && <Link href="/admin" className="btn btn-secondary btn-small">Limpar</Link>}</form>
      {rows.length === 0 ? <div className="vazio">Nenhum atendimento corresponde aos filtros utilizados.</div> : <div className="tabela-scroll"><table className="tabela"><thead><tr><th>Protocolo / cliente</th><th>Área</th><th>Situação</th><th>Recebido</th><th></th></tr></thead>
        <tbody>{rows.map(a=><tr key={a.id}><td><strong>{a.nome}</strong><small>{a.protocolo}</small></td><td>{AREAS[a.area]}</td><td><span className="pill">{SITUACOES[a.situacao]}</span></td><td>{new Date(a.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })}</td><td><Link href={`/admin/atendimentos/${a.id}`} className="link-destaque">Abrir →</Link></td></tr>)}</tbody></table></div>}
    </div>
    <div className="panel list-panel"><div className="list-head"><h2>Agenda de visitas ao escritório</h2><span className="muted">Confirmadas a partir de hoje e períodos aguardando a equipe escolher a data</span></div>
      {agenda.length === 0 ? <div className="vazio">Nenhuma visita marcada ou solicitada.</div> : <div className="tabela-scroll"><table className="tabela"><thead><tr><th>Horário</th><th>Cliente</th><th>Responsável</th><th></th></tr></thead>
        <tbody>{agenda.map(a=><tr key={a.id}><td>{a.horario_confirmado ? <strong>{formatarHorario(a.horario_confirmado)}</strong> : <><span className="pill">A confirmar</span><small>{a.disponibilidade && descreverDisponibilidade(a.disponibilidade)}</small></>}</td><td><strong>{a.nome}</strong><small>{a.telefone} · {a.protocolo}</small></td><td>{a.responsavel_nome || "Não atribuído"}</td><td><Link href={`/admin/atendimentos/${a.id}`} className="link-destaque">Abrir →</Link></td></tr>)}</tbody></table></div>}
    </div>
  </section>;
}
