---
description: Clientes suportados, o que cada um descobre sozinho e limites que mudam o resultado.
language: pt-BR
---

# Compatibilidade

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Os recursos ficam em `.pbai4devs`; cada cliente selecionado recebe arquivos
curtos que apontam para eles. O cliente só descobre sozinho o que está marcado
"sim"; nos demais casos, abra o arquivo em `.pbai4devs` pelo caminho.

| Cliente | ID (alias) | Pasta no projeto | Skills | Perfis | Comandos | Regras |
| --- | --- | --- | --- | --- | --- | --- |
| Codex | `codex` | `.agents/skills`, `.codex` | sim | não: subagente nativo é TOML | não | não |
| Claude | `claude` (`claude-code`) | `.claude` | sim | sim | sim | sim: `always_on`; `glob` exige `paths` em `claude.yaml` |
| Cursor | `cursor` | `.cursor` | sim | sim | sim | sim (`.mdc`) |
| Copilot | `copilot` (`vscode`) | `.github` | sim | sim (`.agent.md`) | sim, como skill de uso manual | sim: `always_on` e `glob` em `instructions/` |
| OpenCode V2 | `opencode` | `.opencode` | sim | sim | sim | não |
| Antigravity | `antigravity` | `.agents` | sim | sim | não | sim |
| ZCode | `zcode` | `.zcode` | sim | sim | sim | não |
| Kimi Code | `kimi` (`kimi-code`) | `.kimi-code` | sim | sim | não: exige plugin | não |
| MiniMax Code | `minimax` | `.minimax` | sim | não | não | não |
| MiMo Code | `mimo` (`xiaomi`) | `.mimocode` | sim | sim | sim | não |
| DeepSeek Harness | `deepseek` | `.dsh` | sim | não | não | não |

## Escolher clientes

Na instalação, `init --agents codex,claude`; depois, `agents`,
`agents add <ids>`, `agents remove <ids>` ou `agents <lista>`. `all` seleciona
todos; `none`, o padrão, instala só `.pbai4devs` e `AGENTS.md`. Nomes de
pastas não são IDs. `update` e `sync` reutilizam a seleção salva, e uma pasta
compartilhada permanece enquanto algum cliente selecionado precisar dela.

## Limites que mudam o resultado

- Carregar o arquivo curto do cliente não comprova a leitura da origem.
  Quando uma regra ou um perfil precisa valer, abra o arquivo em `.pbai4devs`.
- Regras `manual` e `model_decision` não têm ativação automática comprovada
  em Claude e Copilot: ficam para leitura explícita (no Copilot, em
  `.github/rules`).
- Claude: se skill e comando têm o mesmo nome (`update-documentation`,
  `document-legacy`, `prepare-dev`, `next-steps`), a barra chama a
  skill; para o comando, abra o `COMMAND.md`. No Copilot, o comando homônimo
  vira `/command-<nome>`.
- Copilot: o kit escreve só em `.github` do projeto. `~/.copilot` e
  `.github/copilot/` pertencem ao usuário; `.vscode` é opcional. Use skills,
  não `.prompt.md`, para rotinas invocáveis. Para manter fora do Git os
  arquivos gerados em `.github`, use as [regras abaixo](#copilot-e-git).
- Copilot CLI também lê `.agents/skills`, `.claude/skills` e `.claude/rules`,
  e o Cursor lê skills das pastas de outros clientes: com vários clientes
  selecionados, o mesmo recurso pode chegar por duas rotas; a lista do
  editor mostra os nomes repetidos.
- Ao agrupar skills: OpenCode percorre até seis níveis; em Kimi, uma pasta que
  já tem `SKILL.md` não serve de categoria; Claude, Copilot, MiniMax, ZCode e
  DeepSeek usam `skills/<nome>`, sem subpastas.
- O YAML do cliente ao lado da fonte (`cursor.yaml`, `claude.yaml` etc.)
  prevalece sobre o `trigger`. Um arquivo da equipe no destino só é
  complementado se o front matter for idêntico a esse YAML (no Copilot,
  `applyTo` e, se houver, `description` literais entre aspas); escopo
  diferente ou ambíguo bloqueia a sincronização.
- O kit só remove um arquivo de cliente quando comprova que o gerou e que
  ninguém o editou. Se o arquivo estiver no índice Git, a operação bloqueia;
  se foi editado, ele permanece, pode continuar ativo e exige revisão manual.
- Formato documentado não é execução comprovada: teste descoberta, invocação
  e resultado no cliente antes de declarar a integração pronta. No Copilot
  CLI, se a versão oferecer, `copilot skill list` e `copilot instruction list`
  na raiz do repositório mostram o que foi descoberto.

## Copilot e Git

Versione as fontes em `.pbai4devs`. Para manter locais os arquivos do Copilot,
ponha estas regras no `.gitignore` da raiz. O restante de `.github` (workflows,
Actions, templates e `CODEOWNERS`) continua versionado.

```gitignore
/.github/skills/
/.github/agents/
/.github/instructions/
/.github/prompts/
/.github/rules/
/.github/copilot/
/.github/hooks/
/.github/copilot-instructions.md
```

## Migrar pastas legadas

Instalação anterior à `0.0.36` que usava só o Gemini CLI: simule
`agentdevkit update --agents antigravity --dry-run`; se preferir, use o ID de
outro cliente listado em `agentdevkit agents`, ou `none`. `update` conserva os
demais clientes selecionados; `antigravity-legacy` e `kimi-legacy` viram
`antigravity` e `kimi`. O kit lê `.agent`, `.kimi` e `.gemini` apenas para
reconhecer instalações antigas: retira o que comprova ter gerado e preserva o
restante, inclusive arquivos com divergência no índice Git.

Fontes oficiais por cliente: campo `sources` de
`templates/clients/ADAPTERS.json`.

[reading-en]: ../../../.pbai4devs/COMPATIBILITY.md
[reading-pt]: COMPATIBILITY.md
[reading-es]: ../../es/kit/COMPATIBILITY.md
