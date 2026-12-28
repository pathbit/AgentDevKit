---
name: configure-project
description: Organiza a preparação do produto e, após as aprovações, comprova a configuração técnica.
language: pt-BR
---

# Configurar projeto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Inspecione somente este repositório. Para rodar ou reparar projeto existente,
use `prepare-dev`. Se o objetivo é entender e documentar o sistema em uso,
use [document-legacy](../document-legacy/SKILL.md).
Enquanto o usuário configurar só os agentes, mantenha modelos
em `.pbai4devs/templates/`. Ao configurar o kit, use os clientes do pedido ou
do estado. Se faltar seleção, pergunte e aplique `--agents` ou `agents`
pela CLI. Sem resposta disponível, mantenha a seleção salva ou `none`.
No primeiro uso, `--purpose` é opcional e só muda o próximo passo que a CLI
indica.
Confira Node e npm e prepare somente as ferramentas necessárias à tarefa.

## Preparar o produto

Faça o inventário com `update-documentation`. Quando o produto começar,
reaproveite decisões e documentos. Crie ou retome
`.pbai4devs/state/configuration/STATE.md` pelo modelo e combine onde ficam
PRD, UX/UI, design, roadmap, releases, specs, tarefas e documentos de apoio.
Uma instalação atualizada de uma versão anterior continua usando
`.pbai4devs/state/configuracao/ESTADO.md` quando esse arquivo existe, com os
nomes de chaves e os valores que ele já usa; nunca crie os dois arquivos.
Evolua READMEs pelos [modelos da fase](../../../templates/README.md).
Registre provas da preparação e encaminhe a primeira etapa pendente com
`next-steps`. A escolha da stack acontece no design.

## Configurar a tecnologia

Exija PRD, design, spec e plano aprovados. UX/UI exige aprovação ou justificativa
de não aplicação aprovada. Preserve aprovações existentes e siga o plano.
Decisões materiais faltantes voltam ao design.

- Use [diagnose](../../../commands/diagnose/COMMAND.md).
  Se a consulta ao Docker falhar, relate **não verificado**. Sem rede permitida
  e sem contexto Docker comprovadamente local, use `--no-docker-probe`.
  Complete lacunas com as perguntas do [modelo de ambiente][ambiente].
- Prepare ferramentas compatíveis com SO e arquitetura via `prepare-tools`.
  Reutilize instalações, stack e lockfiles. Aplique a [estrutura obrigatória][estrutura]
  para Makefile, Compose, dockerignore, serviços, healthchecks, portas e volumes.
  Preserve ou configure o `.editorconfig` exigido pela estrutura. Configure
  VS Code quando adotado e complete o ignore com padrões da stack. Confira
  que fontes, scripts, testes e fixtures sejam versionáveis.
- Documente versões, estrutura, comandos e origem do template ou init.
  Verifique runtime, Compose, saúde da infraestrutura e
  `inspect-project --check` com `verify-work`. Registre
  `technical_setup: done` só com prova das dependências e serviços
  obrigatórios. Antes disso, mantenha o código da aplicação fora da etapa.
  Se já houver aplicação, prove o fluxo real. Se ainda não houver, mantenha
  build, saúde e fluxo dela pendentes.

Após mudanças técnicas, conclua `review-delivery`. Sincronize e confira
`--check` somente quando recursos agênticos mudarem.

[ambiente]: ../../../templates/local-environment/TEMPLATE.md
[estrutura]: ../../../rules/local-environment/RULE.md

[reading-en]: ../../../../../../.pbai4devs/skills/project/configure-project/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/configure-project/SKILL.md
