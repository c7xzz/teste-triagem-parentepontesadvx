BEGIN;
CREATE TABLE IF NOT EXISTS colaboradores (
  id UUID PRIMARY KEY,
  nome VARCHAR(160) NOT NULL,
  email VARCHAR(250) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  perfil VARCHAR(20) NOT NULL DEFAULT 'ATENDIMENTO' CHECK (perfil IN ('ADMIN','ADVOGADO','ATENDIMENTO')),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessoes (
  token_hash CHAR(64) PRIMARY KEY,
  colaborador_id UUID NOT NULL REFERENCES colaboradores(id) ON DELETE CASCADE,
  expira_em TIMESTAMPTZ NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessoes_expira ON sessoes(expira_em);
CREATE TABLE IF NOT EXISTS tentativas_login (
  email VARCHAR(250) PRIMARY KEY,
  tentativas INT NOT NULL DEFAULT 0,
  bloqueado_ate TIMESTAMPTZ,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS atendimentos (
  id UUID PRIMARY KEY,
  protocolo VARCHAR(32) NOT NULL UNIQUE,
  token_acompanhamento_hash CHAR(64) NOT NULL UNIQUE,
  nome VARCHAR(160) NOT NULL,
  telefone VARCHAR(25) NOT NULL,
  email VARCHAR(250),
  cidade VARCHAR(160) NOT NULL,
  area VARCHAR(24) NOT NULL CHECK (area IN ('PREVIDENCIARIO','IMOBILIARIO_SPU','OUTROS')),
  assunto VARCHAR(100) NOT NULL,
  descricao TEXT NOT NULL,
  detalhes JSONB NOT NULL DEFAULT '{}'::jsonb,
  situacao VARCHAR(28) NOT NULL DEFAULT 'NOVO' CHECK (situacao IN ('NOVO','AGUARDANDO_DOCUMENTOS','EM_ANALISE','AGENDAMENTO','CONCLUIDO')),
  responsavel_id UUID REFERENCES colaboradores(id) ON DELETE SET NULL,
  aviso_versao VARCHAR(20) NOT NULL,
  aceito_em TIMESTAMPTZ NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_atendimentos_situacao_criado ON atendimentos(situacao, criado_em DESC);
CREATE INDEX IF NOT EXISTS idx_atendimentos_criado ON atendimentos(criado_em DESC);
CREATE TABLE IF NOT EXISTS documentos (
  id UUID PRIMARY KEY,
  atendimento_id UUID NOT NULL REFERENCES atendimentos(id) ON DELETE CASCADE,
  nome_original VARCHAR(250) NOT NULL,
  nome_armazenado VARCHAR(100) NOT NULL,
  tipo_mime VARCHAR(100) NOT NULL,
  tamanho INT NOT NULL CHECK (tamanho > 0),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_documentos_atendimento ON documentos(atendimento_id);
CREATE TABLE IF NOT EXISTS historico (
  id UUID PRIMARY KEY,
  atendimento_id UUID NOT NULL REFERENCES atendimentos(id) ON DELETE CASCADE,
  colaborador_id UUID REFERENCES colaboradores(id) ON DELETE SET NULL,
  acao VARCHAR(50) NOT NULL,
  observacao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_historico_atendimento ON historico(atendimento_id, criado_em DESC);
COMMIT;
