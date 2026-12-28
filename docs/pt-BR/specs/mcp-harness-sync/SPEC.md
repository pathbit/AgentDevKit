---
description: Fonte compartilhada e sincronização de servidores MCP por harness.
status: rascunho
---

# Sincronização MCP por harness

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Declarar os servidores MCP do projeto em `.pbai4devs/mcp/servers.json` e
manter as configurações nativas dos harnesses selecionados a cada instalação,
atualização ou sincronização. Um projeto com configuração existente conserva
suas entradas próprias e as decisões de confiança de cada cliente.

## Requisitos funcionais

- O manifesto do projeto tem versão de esquema, IDs estáveis, transportes
  HTTP e stdio, seleção opcional por cliente e referências a variáveis de
  ambiente. `update` preserva o manifesto do projeto. Um manifesto ausente
  em instalações antigas equivale a zero servidores declarados.
- O catálogo começa vazio. A equipe pode editar o JSON diretamente ou usar
  `mcp list`, `mcp add`, `mcp set` e `mcp remove`. A sincronização aplica
  os servidores declarados aos clientes selecionados.
- `init`, `update`, `sync`, mudança de seleção por `agents` e o
  sincronizador direto usam o mesmo planejamento MCP. `doctor`,
  `sync --check` e as simulações mostram os destinos, pendências e conflitos
  aplicáveis. A seleção `none` não gera configuração nativa.
- Uma entrada equivalente preexistente satisfaz a configuração sem ser
  adotada. A remoção de um servidor ou cliente retira apenas a contribuição
  intacta do kit. IDs em colisão e entradas alteradas pelo projeto ficam
  preservados, inclusive com `--force`.

## Destinos de projeto

| Cliente | Arquivo e estrutura |
| --- | --- |
| [Claude Code][claude] | `.mcp.json` na raiz, `mcpServers`. |
| [Codex][codex] | `.codex/config.toml`, `[mcp_servers.<id>]`. |
| [Cursor][cursor] | `.cursor/mcp.json`, `mcpServers`. |
| [Copilot CLI][copilot] | `.mcp.json` quando presente, senão `.github/mcp.json`, `mcpServers`. |
| [VS Code][vscode] | `.vscode/mcp.json`, `servers`, na seleção Copilot. |
| [OpenCode 2][opencode] | `opencode.json(c)` na raiz ou em `.opencode/`, `mcp.servers`. |
| [Antigravity][antigravity] | `.agents/mcp_config.json`, `mcpServers`. |
| [ZCode][zcode] | `.zcode/config.json`, `mcp.servers`. |
| [Kimi Code][kimi] | `.kimi-code/mcp.json`, `mcpServers`. |
| [MiniMax Code][minimax] | `.mcp.json` na raiz, `mcpServers`. |
| [MiMo Code][mimo] | `.mimocode/mimocode.json(c)`, `mcp`. |
| [DeepSeek Harness][deepseek] | Depende do plugin de MCP instalado. A CLI informa a limitação quando não há formato nativo comprovado. |

Claude Code e MiniMax leem o mesmo arquivo. A projeção reúne contribuições
compatíveis sem duplicar IDs; ferramentas instaladas podem descobrir esse
arquivo mesmo quando o kit não as selecionou. Um formato ou transporte sem
equivalência comprovada gera um diagnóstico por cliente e por ID.

O [OpenCode][opencode-config] carrega as duas camadas. A configuração em
`.opencode/` pode sobrepor a da raiz. O sync verifica a entrada efetiva
antes de declarar convergência e informa colisões entre as camadas.
O Copilot usa o filtro de ferramentas declarado para o servidor e preserva
o filtro de entradas nativas existentes. A descoberta de projeto da
`.kimi-code/mcp.json` é específica do Kimi Code.

## Preservação e segurança

- A raiz é o diretório de execução ou o definido em `--target`, qualquer que
  seja a origem do executável. Na aplicação, a CLI do Claude Code usa
  `mcp add-json --scope project` e a do OpenCode 2 usa `mcp add` em
  diretórios temporários com perfis isolados. O kit confere a entrada nativa
  e publica a mesclagem na raiz escolhida. Destinos sem comando de projeto
  comprovado usam o arquivo do projeto. A simulação e a verificação só
  calculam o plano.

- O sync preserva arquivos pessoais dos harnesses, escolhas de confiança,
  entradas nativas próprias, comentários, permissões e o índice Git. Um
  arquivo rastreado que exigiria escrita segue a proteção atual do kit.
  Entradas equivalentes continuam aceitas como configuração própria.
- O kit grava referências a credenciais onde o formato nativo permite.
  O kit nunca lê valores das credenciais para projetar a configuração, altera
  o ambiente global, instala dependências automaticamente ou inicia servidores
  durante planejamento, diagnóstico e sincronização.
- Configuração inválida, duplicatas, caminhos fora do projeto, links e
  alterações concorrentes são tratados pelo planejamento e pelas proteções
  existentes. Diagnósticos identificam caminhos e IDs sem expor conteúdos.
- O estado local registra prova de propriedade por destino e ID, sem gravar
  valores de configuração. Projeções e estado integram a mesma transação de
  recuperação. Qualquer remoção depende dessa prova.

## Plano de implementação proposto

1. Registrar esquema, catálogo e adaptadores em `.pbai4devs`. Confirmar os
   formatos e os limites de cada cliente, incluindo variantes JSONC e tabelas
   TOML. Incluir o recurso na distribuição e nas regras de build e ignore.
2. Implementar um planejador MCP compartilhado com edição localizada em
   JSON, JSONC e TOML. Integrar a validação e as projeções à instalação e ao
   sync direto, junto com a revalidação das entradas na transação existente.
3. Integrar os comandos e os resultados à CLI. Validar a seleção e a
   sincronização para Codex e Claude Code, além dos demais destinos.
4. Atualizar o catálogo, a compatibilidade e o [guia MCP][mcp-guide].
   Executar as provas, a revisão independente e o sync final com `--check`.

## Critérios de aceite

As provas ficam em `.agent-tests/mcp-harness-sync/<execucao>/`.

| ID | Prova | Resultado esperado | Evidência |
| --- | --- | --- | --- |
| AC-001 | Instalar em projeto novo e atualizar um clone preparado com a 0.0.45. | O manifesto pertence ao projeto e o kit converge nos destinos dos clientes escolhidos. | `cli-lifecycle.log` |
| AC-002 | Comparar os caminhos da CLI e do sincronizador direto e repetir com `--check`. | Mesmos bytes e diagnósticos. A segunda execução não tem gravações pendentes. | `sync-parity.log` |
| AC-003 | Adicionar e remover clientes e servidores com fixtures JSON, JSONC e TOML. | Só contribuições comprovadas mudam. Entradas humanas, comentários, índice e permissões continuam preservados. | `mcp-preservation.log` |
| AC-004 | Exercitar configuração inválida e falhas antes e durante a aplicação. | Colisões, links, duplicatas e mudanças concorrentes recebem diagnóstico; a recuperação mantém estado e arquivos consistentes. | `mcp-recovery.log` |
| AC-005 | Verificar o manifesto, as projeções e a descoberta nativa do perfil inicial. | Codex e Claude Code leem a configuração de projeto. Os demais destinos e formatos são validados conforme a matriz. | `mcp-harnesses.json` |
| AC-006 | Empacotar com o build oficial e instalar pelo tarball. | O pacote inclui o esquema, o catálogo e o código; a instalação converge e mantém arquivos privados fora da distribuição. | `mcp-distribution.log` |

## Dependências, documentação e aprovação

O incremento reutiliza o [PRD](../../product/prd.md), a
[UX da CLI](../../product/ux-ui.md), o [design](../../product/design.md),
o [roadmap](../../product/roadmap.md), os contratos de
[sync](../safe-synchronization/SPEC.md),
[recuperação](../conservative-recovery/SPEC.md) e
[preservação TOML](../toml-preservation/SPEC.md).
O [guia MCP][mcp-guide] documenta o cadastro e a verificação.
O usuário definiu JSON editável, comandos de cadastro e projeções nativas
como escopo. A versão e a publicação são decisões posteriores.

[antigravity]: https://antigravity.google/docs/mcp
[claude]: https://code.claude.com/docs/en/mcp
[codex]: https://learn.chatgpt.com/docs/config-file/config-basic
[copilot]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
[cursor]: https://cursor.com/docs/mcp
[deepseek]: https://github.com/deepseek-ai/deepseek-harness/discussions/13149
[kimi]: https://moonshotai.github.io/kimi-code/en/customization/mcp.html
[mimo]: https://github.com/XiaomiMiMo/MiMo-Code
[mcp-guide]: ../../../../.pbai4devs/mcp/README.md
[minimax]: https://github.com/MiniMax-AI/minimax-code/blob/main/docs/examples.md
[opencode]: https://opencode.ai/docs/mcp-servers/
[opencode-config]: https://opencode.ai/docs/config/
[vscode]: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
[zcode]: https://zcode.z.ai/en/docs/mcp-services

[reading-en]: ../../../specs/mcp-harness-sync/SPEC.md
[reading-pt]: SPEC.md
[reading-es]: ../../../es/specs/mcp-harness-sync/SPEC.md
