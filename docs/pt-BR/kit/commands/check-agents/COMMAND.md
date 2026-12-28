---
description: Confere a estrutura, os testes e as ferramentas locais dos agentes.
language: pt-BR
---

# Verificar agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Pré-requisito: Node.js 24+. Na raiz do projeto, rode nesta ordem:

```console
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs check base
```

O primeiro script confere o catálogo, os [recursos][recursos] e os apontamentos
do manifesto atual. Ao adicionar YAML nativo de cliente, passe primeiro pela
CLI no fluxo [sync](../sync/COMMAND.md) para incorporá-lo. Use o
mesmo fluxo para corrigir divergências. O segundo verifica as
[ferramentas existentes][tools].
Com suítes em `scripts/<nome>/tests/`, rode também a [infraestrutura][infra]:
`node .pbai4devs/scripts/test-infrastructure/SCRIPT.mjs`.
Ao alterar catálogo, instalação ou sincronização, rode também
`node .pbai4devs/scripts/test-maturity/SCRIPT.mjs run`.

Retorne o resultado por etapa e as evidências em `.agent-tests/`. Em
`partial`, informe o caso, seu motivo e em qual ambiente a prova deve rodar.
Provas web usam [test-browser](../test-browser/COMMAND.md).

[recursos]: ../../scripts/check-resources/README.md
[infra]: ../../scripts/README.md#script-de-infraestrutura
[tools]: ../../scripts/prepare-tools/README.md

[reading-en]: ../../../../../.pbai4devs/commands/check-agents/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/check-agents/COMMAND.md
