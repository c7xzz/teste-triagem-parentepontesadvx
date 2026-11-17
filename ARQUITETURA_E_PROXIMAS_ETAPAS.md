# Plano de implementação — Pré-atendimento PPAdv

## Objetivo

Receber solicitações remotamente, evitar deslocamentos iniciais desnecessários e oferecer à equipe um fluxo rastreável para conferir informações, documentos e encaminhamentos. A análise jurídica permanece com os profissionais habilitados.

## Públicos

**Cliente:** acessa o link por celular ou computador, escolhe a área, preenche o formulário e recebe protocolo + link confidencial. Não cria usuário nesta etapa.

**Colaboradores:** fazem login em `/admin`, consultam novas solicitações, visualizam anexos, atribuem responsáveis, atualizam a situação e escrevem observações internas.

## Fluxo e estados

```text
Link público → identificação → área e perguntas específicas → anexos → enviar
     ↓
Banco PostgreSQL + armazenamento privado → protocolo e token de acompanhamento
     ↓
Painel do escritório (acesso autenticado)
     ├── Recebido
     ├── Aguardando documentos
     ├── Em análise preliminar
     ├── Encaminhado para agendamento
     └── Pré-atendimento concluído
```

A mudança de etapa é registrada no histórico do atendimento. O cliente consulta **apenas** protocolo, etapa e datas pelo link privado. As observações internas ficam restritas à equipe.

## Regras iniciais

- Triagem **Previdenciária**: assunto, ocupação e situação com o INSS, atividade exercida e relato.
- Triagem **Imobiliária/SPU**: assunto, localização aproximada, relação com o imóvel, tipo de documentação e relato.
- **Outras demandas**: assunto e relato.
- Documentos: opcional, até 3 arquivos PDF ou imagem, 8 MB cada.
- Dados pessoais básicos: nome, telefone, e-mail opcional e município/UF. CPF deliberadamente não foi incluído no primeiro formulário para reduzir a coleta desnecessária.
- Análise humana obrigatória. Não emitir parecer ou promessa de resultado automático.

## Arquitetura técnica

- Interface e rotas de servidor: Next.js 16, React 19, TypeScript.
- Banco: PostgreSQL com comandos SQL parametrizados via `pg`.
- Arquivos: diretório privado e persistente; download apenas por API autenticada.
- Senhas: derivação `scrypt`, salt individual. Sessões: token criptográfico no navegador, hash no banco, validade 8 horas.
- Link do cliente: token aleatório de 256 bits, hash no banco; não revela narrativa, documentos nem dados de contato.
- Operação: manter HTTPS, backups, logs adequados, controles de acesso e tratamento documental conforme a LGPD e sigilo profissional.

## Próxima versão sugerida

1. Cadastro das modalidades de triagem por painel, sem editar o código; regras condicionais mais detalhadas para BPC/LOAS, incapacidade, aposentadoria, SPU e contratos.
2. Solicitação e reenvio de documentos complementares pelo cliente sem expor a área administrativa.
3. E-mail/WhatsApp automatizado apenas mediante configuração e integração autorizada; agendamento com calendário.
4. Permissões efetivamente distintas para advogados, recepção e administração; auditoria de downloads e autenticação multifator.
5. Relatórios gerenciais, exportação da ficha, fluxos de prazo/pendências e eventual integração com gestão processual.

## Critérios de aceite do MVP

- Um cliente consegue registrar uma solicitação fictícia pelo celular.
- Os documentos válidos são aceitos e formatos não previstos são rejeitados.
- Um usuário não autenticado não consegue baixar documentos ou abrir o painel.
- O protocolo e link de acompanhamento mostram a etapa atual, sem detalhes sigilosos.
- O responsável e a etapa podem ser alterados, preservando histórico e notas internas.
- O escritório consegue localizar solicitações pelo nome ou protocolo.

**Situação em 16/11/2026:** fontes produzidas e verificadas sintaticamente; dependências não foram instaladas neste ambiente, portanto build e ensaio ponta a ponta ainda não foram realizados. Não usar com dados de clientes reais antes de validações técnicas, operacionais e de privacidade.
