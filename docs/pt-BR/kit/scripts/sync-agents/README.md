---
description: Gera catálogos e apontamentos a partir da origem compartilhada.
language: pt-BR
---

# Sincronizar agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

```sh
node .pbai4devs/scripts/sync-agents/SCRIPT.mjs --check
node .pbai4devs/scripts/sync-agents/SCRIPT.mjs --force
```

`--check` só confere e mostra até dez caminhos em conflito. A execução normal
atualiza os recursos. `--force` pode salvar backup em
`.pbai4devs/.local/sync-backup.<id>` antes de reparar caminhos gerenciados.
Conflitos protegidos continuam bloqueados.
O sync direto usa o mesmo diário da CLI para registrar a operação e proteger
o estágio temporário. Se houver uma pendência, pare os processos que escrevem
no projeto e consulte `npx @pathbit/agentdevkit recovery --json` na raiz
do projeto. Use o registro do projeto e a versão da CLI que iniciou a operação.
Conserve uma cópia dos arquivos atuais e compare as alterações com o backup
disponível. Depois de revisar a operação pendente, consulte a geração e o ID
novamente e execute `npx @pathbit/agentdevkit recovery resolve <geração> <id>`.
Em seguida, execute `npx @pathbit/agentdevkit doctor` e confira o plano com
`npx @pathbit/agentdevkit sync --dry-run --json`. Um diário inválido exige
revisar suas evidências e bloqueia a resolução.
O script recusa atualizar ou remover um arquivo quando identifica mais de um
hardlink ou não consegue verificar uma contagem válida. Isso pode bloquear a
operação em sistemas de arquivos que não fornecem a contagem. A conferência não
impede alterações concorrentes após a leitura;
interrompa outros processos antes de sincronizar.
O `--check` informa hardlinks e contagens não verificadas nos caminhos que
planeja alterar; a situação pode mudar antes da aplicação.
Em atualizações no macOS e Linux, o estágio copia os metadados nativos
suportados e verifica a cópia antes da publicação. No macOS, ACLs que negam
escrita, flags de proteção ou consultas inconclusivas bloqueiam a operação;
ACLs legíveis e xattrs são preservados quando a verificação nativa passa.
Remoções com metadados que seriam perdidos continuam bloqueadas. ACLs de
diretórios e alterações concorrentes após a verificação não são cobertas.
Um caminho informado após falha pode conter dados parciais ou de outra origem;
preserve-o e revise antes de qualquer recuperação.
No macOS, um destino de backup com ACL herdada ou consulta inconclusiva é
recusado antes da cópia. A pasta vazia é informada para revisão; a inspeção não
garante privacidade contra alterações concorrentes nem cobre outros sistemas.
As consultas Git desativam rastreamentos herdados somente nos subprocessos, sem
alterar a configuração do usuário. Leituras ainda podem atualizar metadados
de acesso do sistema de arquivos.
O [comando agêntico](../../commands/sync/COMMAND.md) usa a CLI. Consulte
`sync --dry-run --json`, aplique `sync` e confira `sync --check`. O script
direto também recompõe o manifesto quando o projeto tem uma configuração
versionada. Em instalações legadas, seu `--check` usa o manifesto existente.
Recursos nativos compatíveis podem receber um bloco curto com a referência ao
hub. O estado guarda o hash do bloco e permite edições externas. Um bloco
alterado permanece protegido mesmo com `--force`. Links humanos continuam
opacos. Um subagente próprio em `.zcode/agents/<nome>.md` é preservado por
inteiro quando ocupa o caminho que o kit usaria.
Instalações legadas do Gemini CLI podem ter uma contribuição do kit no
`prompt` TOML. O sincronizador reconhece seu formato na migração.
O sync direto recusa linhas do manifesto que apontam para `.gemini`, inclusive
em configurações manuais. Em instalações antigas, revise o plano de
`agentdevkit update` conforme a [migração de clientes][migration].
Arquivos próprios da equipe permanecem no projeto.

Metadados vêm da fonte ou do YAML nativo declarado no manifesto. Regras exigem
`trigger` válido; `glob` exige `globs`. Origens nativas precisam pertencer ao
catálogo; resultados, caches e pastas temporárias não entram nos índices.
O tratamento dos gatilhos do Copilot e a migração conservadora de instruções
antigas estão descritos em [Compatibilidade](../../COMPATIBILITY.md).

`mirrors.conf` define `agent|pasta|layout`, pode ajustar cada tipo com
`format|pasta|tipo|formato` e registrar `discovery|.agents|antigravity`.
`grouped` preserva a árvore; `flat` retira categorias; `file` preserva
categorias e usa `nome.md`. `mdc`, `instructions`, `prompt` e `agent-file` produzem as
extensões nativas; `none` desativa a derivação do tipo na rota indicada.
Com `agents none`, o manifesto mantém apenas o catálogo do hub e as
instruções comuns. Sem Antigravity na seleção, o Codex usa `.agents`
apenas para skills.
`fallback|destino|origem|skills` usa o destino para cada skill cuja rota de
origem estiver obstruída. A descoberta gera os três manifestos JSON do Antigravity.
Veja os motivos e limites em [Compatibilidade](../../COMPATIBILITY.md).

## Seleção de clientes

Em um clone com a pasta de recursos versionada, registre a seleção em
`.pbai4devs/project.json`.

```json
{
  "schemaVersion": 1,
  "language": "pt",
  "clients": ["codex"]
}
```

Execute `node .pbai4devs/scripts/sync-agents/SCRIPT.mjs` na raiz.
O script lê os clientes do arquivo compartilhado e gera os apontamentos com
Node e os recursos locais do projeto. A seleção pode ser reaplicada em um
clone limpo com `--check` para conferir e a execução normal para aplicar.
Para mudar os clientes da equipe, edite o arquivo compartilhado. A nova
seleção retira apontamentos obsoletos de autoria comprovada e preserva os
arquivos humanos de entrada.

Em instalações com seleção local, use `agentdevkit agents <lista>` para trocar
a seleção, ou `agents add <id>` e `agents remove <id>` para ajustá-la. O
manifesto gerado acompanha essas operações da CLI. Sem `mirrors.conf`,
o sincronizador gera a política de `templates/clients/ADAPTERS.json` a
partir da seleção salva. Um estado legado sem seleção usa `all`. Um
projeto sem configuração compartilhada, manifesto e estado instalado gera
apenas os recursos comuns.
Em instalações antigas, use `agentdevkit update` para revisar a migração
do manifesto Antigravity ou a retirada dos apontamentos legados do Kimi.

O sync direto preserva as regras humanas de ignore e o índice Git. O bloco
legado da versão 0.0.21 em `.git/info/exclude` pode ser migrado quando houver
prova de autoria e uma única worktree. O original fica em
`.git/info/agentdevkit-ignore-migrations/`.
Apontamentos e artefatos podem ficar visíveis; confira o status antes de
adicionar arquivos. O diagnóstico informa arquivos privados expostos e blocos
antigos no exclude que ainda possam afetar outras worktrees.
Entradas novas usam os templates; hashes em `state/derived.json` permitem
atualizar arquivos gerados e blocos separadamente, preservando alterações humanas.
Uma referência CRLF já equivalente à saída esperada pode ser mantida intacta,
sem bloco duplicado ou adoção de propriedade. Se houver divergência com um
registro derivado, o check direto informa o conflito e a API pode retornar
`line-ending-diverged`. A normalização não autoriza sobrescrita.
`--check` somente verifica; não altera o índice. Regras Claude remanescentes
após desmarcar o cliente geram aviso e falha no check, pois ainda podem estar
ativas. Confira-as antes de removê-las. Um link, erro ou limite de varredura
também deixa o escopo não verificado. Possíveis links em exemplos Markdown
podem gerar aviso conservador; o arquivo não é adotado por isso.
Apontamentos obsoletos podem ser removidos quando a propriedade é comprovada;
arquivos e pastas próprios, inclusive os adicionais dentro do mesmo recurso,
devem permanecer.
O estado derivado registra remoções comprovadas para reconciliá-las no próximo
`update`; campos adicionais existentes no estado são preservados.

[migration]: ../../COMPATIBILITY.md#migrar-pastas-legadas

[reading-en]: ../../../../../.pbai4devs/scripts/sync-agents/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/scripts/sync-agents/README.md
