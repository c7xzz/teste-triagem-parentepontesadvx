"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SITUACOES, descricaoHorario, diasDeAtendimento, formatarData, hojeFortaleza, horariosPorTurno, type Area, type Disponibilidade, type Situacao } from "@/lib/types";
import { CircleDotIcon, UserIcon, UserXIcon } from "lucide-react";
import { SelectIcone } from "@/components/select-icone";
import { CalendarScheduler } from "@/components/calendar-scheduler";
export default function Atualizar({ id, situacaoAtual, responsavelAtual, colaboradores, horarioAtual, disponibilidade, area }:
  { id: string; situacaoAtual: Situacao; responsavelAtual: string | null; colaboradores: { id: string; nome: string }[]; horarioAtual: string | null; disponibilidade: Disponibilidade | null; area: Area }) {
  const [diaVisita, setDiaVisita] = useState(horarioAtual?.slice(0, 10) || "");
  const [horaVisita, setHoraVisita] = useState(horarioAtual?.slice(11) || "");
  const hoje = hojeFortaleza();
  // dias do período do cliente ainda não passados (mantém a data já confirmada na lista)
  const dias = disponibilidade ? diasDeAtendimento(disponibilidade.inicio, disponibilidade.fim).filter(d => d > hoje || d === diaVisita) : [];
  const horarioConfirmado = diaVisita && horaVisita ? `${diaVisita}T${horaVisita}` : "";
  const [situacao, setSituacao] = useState(situacaoAtual);
  const [responsavelId, setResponsavelId] = useState(responsavelAtual || "");
  const [observacao, setObservacao] = useState(""); const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState(""); const router = useRouter();
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setCarregando(true); setMensagem("");
    try {
      const res = await fetch(`/api/admin/atendimentos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ situacao, responsavelId, observacao, horarioConfirmado }) });
      const dados = await res.json();
      if (!res.ok) throw new Error(dados.erro || "Falha ao atualizar.");
      setMensagem("Alterações salvas."); setObservacao(""); router.refresh();
    } catch (err) { setMensagem(err instanceof Error ? err.message : "Falha ao salvar."); }
    finally { setCarregando(false); }
  }
  return <form onSubmit={salvar} className="atualizar-form"><label>Situação do atendimento<SelectIcone icon={<CircleDotIcon/>} value={situacao} onChange={v=>setSituacao(v as Situacao)} opcoes={Object.entries(SITUACOES).map(([codigo,nome])=>({label:nome,value:codigo}))} /></label>
    <label>Responsável<SelectIcone icon={<UserIcon/>} value={responsavelId} onChange={setResponsavelId} opcoes={[{label:"Não atribuído",value:"",icon:<UserXIcon/>},...colaboradores.map(c=>({label:c.nome,value:c.id}))]} /></label>
    <fieldset className="campos-especificos"><legend>Visita ao escritório</legend>
      {disponibilidade ? <>
        <p className="muted">Cliente pode vir de {formatarData(disponibilidade.inicio)} a {formatarData(disponibilidade.fim)}, às {disponibilidade.hora} (horário destacado). Setor: {descricaoHorario(area)}.</p>
        {diaVisita && horaVisita && <p><strong>Selecionado:</strong> {formatarData(diaVisita)} às {horaVisita}</p>}
        {!dias.length && <p className="muted">Nenhuma data do período ainda está disponível. Combine um novo período com o cliente.</p>}
        <CalendarScheduler mode="single" title="Confirmar data da visita" timeSlots={horariosPorTurno(area)} highlightTime={disponibilidade.hora}
          value={{ inicio: diaVisita, fim: diaVisita, hora: horaVisita }} defaultMonth={new Date(`${dias[0] || disponibilidade.inicio}T12:00:00`)}
          disabled={(d: Date) => !dias.includes(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)}
          onConfirm={v => { setDiaVisita(v?.inicio || ""); setHoraVisita(v?.hora || ""); if (v) setSituacao("AGENDAMENTO"); }} />
      </> : <p className="muted">O cliente não informou período para visita.</p>}
    </fieldset>
    <label>Observação interna (opcional)<textarea rows={4} maxLength={2000} value={observacao} onChange={e=>setObservacao(e.target.value)} placeholder="Registre pendências, próximos passos ou informações relevantes." /></label>
    {mensagem && <p className="alerta" role="status">{mensagem}</p>}
    <button className="btn btn-primary" disabled={carregando}>{carregando ? "Salvando..." : "Salvar atualização"}</button>
  </form>;
}
