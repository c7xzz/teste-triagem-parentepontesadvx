-- Período em que o cliente pode ir ao escritório: {"inicio":"AAAA-MM-DD","fim":"AAAA-MM-DD","hora":"HH:MM"}.
-- A coluna horarios_preferidos (002) deixou de ser usada e foi mantida para não apagar dados.
ALTER TABLE atendimentos ADD COLUMN IF NOT EXISTS disponibilidade JSONB;
