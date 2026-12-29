---
description: Identifica o ambiente local e a estrutura do projeto sem alterações.
language: pt-BR
---

# Diagnosticar

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: projeto atual. Com Node.js 24+ disponível, execute diretamente
[diagnose-environment](../../../../../.pbai4devs/scripts/diagnose-environment/)
e [inspect-project](../../../../../.pbai4devs/scripts/inspect-project/), sem
`--check`:

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs
node .pbai4devs/scripts/inspect-project/SCRIPT.mjs
```

Se rede não for permitida e o contexto Docker não estiver comprovado como
local, passe `--no-docker-probe` ao diagnóstico. Se falta runtime, informe
o pré-requisito. A consulta só inspeciona e não inicia a aplicação.
Interprete a disponibilidade informada; saída zero não aprova dependências
ausentes ou ferramentas ainda não verificadas.

Use `--no-docker-probe` para consultar os
[hooks do Claude Code](https://code.claude.com/docs/en/hooks) sem rede.
Em `claudeHooks`, `project` e `local` contam as ações reconhecidas por evento em
`.claude/settings.json` e `.claude/settings.local.json` separadamente.
`disabled` indica que aquele arquivo solicita `disableAllHooks`. Confira a
configuração da sessão em `/hooks` no Claude Code. O diagnóstico não combina
configurações, cadastra ou executa hooks nem exibe comandos ou argumentos.

`agents.markers` conta os arquivos Markdown diretamente em `.claude/agents`
com uma linha que começa pela chave `hooks` no cabeçalho de metadados.
A busca é textual e pode omitir outras formas de YAML. A leitura ignora links
e limita cada arquivo a 64 KiB e o diretório a 64 entradas. Se aparecer
`unverified`, revise localmente a origem e o motivo indicados. A contagem
pode ser parcial. Omita valores privados dos relatórios.

Saída: tipo de projeto, SO, ferramentas disponíveis e pendências. Resuma os
resultados; salve relatórios em `.agent-tests/` quando necessários. Use
[prepare-dev](../prepare-dev/COMMAND.md) se o pedido incluir reparo ou preparo.

[reading-en]: ../../../../../.pbai4devs/commands/diagnose/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/diagnose/COMMAND.md
