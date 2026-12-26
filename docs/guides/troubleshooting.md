---
description: Diagnóstico, conflitos, backups e recuperação do AgentDevKit.
language: pt-BR
---

# Solução de problemas

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Comece pelo comando, pelo erro e pela pasta do projeto. Os exemplos de
diagnóstico abaixo usam o npm público. Nas demais seções, substitua
`agentdevkit` por `npx @pathbit/agentdevkit`. Para testar com o checkout local,
veja o [guia de desenvolvimento](../maintainers/development.md).

## Diagnóstico rápido

```console
npx @pathbit/agentdevkit --version
npx @pathbit/agentdevkit doctor --target "./meu projeto" --json
npx @pathbit/agentdevkit sync --check --target "./meu projeto" --json
```

`doctor` verifica a instalação do kit. Para as ferramentas, use
`agentdevkit plugins check <id>` ou `agentdevkit tools check <nome>`;
para o aplicativo, use os testes do próprio projeto.
Antes de compartilhar uma saída, remova dados privados e caminhos pessoais.

Se `doctor` indicar `client-selection-retired`, siga a
[migração de clientes][retired-clients] para escolher um destino e revisar o
plano de atualização.

No OpenCode 2, uma consulta isolada de `skill.list` logo após iniciar pode vir
vazia mesmo com os arquivos presentes; isso não comprova ausência. Repita no
servidor já inicializado e compare com `.opencode/skills/`. O modo
`--standalone` usa um servidor privado para a execução; veja a
[documentação do cliente][opencode-cli].

Se faltarem recursos, confira a seleção com `agentdevkit agents`.
Para incluir um cliente, simule `agentdevkit agents add cursor --dry-run`
com o ID desejado. Após revisar, execute o mesmo comando sem `--dry-run`.
A seleção `none` mantém os recursos compartilhados e `AGENTS.md`.
Reabra a sessão do cliente se ele exigir recarregar as skills. Pastas de
clientes podem permanecer por conter arquivos próprios ou recursos usados
por outro cliente. [Seleção de clientes][clients]

| Sintoma ou código | Próxima ação |
| --- | --- |
| `node` ou `npx` não encontrado | Siga os [pré-requisitos][runtime]. |
| `E401` ou `E403` no registry | No npm, confira o destino; no GitHub, confira [token e login][github-install]. |
| `E404` ao baixar o pacote | Confira registry, versão e permissão. |
| `E_ARGS` | Confira comando e aspas com `agentdevkit --help`. |
| `E_MISSING` | Confirme `--target`; inicialize o projeto correto. |
| `E_CLIENTS_RETIRED` | Simule `update --agents <id> --dry-run`. |
| `E_UPGRADE` | Simule `update --dry-run` e confira os scripts locais. |
| `E_TARGET`, `E_SYMLINK` | Use a pasta real, fora dos diretórios reservados. |
| `E_CONFLICT` ou lista `conflicts` | Revise o plano e os arquivos afetados. |
| `E_STATE`, `E_BLOCK`, `E_TEMPLATE` | Restaure o arquivo; não invente hashes. |
| `E_MANAGED_BLOCK` | Revise marcadores ou formato; preserve suas instruções. |
| `E_CHANGED` | Um arquivo mudou durante a operação; gere outro plano. |
| `E_RECOVERY_PENDING` | Consulte com `agentdevkit recovery --json`. |
| `E_RECOVERY_STORE` | Preserve o diário e confira o local e as permissões. Se a pasta do projeto mudou com uma operação pendente, devolva-a ao caminho anterior e execute `recovery`. |
| `E_RECOVERY_STATE` | Confira a geração e o ID da pendência atual. |
| `plan-inspection-failed` | Revise a falha do planejamento. |
| `xattr-present`, `xattr-unverified` (macOS, em `--dry-run --json`) | Confira a rota indicada e liste os atributos com `xattr "<caminho>"`. |
| `E_MIGRATION_REVIEW` | Preserve o estado legado e revise a reativação. |
| `E_PLUGIN` | Confira o ID e a origem com `plugins info <id>`. |
| `E_TTY` | Abra um terminal interativo ou informe os IDs em `agents <ids>`. |
| `E_CANCELLED` (saída 130) | Seleção cancelada; nada foi alterado. |
| `E_PROJECT_CONFIG` | Mude clientes e idioma em `.pbai4devs/project.json` e execute `sync`. |
| `E_SOURCE_LOCK` | Revise origens e hashes em `.pbai4devs/source-lock.json`. |
| `E_PATH` | Confira o caminho indicado no erro: é inválido ou está obstruído. |
| `E_GIT` | O índice Git não pôde ser verificado e nada foi alterado; confira o repositório. |
| `E_GIT_ENV` | Remova `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` e `GIT_INDEX_FILE` da sessão. |
| `E_NESTED_GIT` | Um caminho ou o backup atravessa outro repositório Git; confira submódulos. |
| `E_STAGED` | Há alterações preparadas diferentes dos arquivos locais; revise o índice. |
| `E_BACKUP` | A pasta de backup não foi confirmada como privada: confira permissões, ACL (macOS) e se o Git ignora a pasta local do kit. |
| `E_PROTECTED_METADATA`, `E_METADATA_UNSUPPORTED` | Veja `error.path` e `metadataReason`; no macOS, liste com `xattr "<caminho>"`. |
| `E_RECOVERY_UNCERTAIN` | Consulte `agentdevkit recovery --json` antes de repetir. |
| `E_RECOVERY_BUSY` | Outra operação gravou no diário; aguarde e consulte `recovery --json`. |
| `E_RECOVERY_LIMIT` | O diário está cheio; preserve histórico e backups e [abra uma issue][issues]. |
| `E_MCP_CONFIG` | Revise o JSON e os campos do manifesto MCP ou do arquivo de `--from`. |
| `E_MCP_EXISTS` | O ID já existe; use `mcp set <id>` para substituir. |
| `E_MCP_MISSING` | Confira o ID com `mcp list`. |
| `E_MCP_STATE` | Revise `.pbai4devs/mcp/managed.local.json`; o registro local está inválido. |
| `E_CONFIG_PARSE`, `E_LEGACY_PATH` | Corrija a configuração legada indicada antes de `update`. |
| `E_OPERATION` | Falha sem código próprio; consulte `recovery --json` e `doctor`. |

## Aviso de migração do Copilot no VS Code

As versões antigas do AgentDevKit geravam comandos como arquivos
`.prompt.md` em `.github/prompts/`. O modo Copilot do VS Code oferece
migrar esses arquivos para skills. Atualize o kit na raiz do projeto para
recriar os comandos em `.github/skills/<nome>/SKILL.md`, no próprio
workspace.

```console
npx @pathbit/agentdevkit@latest update --dry-run
npx @pathbit/agentdevkit@latest update
npx @pathbit/agentdevkit@latest sync --check
```

A atualização remove os prompts legados com propriedade verificada e preserva os
próprios ou editados. Se o diagnóstico listar `legacy-copilot-prompt-preserved`,
revise os caminhos indicados antes de mover esses arquivos. Reabra a sessão do
Copilot e teste `/diagnosticar` ou outro comando instalado. Para manter os
espelhos fora do Git, use as [regras de exclusão do Copilot][copilot-ignore] no
`.gitignore` do projeto. Guarde o backup de qualquer tentativa anterior do VS
Code.
[Guia de migração do VS Code](https://code.visualstudio.com/docs/agent-customization/migrate-customizations#convert-prompt-files-to-skills)

## Retomar após uma interrupção

Consulte o diário do projeto e confira a geração, o ID, a fase e o caminho
esperado do backup. Um `claim` pode existir antes de o backup estar completo.

```console
agentdevkit recovery --target "./meu projeto" --json
```

Enquanto o diário estiver pendente ou inválido, o kit bloqueia instalação,
atualização, sincronização, alteração de configuração e execução de ferramentas.
`doctor` informa a limitação do diagnóstico. `next`, `agents` e `lang`
podem consultar as informações legíveis. Um `--dry-run` ou `sync --check`
inconclusivo retorna código de saída 1 e `planStatus: "inconclusive"`.

1. Pare os processos que escrevem no projeto. Conserve uma cópia ou checkpoint
   dos arquivos atuais, inclusive estado e arquivos já preparados no Git.
2. Compare o manifesto e as cópias disponíveis com as criações, remoções,
   arquivos e migrações observados no projeto. Decida quais alterações
   conservar e confira as permissões relevantes.
3. Consulte o diário outra vez. Se a operação estiver pendente e a revisão
   estiver concluída, substitua os marcadores abaixo pela geração e pelo ID
   informados naquela consulta e registre a decisão.

   ```text
   agentdevkit recovery resolve <geração> <id> --target "./meu projeto" --json
   ```

4. Execute `doctor` e confira um novo plano com `--dry-run` antes de aplicar
   mudanças. A resolução registra a decisão no diário e preserva arquivos
   públicos e backups. Um diário inválido exige revisão de suas evidências e
   bloqueia essa resolução.

O campo `recovery.backup` indica a pasta do snapshot da operação pendente:
`manifest.json` relaciona caminhos e ações planejadas às cópias numeradas em
`blobs/`. A pasta pode ainda não existir; confira o material disponível antes de
comparar. O layout do diário, seus limites e o que cada plataforma confirma
estão em [garantias e limites](../maintainers/limits.md).

## Conflitos e backups

Simule antes de substituir uma alteração própria:

```console
agentdevkit update --target "./meu projeto" --dry-run --json
```

Compare cada `conflicts` com o que deseja manter. Edite a origem em
`.pbai4devs/`, não os apontamentos gerados, quando estiver personalizando um
recurso. Use `sync` para atualizar suas derivações. `update` reaplica os
recursos do pacote invocado e pode conflitar com essa personalização.

O campo `preserved` detalha o motivo observado. `claude-metadata-unverified`
pede revisão da referência e de seus metadados; não comprova propriedade nem que
a regra esteja ativa. Ele pode aparecer ao reativar Claude: as regras
preservadas na desmarcação são reconhecidas se continuarem iguais, mas as
editadas, ou deixadas por uma versão anterior à 0.0.46, são relatadas. Confira
com `agents add claude --dry-run --json` e compare com as fontes no hub; uma
referência movida para fora de `.claude/rules/` é criada de novo.
`existing-reference-satisfied` indica uma referência idêntica que continua sem
adoção pelo kit. Para regras legadas em `.claude/rules/`, compare o conteúdo e o
escopo de ativação com a origem indicada e veja se o arquivo tem conteúdo
preparado no índice antes de decidir.
[Escopo de regras Claude](resources.md#sincronizar-e-conferir)

```console
git ls-files --stage -- ".claude/rules/caminho/RULE.md"
git --no-optional-locks diff --cached -- ".claude/rules/caminho/RULE.md"
git --no-optional-locks diff -- ".claude/rules/caminho/RULE.md"
```

Substitua o caminho pelo conflito informado; as consultas não alteram o índice.
Não remova nem edite a referência com base apenas no hash: decida com os
responsáveis pelo projeto e repita `update --dry-run --json`.

`--force` não substitui arquivos próprios nem blocos alterados. Resolva o
conflito preservando o conteúdo que deseja manter e confira novamente o plano.
O instalador também pode criar uma cópia dos arquivos preexistentes com seus
caminhos originais. Quando presente na resposta de sucesso, o campo `backup`
informa a localização dessa cópia relativa ao projeto. Por exemplo,

```text
.pbai4devs/.local/agentdevkit/backups/<identificador>/
```

O layout interno repete os caminhos originais. Para recuperar:

1. Pare as edições e faça uma cópia do projeto ou um checkpoint no Git.
2. Compare os arquivos do backup com os atuais no editor.
3. Restaure somente os arquivos desejados, preservando edições posteriores;
   confira também as permissões e ACLs aplicáveis.
4. Execute `doctor` e revise o novo plano antes de aplicar qualquer correção.

Não existe comando `undo`. Copiar o backup inteiro não remove arquivos que a
operação criou; um rollback completo exige conferir o plano e o diff do Git.
Após uma falha, compare antes de restaurar: os caminhos informados podem trazer
uma cópia parcial. Os backups são locais, podem conter dados privados e podem
aparecer no Git; confira os ignores antes de usar `git add`. Eles não substituem
o controle de versão.

Não deixe outro processo escrever na pasta de backup durante `init`, `update` ou
`sync`: há uma
[falha conhecida, ainda sem correção completa](../maintainers/limits.md#falha-pendente-escritor-concorrente-na-pasta-de-backup).

O que cada sistema preserva de ACLs e atributos estendidos, e quando uma
alteração é bloqueada, está em
[garantias e limites](../maintainers/limits.md#acls-e-atributos-estendidos).

Se planejamento, aplicação ou uma ferramenta falhar após uma possível
alteração, interrompa outras operações e preserve arquivos e backups até
revisar o estado. Consulte `recovery` para saber se uma operação reservou o
diário. A pendência persiste entre chamadas da CLI. Falhas de planejamento
ou de ferramentas também podem exigir revisão quando não houve reserva.

Uma falha pode deixar um temporário no estágio da operação ou uma pasta no
diretório temporário do sistema, com cópias de arquivos do projeto. Confira o
caminho informado e seu conteúdo antes de removê-lo. Evite editar os mesmos
caminhos durante a instalação ou a sincronização e revise o resultado antes de
retomar o trabalho.

## Estado ou apontamentos inconsistentes

Se a instalação ainda usa `.pbai4devs/estado`, execute `agentdevkit update`
para migrar os dados e atualizar os scripts juntos. Se `estado` e `state`
coexistirem, compare e preserve as duas pastas antes de resolver o conflito;
o kit não escolhe nem sobrescreve uma delas automaticamente.
Se a configuração apontar para caminhos dentro da pasta antiga, atualize
esses caminhos para `.pbai4devs/state` antes de tentar novamente. O kit não
reescreve as decisões do projeto.

`missing`, `modified` e `outdated` em `issues` indicam arquivo ausente,
conteúdo alterado ou derivação pendente. Use `sync --check` para inspecionar;
se as alterações da origem forem intencionais, execute `sync` e confira de novo.

`removed-file-unverified` em `doctor` ou `sync --check` indica um registro de
remoção em `derived.json` sem entrada no estado instalado; pode ser histórico
legítimo. Preserve o estado e o arquivo indicado e revise a origem antes de
atualizar; não ajuste hashes para ocultar o aviso. `E_MIGRATION_REVIEW`
interrompe o planejamento quando um registro de remoção corresponde ao estado
instalado, o alvo está ausente e seria recriado na migração: preserve o estado e
o alvo, se existir, e revise ambos; não apague o registro para contornar o erro.

Se `.pbai4devs/state/agentdevkit.json` estiver inválido, recupere um backup
local coerente com os arquivos correspondentes. O estado pessoal não é
versionado. Não invente hashes nem apague o estado para ocultar conflitos;
peça ao agente para comparar as fontes e planejar o reparo com `init`/`sync`.

Entradas humanas recebem um bloco delimitado do kit. Edite fora dos marcadores
`BEGIN AGENTDEVKIT` e `END AGENTDEVKIT` e não altere hashes do estado; um bloco
modificado precisa de revisão, mesmo com `--force`. Links humanos preexistentes
são mantidos sem atravessá-los, e `preserved` no JSON lista as rotas mantidas
sob controle do projeto. Não transforme o hub ou caminhos já gerenciados em
links. No script `sincronizar-agentes`, `--force` repara conflitos gerenciados
com backup; a CLI bloqueia conflitos de propriedade mesmo com `--force`. Para
manter a instalação e sua seleção de clientes, prefira a CLI.

## Download, plataforma ou ferramenta falhando

Confira o destino padrão e um possível mapeamento do escopo:

```console
npm config get registry
npm config get @pathbit:registry
```

Um valor de `@pathbit:registry` prevalece sobre `npx --registry=...`.
Se esse mapeamento foi criado apenas para uma instalação antiga, remova
**somente essa chave** do arquivo que a definiu. No arquivo do usuário:

```console
npm config delete @pathbit:registry --location=user
```

Se a chave está no `.npmrc` do projeto ou em variáveis de ambiente, revise nesse
local; o comando acima não muda essas configurações. Preserve mapeamentos
exigidos por outras dependências e nunca apague o `.npmrc` inteiro. Sem
mapeamento do escopo, escolha o registry por execução, por exemplo
`npx --registry=https://registry.npmjs.org @pathbit/agentdevkit init`.

O npm público não exige login para baixar o kit. No GitHub Packages, use
um token clássico com `read:packages` e o [login específico][github-install].
Publicar versões exige permissões adicionais; login no GitHub CLI (`gh`)
não configura automaticamente a autenticação do npm.

Confira o acesso ao GitHub, ao registro npm e a `nodejs.org`, conforme a etapa.
Mantenha a verificação de certificados e hashes, resolva proxy, rede ou
dependências do SO e repita; não troque por um binário de outra arquitetura. A
regra do Node.js está nos [pré-requisitos](prerequisites.md). `tools setup`
reutiliza instalações saudáveis; “não aplicável” em uma seleção geral não
significa “instalado”, e o preparo não baixa browsers, não concede permissões
desktop nem inicia aplicativos. Veja [ferramentas][tools].

Um lock indica instalação em andamento ou interrompida. Aguarde a operação
ativa. Se o processo terminou, tente `agentdevkit tools unlock <nome>`; só um lock
local com PID comprovadamente morto é removido. Não apague locks ativos ou
indeterminados para forçar duas instalações ao mesmo tempo.

## Processo externo em execução

O AgentDevKit não agenda sessões, abre a calculadora nem inicia loops por
conta própria. Uma execução explícita de ferramenta pode abrir o aplicativo
solicitado. Se algo continua executando, identifique a sessão, tarefa do
editor, extensão ou processo que o iniciou e pare-o pela interface responsável.
Apagar apenas os logs não interrompe um processo que continua gravando.

## Arquivos do kit aparecendo no Git

Pastas de clientes e saídas como `.opencode/opencode-loop`, `.playwright*`,
caches e relatórios não devem ser versionados. Verifique com `git status` e
`git check-ignore -v <caminho>`. Se um arquivo já estava rastreado, acrescentar
um ignore não o retira automaticamente do Git; revise a remoção do índice sem
apagar dados.

O `.gitignore` do hub não controla pastas irmãs: confira a visibilidade com
`git check-ignore -v` e ajuste as regras do projeto. `shared-ignore-legacy`
indica uma marcação antiga em `info/exclude`; se `update --dry-run --json`
planejar a migração, execute `update`, e o resultado informa onde ficou a cópia
original. Se o bloco for compartilhado ou incerto, confira as regras em cada
worktree antes de ajustar. `artifact-coverage-unverified` e
`artifact-unprotected` são avisos: indicam cobertura não comprovada ou artefatos
visíveis e não bloqueiam o check sozinhos. O diagnóstico de exceções segue a
worktree consultada; uma worktree registrada dentro de outra é conferida ao
executar o comando nela.

Para investigar sem alterar as regras, consulte os caminhos e, em cada
worktree, um arquivo escolhido para verificar:

```bash
git -C "<projeto>" rev-parse --git-path info/exclude
git -C "<projeto>" worktree list --porcelain
git -C "<worktree>" check-ignore -v --no-index -- "<caminho>"
```

Uma regra iniciada por `!` é uma exceção. Sem correspondência, `check-ignore`
retorna 1; erros operacionais devem ser investigados separadamente. A opção
`--no-index` consulta regras mesmo para arquivos rastreados e não informa se
o arquivo está no índice. Revise o conteúdo e os efeitos antes de decidir
qualquer alteração manual.

Com `E_GIT_ENV`, há uma variável de ambiente que redireciona o repositório ou o
índice Git. Revise `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` e
`GIT_INDEX_FILE` na sessão e execute novamente sem os redirecionamentos. Se o
sync não conseguir consultar um Git ancestral, confira a raiz que o Git descobre
com `git -C "<projeto>" rev-parse --show-toplevel`: uma montagem em outro
sistema de arquivos pode interromper essa descoberta. Confirme qual repositório
e índice pertencem ao projeto antes de alterar o ambiente Git.

`E_NESTED_GIT` indica que um caminho a alterar ou a área de backup atravessa
outro repositório Git; um submódulo ainda não inicializado também pode bloquear
a operação pelo índice externo. Confira o projeto, o submódulo e seus índices
antes de escolher outro destino; um submódulo independente fora dos caminhos
afetados não precisa ser removido. No Windows, `E_STAGED` pode aparecer para
arquivos aparentemente independentes: revise o índice antes de tentar novamente.
Os limites dessas verificações estão em
[garantias e limites](../maintainers/limits.md#fronteiras-git).

Para pedir ajuda, inclua SO/arquitetura, versões de Node/npm/AgentDevKit,
comando executado, código de saída e trecho relevante do JSON, sem segredos.
Use as [issues do projeto][issues] ou volte ao [índice](../README.md).

[clients]: installation.md#atualizar-e-escolher-agentes
[retired-clients]: ../../.pbai4devs/COMPATIBILIDADE.md#migrar-pastas-legadas
[runtime]: installation.md#pré-requisitos
[tools]: ../../.pbai4devs/scripts/preparar-ferramentas/README.md
[issues]: https://github.com/pathbit/AgentDevKit/issues
[github-install]: ../maintainers/packages.md#instalar-pelo-github-packages
[opencode-cli]: https://opencode.ai/docs/cli/

[reading-pt]: troubleshooting.md
[reading-en]: ../en/guides/troubleshooting.md
[reading-es]: ../es/guides/troubleshooting.md
[copilot-ignore]: ../../.pbai4devs/COMPATIBILIDADE.md#copilot-e-git
