# Parente Ponte — Pré-atendimento jurídico (MVP v0.1)

Aplicação web responsiva para receber solicitações de clientes sem deslocamento inicial, organizar documentos e distribuir as demandas para colaboradores do escritório.

## O que funciona nesta versão

- Página inicial personalizada com acesso por link.
- Formulário de dados de contato e relato, com campos específicos para **Direito Previdenciário**, **Direito Imobiliário / SPU** e outras demandas.
- Anexos opcionais: até **3 arquivos**, **8 MB por arquivo**, formatos PDF, JPG, PNG e WEBP. O servidor verifica a assinatura básica do arquivo, não apenas sua extensão.
- Gravação em PostgreSQL, arquivos guardados fora de `public/`, com nomes aleatórios; documentos recuperados somente após login.
- Protocolo e link privado com token aleatório, guardado como hash, para o cliente acompanhar a *etapa* do atendimento (sem exibir dados sensíveis).
- Área administrativa com login individual, senha derivada com `scrypt`, sessão revogável em cookie `HttpOnly`, expiração de 8 horas e bloqueio por tentativas de senha.
- Dashboard, busca por cliente ou protocolo, filtro por status, detalhes do atendimento, download autenticado, responsável e notas internas no histórico.
- Esquema inicial de perfis `ADMIN`, `ADVOGADO` e `ATENDIMENTO`; os usuários de equipe podem ser criados via comando. **Os perfis ainda não têm permissões diferenciadas** nesta versão.

## Requisitos

- Node.js 22.16+ (recomenda-se versão 24 LTS), npm e PostgreSQL 17.
- Alternativa para o banco local: Docker + Docker Compose.
- Um servidor com disco persistente para os anexos. **Não publique em plataformas com disco temporário (como funções serverless) usando o armazenamento de arquivos atual.**

## Instalação local, passo a passo

```bash
# 1. Descompacte o projeto e acesse sua pasta.
cd ppadv-pre-atendimento

# 2. Prepare as configurações.
cp .env.example .env.local
# No Windows, use: copy .env.example .env.local
# Altere a senha do PostgreSQL em .env.local e em docker-compose.yml.

# 3. Suba o banco com Docker (ou aponte DATABASE_URL para PostgreSQL já existente).
docker compose up -d

# 4. Instale as dependências.
npm install

# 5. Crie as tabelas e o primeiro usuário.
npm run db:init
# Edite ADMIN_SEED_EMAIL e ADMIN_SEED_PASSWORD em .env.local.
npm run db:admin
# Remova ADMIN_SEED_PASSWORD do arquivo depois do comando.

# 6. Abra o aplicativo localmente.
npm run dev
```

Endereços locais:
- Cliente: http://localhost:3000
- Formulário: http://localhost:3000/atendimento
- Painel da equipe: http://localhost:3000/admin/login

Teste recomendado: preencha uma solicitação fictícia, verifique se o protocolo aparece e se o painel permite abri-la, baixar anexos e alterar sua etapa. Em seguida, confira o link de acompanhamento.

### Criar outro colaborador

Adicione temporariamente ao `.env.local`:

```ini
STAFF_NAME=Nome do Advogado
STAFF_EMAIL=advogado@exemplo.com
STAFF_PASSWORD=uma-senha-aleatoria-com-mais-de-14-caracteres
STAFF_ROLE=ADVOGADO
```

Execute `npm run db:usuario` e apague a senha do arquivo. O papel `ATENDIMENTO` também é aceito. O comando `db:admin` atualiza a senha do administrador se executado novamente.

## Estrutura do projeto

```text
app/
  page.tsx                         Página inicial
  atendimento/page.tsx             Formulário público
  acompanhar/[token]/page.tsx      Status privado do cliente
  admin/login/page.tsx             Login da equipe
  admin/page.tsx                   Painel e filtros
  admin/atendimentos/[id]/         Detalhe, documentos e atualização
  api/atendimentos/route.ts        Recepção de solicitações e anexos
  api/admin/                      Login, logout, atualização e download
  privacidade/page.tsx             Aviso preliminar a revisar
lib/                               Autenticação, banco, validação, tipos e arquivos
sql/001_init.sql                   Estrutura PostgreSQL
scripts/                            Inicialização do banco e criação de usuários
storage/private/                   Arquivos não públicos (criado sob demanda)
```

## Configurações

- `DATABASE_URL`: conexão PostgreSQL, por exemplo `postgresql://usuario:senha@localhost:5432/banco`.
- `APP_ORIGIN`: origem completa e **exata** (ex.: `https://atendimento.seudominio.com.br`), usada para validar o `Origin` das requisições de alteração. Precisa ser HTTPS na internet.
- `PRIVATE_STORAGE_DIR`: caminho de diretório privado e persistente. Em produção, use caminho absoluto, permissões restritas e backup adequado.
- `ADMIN_SEED_EMAIL` e `ADMIN_SEED_PASSWORD`: usados apenas ao criar/alterar administrador.

## Limitações importantes antes do uso com clientes reais

Esta é uma **primeira versão de desenvolvimento**, não uma implantação auditada. Antes de colocar em produção:

1. Revisar o aviso de privacidade de acordo com a LGPD, inclusive definição de base legal para cada finalidade, prazo de retenção, direitos dos titulares, destinatários e canais de contato. A caixa de ciência **não deve ser tratada como consentimento universal**.
2. Contratar hospedagem com HTTPS, backups automáticos **testados**, política de atualização, criptografia de disco e acesso operacional restrito. Persistir anexos fora de filesystem temporário.
3. Adicionar verificação antivírus de anexos, limites de envio no proxy, antispam/rate-limit por IP confiável e monitoramento/logs sem expor dados sensíveis.
4. Avaliar autenticação multifator para colaboradores, permissões diferenciadas por perfil, trilha completa de acesso aos arquivos e revogação de usuários.
5. Estabelecer política de exclusão/retenção, prevenção de duplicidade, recuperação de conta e fluxo de solicitações de documentos complementares.
6. Executar `npm run build`, `npm run typecheck`, testes de integração e revisão de segurança no ambiente de destino.
7. Não fazer uso de dados de clientes reais enquanto a proteção de dados e a infraestrutura não tiverem sido validadas.

**Não incluído neste MVP:** WhatsApp, envio de notificações, agendamento automático, geração com IA, atendimento em tempo real, cadastro de clientes com senha, pagamento, OCR e integração com sistemas processuais.

## Observações técnicas

- A aplicação usa Next.js (App Router), React, TypeScript, PostgreSQL e `pg`, com consultas parametrizadas. A versão usa SQL direto para manter a configuração inicial simples; um ORM pode ser introduzido no futuro.
- A biblioteca padrão do Node.js fornece geração de tokens aleatórios, `scrypt` e hashing SHA-256. Tokens de acompanhamento e de sessões não são armazenados em texto puro no banco.
- Os arquivos são forçados como download, com cabeçalho `nosniff` e acesso autenticado.
- O token do link de acompanhamento funciona como credencial: **quem possui o link pode visualizar a etapa e o protocolo**. Não inclua o link em mensagens públicas.
- O código não promete parecer jurídico automático. A triagem organiza informações para análise humana.
