"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AREAS, DIAS_ATENDIMENTO, MAX_DIAS_PERIODO, aceitaVisita, descricaoHorario, erroDisponibilidade, hojeFortaleza, horariosPorTurno, type Area } from "@/lib/types";
import { BriefcaseIcon, FileTextIcon, HomeIcon, LandmarkIcon, ScaleIcon, UserIcon, ActivityIcon, TagIcon } from "lucide-react";
import { SelectIcone } from "@/components/select-icone";
import { FileUploadCard } from "@/components/file-upload-card";
import { CalendarScheduler, type CalendarSchedulerValue } from "@/components/calendar-scheduler";

type Campos = {
  nome: string; telefone: string; email: string; cidade: string; area: Area;
  assunto: string; descricao: string; ocupacao: string; situacaoInss: string; exerceAtividade: string;
  localImovel: string; tipoDireito: string; documentacao: string; website: string;
};
const inicial: Campos = {
  nome: "", telefone: "", email: "", cidade: "", area: "PREVIDENCIARIO", assunto: "", descricao: "",
  ocupacao: "", situacaoInss: "", exerceAtividade: "", localImovel: "", tipoDireito: "", documentacao: "", website: ""
};
const temas: Record<Area, string[]> = {
  PREVIDENCIARIO: ["Benefício por incapacidade", "BPC/LOAS", "Aposentadoria", "Salário-maternidade", "Pensão por morte", "Outro benefício"],
  IMOBILIARIO_SPU: ["Regularização perante a SPU", "Terreno de marinha", "Registro / documentação de imóvel", "Compra e venda / contrato", "Outra questão imobiliária"],
  OUTROS: ["Consulta jurídica", "Análise de documentos", "Outra demanda"]
};
export default function AtendimentoPage() {
  const [campos, setCampos] = useState<Campos>(inicial);
  const [documentos, setDocumentos] = useState<File[]>([]);
  const [aceite, setAceite] = useState(false);
  const [visita, setVisita] = useState<CalendarSchedulerValue | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState<{ protocolo: string; link: string } | null>(null);
  const atualizar = (chave: keyof Campos, valor: string) => setCampos(v => ({ ...v, [chave]: valor }));
  const mudarArea = (area: Area) => { setCampos(v => ({ ...v, area, assunto: "" })); setVisita(null); };

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErro("");
    if (documentos.length > 3 || documentos.some(d => d.size > 8 * 1024 * 1024 || d.size === 0)) {
      setErro("Envie no máximo 3 arquivos, cada um com até 8 MB."); return;
    }
    const querVisita = !!visita && aceitaVisita(campos.area);
    const erroVisita = querVisita ? erroDisponibilidade(visita!, campos.area) : "";
    if (erroVisita) {
      setErro(`Visita ao escritório: ${erroVisita}`); return;
    }
    setEnviando(true);
    try {
      const detalhes = campos.area === "PREVIDENCIARIO"
        ? { ocupacao: campos.ocupacao, situacaoInss: campos.situacaoInss, exerceAtividade: campos.exerceAtividade }
        : campos.area === "IMOBILIARIO_SPU"
          ? { localImovel: campos.localImovel, tipoDireito: campos.tipoDireito, documentacao: campos.documentacao }
          : {};
      const dados = {
        nome: campos.nome, telefone: campos.telefone, email: campos.email, cidade: campos.cidade,
        area: campos.area, assunto: campos.assunto, descricao: campos.descricao, detalhes, disponibilidade: querVisita ? visita : null,
        aceitoPrivacidade: aceite, website: campos.website
      };
      const form = new FormData(); form.append("dados", JSON.stringify(dados));
      documentos.forEach(doc => form.append("documentos", doc));
      const res = await fetch("/api/atendimentos", { method: "POST", body: form });
      const resultado = await res.json();
      if (!res.ok) throw new Error(resultado.erro || "Não foi possível enviar.");
      setSucesso(resultado);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível enviar."); }
    finally { setEnviando(false); }
  }
  if (sucesso) return <section className="container narrow section"><div className="panel sucesso">
    <div className="sucesso-icone">✓</div><h1>Solicitação recebida!</h1><p>Seu pré-atendimento foi registrado. Guarde o protocolo e, principalmente, o link privado de acompanhamento.</p>
    <div className="protocolo"><small>PROTOCOLO</small><strong>{sucesso.protocolo}</strong></div>
    <Link className="btn btn-primary" href={sucesso.link}>Acompanhar meu atendimento →</Link>
    <p className="alerta"><strong>Importante:</strong> o link é pessoal. Não compartilhe com terceiros. O envio não significa aceitação do caso ou contratação do escritório.</p>
  </div></section>;
  return <section className="container section"><div className="section-heading"><span className="kicker kicker-dark">PASSO INICIAL</span><h1>Solicitar pré-atendimento</h1><p>Preencha somente as informações necessárias para que possamos entender a demanda. Campos com * são obrigatórios.</p></div>
    <div className="form-wrapper"><form onSubmit={enviar} className="panel form-panel">
      <div className="form-section"><div className="secao-numero">01</div><div><h2>Seus dados</h2><p className="muted">Como nossa equipe pode identificar e contatar você.</p></div></div>
      <div className="form-grid"><label>Nome completo *<input required maxLength={160} minLength={3} value={campos.nome} onChange={e=>atualizar("nome",e.target.value)} autoComplete="name" /></label>
        <label>Telefone / WhatsApp *<input required maxLength={25} placeholder="(88) 99999-9999" value={campos.telefone} onChange={e=>atualizar("telefone",e.target.value)} autoComplete="tel" /></label>
        <label>E-mail (opcional)<input type="email" maxLength={250} value={campos.email} onChange={e=>atualizar("email",e.target.value)} autoComplete="email" /></label>
        <label>Cidade / UF *<input required maxLength={160} placeholder="Ex.: Camocim / CE" value={campos.cidade} onChange={e=>atualizar("cidade",e.target.value)} /></label></div>
      <div className="form-section"><div className="secao-numero">02</div><div><h2>Sobre seu caso</h2><p className="muted">Selecione a área e responda às perguntas correspondentes.</p></div></div>
      <label>Área jurídica *<SelectIcone value={campos.area} onChange={v=>mudarArea(v as Area)} opcoes={Object.entries(AREAS).map(([chave, nome])=>({label:nome,value:chave,icon:chave==="PREVIDENCIARIO"?<LandmarkIcon/>:chave==="IMOBILIARIO_SPU"?<HomeIcon/>:<ScaleIcon/>}))} /></label>
      <label>Assunto principal *<SelectIcone required icon={<TagIcon/>} placeholder="Selecione o assunto" value={campos.assunto} onChange={v=>atualizar("assunto",v)} opcoes={temas[campos.area].map(t=>({label:t,value:t}))} /></label>
      {campos.area === "PREVIDENCIARIO" && <div className="campos-especificos"><h3>Informações previdenciárias</h3>
        <label>Qual sua ocupação ou profissão habitual? *<input required maxLength={500} value={campos.ocupacao} onChange={e=>atualizar("ocupacao",e.target.value)} placeholder="Ex.: agricultor, pedreiro, professora" /></label>
        <label>Qual é a situação atual junto ao INSS? *<SelectIcone required icon={<ActivityIcon/>} value={campos.situacaoInss} onChange={v=>atualizar("situacaoInss",v)} opcoes={[{label:"Não fiz requerimento",value:"Não fiz requerimento"},{label:"Requerimento em análise",value:"Requerimento em análise"},{label:"Pedido indeferido",value:"Pedido indeferido"},{label:"Benefício cessado",value:"Benefício cessado"},{label:"Já recebo um benefício",value:"Já recebo um benefício"},{label:"Não sei informar",value:"Não sei informar"}]} /></label>
        <label>Está exercendo atividade atualmente?<SelectIcone icon={<BriefcaseIcon/>} value={campos.exerceAtividade} onChange={v=>atualizar("exerceAtividade",v)} opcoes={[{label:"Prefiro não informar agora",value:""},{label:"Sim",value:"Sim"},{label:"Não",value:"Não"}]} /></label>
      </div>}
      {campos.area === "IMOBILIARIO_SPU" && <div className="campos-especificos"><h3>Informações sobre o imóvel</h3>
        <label>Localização do imóvel *<input required maxLength={500} value={campos.localImovel} onChange={e=>atualizar("localImovel",e.target.value)} placeholder="Bairro, localidade e município, sem precisar informar número" /></label>
        <label>Qual é sua relação com o imóvel?<SelectIcone icon={<UserIcon/>} placeholder="Selecione (se souber)" value={campos.tipoDireito} onChange={v=>atualizar("tipoDireito",v)} opcoes={[{label:"Proprietário",value:"Proprietário"},{label:"Possuidor / ocupante",value:"Possuidor / ocupante"},{label:"Comprador",value:"Comprador"},{label:"Herdeiro",value:"Herdeiro"},{label:"Outro",value:"Outro"}]} /></label>
        <label>Que documentos você possui?<SelectIcone icon={<FileTextIcon/>} placeholder="Selecione (se souber)" value={campos.documentacao} onChange={v=>atualizar("documentacao",v)} opcoes={[{label:"Escritura / matrícula",value:"Escritura / matrícula"},{label:"Contrato particular",value:"Contrato particular"},{label:"Documentos da SPU",value:"Documentos da SPU"},{label:"Ainda não tenho documentos",value:"Ainda não tenho documentos"},{label:"Outros documentos",value:"Outros documentos"}]} /></label>
      </div>}
      <label>Conte resumidamente o que aconteceu *<textarea required minLength={20} maxLength={4000} rows={6} value={campos.descricao} onChange={e=>atualizar("descricao",e.target.value)} placeholder="Descreva os fatos principais e o que espera esclarecer ou resolver. Evite informar dados sensíveis desnecessários." /><small className="contador">{campos.descricao.length}/4000 caracteres</small></label>
      <div className="form-section"><div className="secao-numero">03</div><div><h2>Documentos disponíveis</h2><p className="muted">Opcional nesta etapa. Se não tiver nenhum documento agora, pode prosseguir.</p></div></div>
      <FileUploadCard arquivos={documentos} onChange={setDocumentos} max={3} maxMb={8} accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" />
      {aceitaVisita(campos.area) && <><div className="form-section"><div className="secao-numero">04</div><div><h2>Visita ao escritório</h2><p className="muted">Opcional. Clique em "Selecionar período" para escolher os dias em que pode vir ao escritório e em "Selecionar horário" para escolher a hora. Só aparecem os horários do setor escolhido. A equipe escolherá uma data dentro desse período. Horário do setor {AREAS[campos.area]}: {descricaoHorario(campos.area)}.</p></div></div>
      <CalendarScheduler key={campos.area} mode="range" title={`Visita — ${AREAS[campos.area]}`} timeSlots={horariosPorTurno(campos.area)}
        disabled={[{ before: new Date(`${hojeFortaleza(1)}T00:00:00`) }, { after: new Date(`${hojeFortaleza(MAX_DIAS_PERIODO + 60)}T00:00:00`) }, { dayOfWeek: [0, 1, 2, 3, 4, 5, 6].filter(d => !(DIAS_ATENDIMENTO as readonly number[]).includes(d)) }]}
        onConfirm={setVisita} /></>}
      <div className="privacidade-check"><input type="checkbox" id="aceite" checked={aceite} onChange={e=>setAceite(e.target.checked)} required /><label htmlFor="aceite">Declaro que li o <Link href="/privacidade" target="_blank" rel="noopener noreferrer">aviso de privacidade</Link> e estou ciente do tratamento dos dados enviados para fins de pré-atendimento. *</label></div>
      <input className="campo-oculto" aria-hidden="true" tabIndex={-1} autoComplete="off" value={campos.website} onChange={e=>atualizar("website",e.target.value)} />
      {erro && <div className="alerta erro" role="alert">{erro}</div>}
      <button className="btn btn-primary btn-enviar" type="submit" disabled={enviando}>{enviando ? "Enviando..." : "Enviar solicitação →"}</button>
      <p className="form-rodape">Ao enviar, você solicita uma avaliação de encaminhamento. O escritório poderá entrar em contato para pedir informações complementares.</p>
    </form></div>
  </section>;
}
