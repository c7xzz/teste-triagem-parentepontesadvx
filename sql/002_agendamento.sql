-- Horários no formato local de Fortaleza "AAAA-MM-DDTHH:MM" (sem horário de verão), ordenáveis como texto.
ALTER TABLE atendimentos ADD COLUMN IF NOT EXISTS horarios_preferidos JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE atendimentos ADD COLUMN IF NOT EXISTS horario_confirmado VARCHAR(16);
CREATE INDEX IF NOT EXISTS idx_atendimentos_horario_confirmado ON atendimentos(horario_confirmado) WHERE horario_confirmado IS NOT NULL;
