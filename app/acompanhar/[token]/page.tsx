import Link from "next/link";
import { tokenHash } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { SITUACOES, descreverDisponibilidade, formatarHorario, type Disponibilidade, type Situacao } from "@/lib/types";
export const dynamic = "force-dynamic";
export default async function Acompanhar({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  type StatusRow = { protocolo: string; situacao: Situacao; criado_em: Date; atualizado_em: Date; horario_confirmado: string | null; disponibilidade: Disponibilidade | null };
  let atendimento: StatusRow | undefined;
  if (/^[a-zA-Z0-9_-]{43}$/.test(token)) {
    const resultado = await getDb().query<StatusRow>(
      "SELECT protocolo,situacao,criado_em,atualizado_em,horario_confirmado,disponibilidade FROM atendimentos WHERE token_acompanhamento_hash=$1", [tokenHash(token)]);
    atendimento = resultado.rows[0];
  }
  if (!atendimento) return <section className="container narrow section"><div className="panel"><h1>Link não encontrado</h1><p>Confira o endereço de acompanhamento recebido quando enviou sua solicitação.</p><Link href="/atendimento">Voltar</Link></div></section>;
  return <section className="container narrow section"><span className="kicker kicker-dark">CONSULTA PRIVADA</span><h1>Acompanhar pré-atendimento</h1>
    <div className="panel acompanhamento"><span className="muted">Protocolo</span><h2>{atendimento.protocolo}</h2>
      <div className="status-etapa">{SITUACOES[atendimento.situacao]}</div>{atendimento.horario_confirmado ? <p><strong>Visita ao escritório marcada:</strong> {formatarHorario(atendimento.horario_confirmado)}</p>
        : atendimento.disponibilidade && <p><strong>Visita ao escritório:</strong> aguardando a equipe confirmar uma data {descreverDisponibilidade(atendimento.disponibilidade)}.</p>}<p>Recebido em {new Date(atendimento.criado_em).toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}</p>
      <p>Última atualização em {new Date(atendimento.atualizado_em).toLocaleString("pt-BR", { timeZone: "America/Fortaleza" })}</p>
      <div className="alerta">O link permite consultar a etapa do atendimento sem informar dados pessoais. Guarde-o em local seguro. Para documentos complementares, aguarde o contato da equipe.</div>
      <Link href="/" className="btn btn-secondary">Voltar à página inicial</Link>
    </div>
  </section>;
}
