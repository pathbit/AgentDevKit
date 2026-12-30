---
description: Testes do pacote, instalação e distribuição do AgentDevKit.
---

# Testes do pacote

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Código de teste e fixtures são versionados e não são copiados para os projetos
atendidos. Clones e resultados ficam em `tmp/`, `.agent-tests/` ou em diretório
temporário, fora do Git; uma saída local explícita exige ignore comprovado.
Para um arquivo só, use `node --test tests/<arquivo>.test.mjs`.

## Comandos por objetivo

| Objetivo | Comando | Pré-requisito e saída |
| --- | --- | --- |
| Testar o produto | `npm test` | Node 24+, npm e Git. |
| Conferir recursos, links e documentação | `npm run check` | — |
| Verificar tudo e o pacote real | `npm run verify` | Constrói o tarball e o passa ao teste de distribuição. |
| Instalar, atualizar e preservar arquivos com o pacote real | `npm run test:distribution` | Sem `AGENTDEVKIT_TARBALL`, gera um pacote temporário. |
| Atualizar da versão publicada para a candidata | `npm run test:upgrade -- --from-version <versão> --to-tarball <tgz>` | Rede, com `--from-version`. Resultado em `tmp/upgrade-packages/`, com origem e hashes dos dois pacotes. |
| Instalar e atualizar nos projetos reais da [matriz](fixtures/oss-projects.json) | `npm run test:oss -- --tarball <tgz>` | Rede; fora do `npm test`. Clones e evidências em `tmp/oss-compatibility/`. |
| Inventário e manutenção documental nos mesmos projetos | `npm run test:docs -- --tarball <tgz>` | Rede. |
| Pacote do checkout em Linux isolado, sem rede | `node tests/compose-package-smoke.mjs` | Node 24+, npm, Git, Docker Compose e a imagem `node:24-bookworm` local. |
| Filtro real do `.dockerignore` | `node tests/dockerignore-context.mjs` | Docker Buildx; depende do builder local. |
| Instalação sem dependências da aplicação (pasta vazia, documentação, sete linguagens e monorepo) | `node --test tests/project-portability.mjs` | Node 24+ e Git. |
| 40 projetos sintéticos por rodada com um pacote extraído | `node tests/project-matrix.mjs --package <pasta>/package --version <versão>` | Node 24+. `RESULT.json`, snapshots e logs em pasta exclusiva. |
| Coerência de uma saída preservada da matriz | `node tests/matrix-audit.mjs <saída> <origem> --package <pasta>/package --runner-root "$PWD"` | `<saída>` contém `RESULT.json`; `<origem>` é o diretório pai do arquivo do campo `report` antes de mover a saída. |
| Descoberta de skills e perfis em clientes nativos | `node tests/native-client-matrix.mjs --package <pasta>/package --version <versão>` | Node 24+, pacote confiável e as CLIs OpenCode e Copilot. |
| Atualização de projetos com a seleção do Gemini CLI | `node --test tests/retired-client-migration.test.mjs` | — |
| Escopo de regras Claude | `node --test tests/claude-rule-scope.test.mjs tests/claude-rule-scope-integration.test.mjs` | — |
| Recuperação concorrente com pré-requisitos obrigatórios | `ADK_STRICT_RECOVERY_TEST=1 node --test tests/concurrent-recovery.test.mjs` | Ver "Pré-requisitos por plataforma". |
| Perfil do CI no Windows | `node scripts/release/pipeline.mjs native-windows` | Windows, NTFS, Node 24, npm e Git. |
| Perfil do CI no macOS | `node scripts/release/pipeline.mjs native-macos` | macOS, Node 24, npm e Git. |
| Todos os grupos opcionais de portabilidade | `npm run ci:portable` | Execução local no sistema atual. |
| Gate de metadados nativos, igual ao do CI | `node scripts/release/pipeline.mjs native-macos-metadata` | macOS. |
| Modo dos arquivos temporários do sync | `node --test tests/sync-temporary-privacy.test.mjs` | macOS ou Linux. |
| Bloco gerenciado em 40 exemplos TOML | `node tests/toml-preservation-proof.mjs` | Fora da suíte padrão. [Spec em rascunho](../docs/pt-BR/specs/toml-preservation/SPEC.md). |
| Auditar uma prova com modelo já realizada | `node tests/<auditor>.mjs <prova> <fixture original> <pacote local>` | Ver "Auditores de evidência". |

Runners e auditores retornam `1` em falha, bloqueio, diferença ou matriz
incompleta.

## Testar um tarball local

Na validação de uma entrega, gere o tarball do checkout uma vez e reaproveite-o.
`AGENTDEVKIT_TARBALL` exige caminho absoluto.

```console
npm run build
version=$(node -p 'require("./package.json").version')
archive=".agent-tests/release/$version/agentdevkit-$version.tgz"
published=$(npm view @pathbit/agentdevkit@latest version --registry=https://registry.npmjs.org)
AGENTDEVKIT_TARBALL="$PWD/$archive" npm run test:distribution
npm run test:upgrade -- --from-version "$published" --to-tarball "$archive"
work=$(mktemp -d)
tar -xzf "$archive" -C "$work"
node tests/project-matrix.mjs --package "$work/package" --version "$version"
```

## Opções e variáveis

| Onde | Opção ou variável | Efeito |
| --- | --- | --- |
| `test:distribution` | `AGENTDEVKIT_TARBALL=<tgz>` | Testa o tarball informado e registra os hashes de antes e depois em `.agent-tests/release-artifact-verification.json`. `npm run verify` passa o tarball que acabou de construir. |
| `test:upgrade` | `--from-version <versão>`, `--from-tarball <tgz>`, `--to-tarball <tgz>` | Origem publicada ou arquivo local; sem `--to-tarball`, empacota o checkout. |
| `test:oss`, `test:docs` | `--tarball <tgz>`, `--version <versão>`, `--project express`, `--help` | Sem argumentos de pacote, `test:oss` empacota o checkout e `test:docs` reutiliza esse tarball. `--tarball` espera a versão do checkout; acrescente `--version` se for outra. Só `--version` confere o npm público. `--project` roda um caso. |
| `project-matrix.mjs` | `--rounds <n>`, `--start-round <n>`, `--jobs 1..4`, `--output <dir>` | 40 casos por rodada, até 100 rodadas (`--rounds 25` planeja 1.000 projetos). `--start-round 11 --rounds 5` roda as rodadas 11 a 15 com a numeração da matriz integral. Sem limite global de tempo ou disco. |
| `compose-package-smoke.mjs`, `native-client-matrix.mjs` | `--output <dir>` | Como na matriz: diretório temporário existente, fora de repositórios Git; o runner cria uma subpasta nova. No macOS, `/tmp` é aceito; links são recusados. |
| `claude-agent-evidence.mjs` | `--recorded-project <caminho original>` | Compara os caminhos registrados nos eventos de uma prova movida. |
| `copilot-fleet-evidence.mjs` | quarto argumento `original` ou `path` | `original` para apontamentos do pacote; `path` para o experimento que torna o caminho visível no link. |
| Recuperação e bits especiais | `ADK_STRICT_RECOVERY_TEST=1` | Pré-requisito ausente falha o teste em vez de pulá-lo. O perfil `full` do pipeline liga a variável. |
| Teste local do inicializador com Node 18 (`runtime-minimum.test.mjs`) | `ADK_TEST_NODE24=<caminho absoluto>` | Node 24 com npm: o teste prepara um cache isolado e confirma que o bootstrap o seleciona. Não testa o download do runtime. |

## Pré-requisitos por plataforma

- **macOS:** os casos nativos dos testes `mac-*`, os de
  `state-directory-xattr` e os doze de `concurrent-recovery` só rodam nele.
  O perfil `native-macos-metadata` exige os doze, sem skips nem TODOs.
- **Linux:** os três casos de atributo estendido de `concurrent-recovery`
  exigem Perl com `syscall.ph` e um volume compatível.
- **Windows:** são ignorados os testes POSIX de recuperação e de captura de
  backup, os de bits especiais, `makefile-guards` e `xattr-stage-diagnostics`.
- `makefile-guards` exige GNU Make e shell POSIX; `xattr-stage-diagnostics`,
  npm e `tar`.

## Ler os resultados

- **Matriz de projetos.** `coverageAssessment` resume as cinco operações e
  `coverage` guarda só a última: avalie o caso pelo status agregado e pelo
  assessment. Uma etapa sem cobertura válida, timeout ou excesso de saída
  deixam o caso não verificado. `ruleScopes` registra as provas de escopo;
  origens humanas e escopos ambíguos ficam `not-verified`. Compare lotes só
  com o mesmo pacote e a mesma revisão do runner: o relatório não reconcilia
  lacunas nem sobreposições.
- **Auditoria da matriz.** `audit: consistent` indica coerência mesmo quando
  `matrixStatus` é `failed` ou `not-verified`; confira os dois.
- **Projetos reais.** Um bloqueio por configuração preexistente aparece como
  falha, com os arquivos preservados. No Zod, os links `CLAUDE.md`, `README.md`
  e `.codex/skills` são preservados. O EF6 pode bloquear a instalação quando
  uma exceção do `.gitignore` existente expõe caches de testes.
- **Clientes nativos.** Referência estrutural, descoberta e execução são
  registradas em separado para cada skill e perfil. O runner não usa modelo:
  toda execução fica `not-run`.

## Auditores de evidência

Conferem os eventos de uma prova já feita, sem chamar o modelo de novo. A
prova original pode consumir créditos do serviço. As evidências ficam fora do
Git e não são sanitizadas: eventos de entrada podem conter dados sensíveis.

| Auditor | Confere |
| --- | --- |
| `copilot-evidence.mjs` | Descoberta, invocação, leitura, marcadores e arquivos protegidos de uma skill no Copilot; rejeita ferramentas inesperadas. |
| `claude-evidence.mjs` | Invocação, apontamento carregado, leitura da origem, marcadores e arquivos protegidos no Claude Code. `unavailable` inclui resultado ausente, duplicado ou fora de ordem. |
| `claude-agent-evidence.mjs` | Delegação aos perfis do [Claude Code](https://code.claude.com/docs/en/sub-agents). `passed` cobre seleção, leitura, resposta, ordem dos eventos e preservação; `swarmPassed` também exige paralelismo observado; `childPromptTextObserved` diz se o prompt do filho apareceu. |
| `copilot-fleet-evidence.mjs` | Delegação e leitura por cada subagente no Copilot; recusa a prova se uma leitura fora da fixture não tiver negação explícita. |

## O que os testes não comprovam

- **Uso real.** As provas são estruturais: arquivos, índice Git, hashes e
  descoberta. Não executam skills, agentes, clientes nem as aplicações
  clonadas, e não comprovam a ativação de uma regra no cliente nem a
  qualidade de um texto escrito por modelo.
- **Concorrência.** As verificações não são atômicas: não detectam alteração
  revertida dentro de um mesmo processo nem troca entre a conferência e a
  escrita. Não altere a pasta de uma execução em uso.
- **Metadados.** ACLs, atributos ocultos, diretórios e outros sistemas de
  arquivos só são cobertos onde há fixture. No Windows, só o bit de escrita
  reportado pelo Node é comparado. Refs e metadados Git fora dos caminhos
  listados nas fixtures não entram nos snapshots.
- **Autenticidade.** Nenhum runner ou auditor autentica o pacote, a execução
  ou o revisor. Os auditores comparam caminhos por texto e não detectam um
  link interno que aponte para fora.
- **Isolamento.** `--package` executa o código informado com as permissões do
  usuário: use só pacote e binários confiáveis, ou um sandbox externo. HOME,
  XDG e Git global isolados não bloqueiam rede nem sistema de arquivos, e
  credenciais e configurações reais não são testadas. No Windows, um timeout
  encerra só o processo filho.
- **Outras versões.** A matriz usa só a CLI do pacote testado: atualização a
  partir de outra versão é com `test:upgrade`. Colisão de catálogos
  personalizados não é testada.
- **Pendências conhecidas.** A substituição concorrente do temporário após um
  link bem-sucedido e o rollback completo ainda não têm prova. A prova TOML
  não substitui parser independente nem clientes reais. O smoke em Compose
  não cobre fluxos de agentes, recuperação concorrente, Windows nem pacote
  publicado; a do `.dockerignore` não cobre montagens bind.

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
