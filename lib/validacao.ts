import { z } from "zod";
import { AREAS, SITUACOES, erroDisponibilidade } from "./types";
export const avisoVersao = "2026-11-v1";
export const formularioSchema = z.object({
  nome: z.string().trim().min(3).max(160),
  telefone: z.string().trim().min(8).max(25).regex(/^[+()\d\s-]+$/),
  email: z.union([z.email().max(250), z.literal("")]).optional().default(""),
  cidade: z.string().trim().min(2).max(160),
  area: z.enum(Object.keys(AREAS) as [keyof typeof AREAS, ...Array<keyof typeof AREAS>]),
  assunto: z.string().trim().min(2).max(100),
  descricao: z.string().trim().min(20).max(4000),
  detalhes: z.record(z.string(), z.string().trim().max(500)).default({}),
  disponibilidade: z.object({ inicio: z.string(), fim: z.string(), hora: z.string() }).nullable().default(null),
  aceitoPrivacidade: z.literal(true),
  website: z.string().max(0).optional().default("") // campo-armadilha para robôs
}).superRefine((v, ctx) => {
  if (v.disponibilidade && erroDisponibilidade(v.disponibilidade, v.area)) {
    ctx.addIssue({ code: "custom", path: ["disponibilidade"], message: erroDisponibilidade(v.disponibilidade, v.area) });
  }
  if (v.area === "PREVIDENCIARIO" && (!v.detalhes.ocupacao || !v.detalhes.situacaoInss)) {
    ctx.addIssue({ code: "custom", path: ["detalhes"], message: "Preencha ocupação e situação do INSS." });
  }
  if (v.area === "IMOBILIARIO_SPU" && !v.detalhes.localImovel) {
    ctx.addIssue({ code: "custom", path: ["detalhes"], message: "Informe a localização do imóvel." });
  }
});
export const mudancaSchema = z.object({
  situacao: z.enum(Object.keys(SITUACOES) as [keyof typeof SITUACOES, ...Array<keyof typeof SITUACOES>]),
  observacao: z.string().trim().max(2000).default(""),
  responsavelId: z.union([z.uuid(), z.literal("")]).default(""),
  // equipe pode registrar horário já passado; só o formato é exigido
  horarioConfirmado: z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/), z.literal("")]).default("")
});
