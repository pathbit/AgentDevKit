---
description: Atualiza ou confere os apontamentos compartilhados dos agentes.
language: pt-BR
---

# Sincronizar

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: `sync` da CLI usa as fontes locais e não implica `--force`;
`update` usa as fontes da versão do pacote executado. Pré-requisito: Node.js 24+.

Siga [sync-agents](../../skills/project/sync-agents/SKILL.md):
revise o plano da CLI, aplique e confira. A reconstrução repara
apontamentos e remove saídas obsoletas cuja propriedade do kit foi comprovada.
Recursos adicionais, configurações, pastas e links humanos são preservados,
inclusive em colisões de nomes. O backup local não substitui o histórico Git.
Após reparar, execute também `--check`. Se a CLI não estiver no PATH, use a
versão indicada em `.pbai4devs/state/agentdevkit.json`. Acrescente
`sync --dry-run`, `sync` ou `sync --check` ao comando abaixo.

```sh
npx --yes --ignore-scripts --package=@pathbit/agentdevkit@VERSAO agentdevkit
```

O script direto usa o manifesto existente e não inclui automaticamente novos
YAMLs nativos. Respeite os clientes selecionados. Para mudar a seleção salva,
use `agentdevkit agents <lista>`; sincronizar não ativa todos os clientes.

Saída: apontamentos atualizados ou divergências encontradas. Templates,
scripts, ferramentas, estado, testes, documentos e guias ficam fora dos espelhos.

## Migrar comandos do Copilot

O formato legado `format|.github|commands|prompt` (`formato|...` em um
manifesto de uma versão anterior) gera skills de comando acionadas manualmente
em `.github/skills/<nome>/SKILL.md`. Em um manifesto mantido pelo projeto,
substitua esse formato por `format|.github|commands|command-skill`.

Se a sincronização recusar um mapeamento explícito `native|.github/prompts/...`
(`nativo|...` em um manifesto de uma versão anterior), confira a que comando ele
aponta. Mantenha a fonte do comando em
`.pbai4devs/commands/`, use o formato `command-skill` e retire do manifesto
somente a linha de mapeamento substituída.

Antes de aplicar, confira `preserved` na saída de `sync --dry-run --json`.
Prompts próprios ou editados permanecem no projeto e podem manter visível o
aviso de migração do VS Code. Confira os caminhos indicados antes de movê-los.
Após aplicar, execute `sync --check` e invoque o comando no Copilot com o
projeto aberto.

[reading-en]: ../../../../../.pbai4devs/commands/sync/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/sync/COMMAND.md
