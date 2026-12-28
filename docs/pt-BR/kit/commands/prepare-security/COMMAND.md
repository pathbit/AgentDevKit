---
description: Prepara scanners locais e bases públicas para a análise offline.
language: pt-BR
---

# Preparar segurança

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: projeto e ecossistemas de dependências, como `npm` ou `Go`.
Confira Node.js 24+ e os
[pré-requisitos](../../scripts/prepare-tools/README.md).

Use [run-script](../../skills/project/run-script/SKILL.md):

```console
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs setup security
node .pbai4devs/scripts/audit-security/SCRIPT.mjs update-data --ecosystems npm,Go
node .pbai4devs/scripts/audit-security/SCRIPT.mjs check
```

Escolha somente os ecossistemas presentes; não baixe bases por suposição.
A atualização usa downloads públicos, sem enviar fontes ou inventários.
Saída: ferramentas e bases preparadas, versões e pendências. Não inicia
servidores nem faz testes de segurança da aplicação.

[reading-en]: ../../../../../.pbai4devs/commands/prepare-security/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/prepare-security/COMMAND.md
