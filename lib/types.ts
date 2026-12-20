export const AREAS = {
  PREVIDENCIARIO: "Direito Previdenciário",
  IMOBILIARIO_SPU: "Direito Imobiliário / SPU",
  OUTROS: "Outras demandas"
} as const;
export const SITUACOES = {
  NOVO: "Recebido",
  AGUARDANDO_DOCUMENTOS: "Aguardando documentos",
  EM_ANALISE: "Em análise preliminar",
  AGENDAMENTO: "Encaminhado para agendamento",
  CONCLUIDO: "Pré-atendimento concluído"
} as const;
export type Area = keyof typeof AREAS;
export type Situacao = keyof typeof SITUACOES;
export type Perfil = "ADMIN" | "ADVOGADO" | "ATENDIMENTO";
export interface Colaborador { id: string; nome: string; email: string; perfil: Perfil; }
export interface Atendimento {
  id: string; protocolo: string; nome: string; telefone: string; email: string | null;
  cidade: string; area: Area; assunto: string; descricao: string;
  detalhes: Record<string, unknown>; situacao: Situacao;
  responsavel_id: string | null; responsavel_nome?: string | null;
  disponibilidade: Disponibilidade | null; horario_confirmado: string | null;
  criado_em: Date; atualizado_em: Date;
}
export interface Disponibilidade { inicio: string; fim: string; hora: string; }
export interface Documento { id: string; nome_original: string; tipo_mime: string; tamanho: number; criado_em: Date; }
export interface Historico { id: string; acao: string; observacao: string | null; criado_em: Date; colaborador_nome: string | null; }
// Atendimento presencial por setor (America/Fortaleza). Turnos [início, fim): o último horário é 30 min antes do fim.
export const DIAS_ATENDIMENTO = [1, 2, 3, 4, 5] as const; // segunda a sexta
export const INTERVALO_MIN = 30;
export const HORARIOS_POR_AREA: Partial<Record<Area, Record<string, [string, string]>>> = {
  PREVIDENCIARIO: { "Manhã": ["08:00", "11:00"], "Tarde": ["15:00", "18:00"] },
  IMOBILIARIO_SPU: { "Manhã": ["08:00", "11:00"], "Tarde": ["14:30", "18:00"] },
};
export const aceitaVisita = (area: Area) => !!HORARIOS_POR_AREA[area];
export function descricaoHorario(area: Area): string {
  const turnos = HORARIOS_POR_AREA[area];
  return turnos ? `segunda a sexta, ${Object.values(turnos).map(([i, f]) => `${i} às ${f}`).join(" e ")}` : "";
}
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** Horários de início por turno do setor, ex.: { "Manhã": ["08:00","08:30",...], "Tarde": [...] }. */
export function horariosPorTurno(area: Area): Record<string, string[]> {
  return Object.fromEntries(Object.entries(HORARIOS_POR_AREA[area] || {}).map(([turno, [i, f]]) => {
    const lista: string[] = [];
    for (let m = minutos(i); m < minutos(f); m += INTERVALO_MIN) lista.push(hhmm(m));
    return [turno, lista];
  }));
}
export const horariosDoDia = (area: Area) => Object.values(horariosPorTurno(area)).flat();
export function formatarHorario(valor: string): string {
  return new Date(`${valor}:00-03:00`).toLocaleString("pt-BR", { timeZone: "America/Fortaleza", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export const MAX_DIAS_PERIODO = 30;
export const hojeFortaleza = (deslocDias = 0) => new Date(Date.now() + deslocDias * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Fortaleza" });
/** Dias de atendimento do escritório entre inicio e fim (inclusive), formato AAAA-MM-DD. */
export function diasDeAtendimento(inicio: string, fim: string): string[] {
  const dias: string[] = [];
  const d = new Date(`${inicio}T00:00:00Z`), f = new Date(`${fim}T00:00:00Z`);
  if (isNaN(+d) || isNaN(+f)) return dias;
  for (let i = 0; d <= f && i <= MAX_DIAS_PERIODO; i++, d.setUTCDate(d.getUTCDate() + 1))
    if ((DIAS_ATENDIMENTO as readonly number[]).includes(d.getUTCDay())) dias.push(d.toISOString().slice(0, 10));
  return dias;
}
/** Retorna mensagem de erro, ou "" se o período for válido. */
export function erroDisponibilidade(v: Disponibilidade, area: Area, hoje = hojeFortaleza()): string {
  if (!aceitaVisita(area)) return "Este setor não agenda visitas pelo formulário.";
  const data = /^\d{4}-\d{2}-\d{2}$/;
  if (!data.test(v.inicio) || !data.test(v.fim)) return "Informe as datas do período.";
  if (new Date(`${v.inicio}T00:00:00Z`).toISOString().slice(0, 10) !== v.inicio || new Date(`${v.fim}T00:00:00Z`).toISOString().slice(0, 10) !== v.fim) return "Data inválida.";
  if (v.inicio <= hoje) return "O período deve começar a partir de amanhã.";
  if (v.fim < v.inicio) return "A data final deve ser igual ou posterior à inicial.";
  if ((+new Date(v.fim) - +new Date(v.inicio)) / 864e5 > MAX_DIAS_PERIODO) return `O período pode ter no máximo ${MAX_DIAS_PERIODO} dias.`;
  if (!horariosDoDia(area).includes(v.hora)) return `Escolha um horário de atendimento do setor (${descricaoHorario(area)}).`;
  if (!diasDeAtendimento(v.inicio, v.fim).length) return "O período precisa incluir um dia útil (segunda a sexta).";
  return "";
}
export function formatarData(dia: string): string {
  return new Date(`${dia}T12:00:00-03:00`).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza", weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
}
export const descreverDisponibilidade = (v: Disponibilidade) => `de ${formatarData(v.inicio)} a ${formatarData(v.fim)}, às ${v.hora}`;
