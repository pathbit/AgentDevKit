---
description: O que o AgentDevKit garante ao alterar um projeto e os limites conhecidos, por tema.
---

# Garantias e limites conhecidos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Referência para investigar um caso de borda. Os procedimentos ficam na
[solução de problemas](../guides/troubleshooting.md); aqui está o que o kit
garante, o que não garante e o que ainda está pendente.

## Falha pendente: escritor concorrente na pasta de backup

- **Estado:** correção completa pendente.
- **O que acontece:** em uma fixture, um processo com acesso à pasta de backup
  trocou um diretório ancestral por um link durante o `sync` e causou a criação
  de um arquivo fora do projeto.
- **Como evitar:** não deixe outro processo escrever na pasta de backup durante
  `init`, `update` ou `sync`. O modo `0700` não impede outro processo do mesmo
  usuário.
- **Relacionado:** uma edição concorrente depois da verificação do conteúdo
  pode fazer o `sync` informar como válido um backup alterado. Confira o backup
  antes de recuperar arquivos.

## Diário de recuperação

- `recovery.backup` indica a pasta do snapshot da operação pendente.
  `manifest.json` relaciona caminhos, ações planejadas, tipos e modos
  observados às cópias numeradas em `blobs/`. Ausências planejadas também
  constam do manifesto. O caminho informado pode apontar para uma pasta ainda
  ausente.
- Na pasta da operação, ao lado de `snapshot/` e `stage/`, `root.json`
  identifica o ancestral existente e os componentes da raiz que faltavam no
  início.
- Quando o projeto já existe no primeiro uso, o diário fica em
  `.pbai4devs/.local/agentdevkit/recovery/`. O kit continua a ler diários
  existentes em `.agent-tests/agentdevkit/recovery/`.
- Para um projeto ainda ausente, o kit cria a reserva no ancestral existente
  mais próximo, em uma pasta `.agentdevkit-recovery-<hash>`, e continua a
  consultá-la ali depois da criação do projeto. Se o ancestral pertencer a
  outro repositório Git, confira as regras de ignore desse repositório antes
  de preparar um commit: o backup pode conter o conteúdo anterior de arquivos
  do projeto.
- `E_RECOVERY_UNCERTAIN` na gravação do recibo final: um recibo `done` íntegro
  pode estar visível quando a sincronização posterior do diretório falhou. A
  próxima reserva confere os bytes do recibo e solicita de novo a
  sincronização disponível na plataforma. No Windows, a confirmação abrange o
  arquivo; a permanência da entrada de diretório após perda de energia
  continua sem comprovação.
- O diário admite até 4.000 registros e 1 MiB de conteúdo de registros.
  `E_RECOVERY_LIMIT` indica que o espaço restante não comporta uma operação
  completa. Ainda falta um procedimento de manutenção para retomar gravações
  nesse limite.
- A publicação dos registros usa hardlinks no mesmo volume. Se o volume não os
  suportar, a operação falha e os arquivos existentes são preservados.

## Backups

- No POSIX, o instalador cria cada raiz de backup com acesso restrito e
  preserva o modo dos arquivos copiados. Se o sistema de arquivos informar
  permissões amplas para a nova pasta, a operação falha com `E_BACKUP` antes da
  cópia.
- No macOS, antes de copiar dados para um backup novo, a aplicação recusa a
  pasta se ela tiver ACL listada ou se a consulta falhar. Essa verificação não
  comprova privacidade contra alterações concorrentes ou em outros sistemas.
- ACLs, acesso privilegiado, troca concorrente de pastas e Windows exigem
  verificação própria: não assuma sigilo apenas pelos bits POSIX.
- Após uma falha, os caminhos informados para revisão podem incluir uma cópia
  parcial, um caminho ausente ou dados de outra origem. A presença deles não
  comprova que o backup está completo ou íntegro.

## ACLs e atributos estendidos

- Atualizações usam a cópia nativa da plataforma para preservar os metadados
  suportados; falhas detectadas durante a cópia interrompem a publicação.
- macOS: ACLs legíveis e xattrs são mantidos. ACLs que negam escrita, flags de
  proteção, metadados cuja leitura falha ou consultas inconclusivas bloqueiam
  a alteração. A verificação não cobre ACLs de diretórios nem todos os
  filesystems.
- macOS: a remoção de um arquivo com atributos estendidos pode retornar
  `E_PROTECTED_METADATA` com `metadataReason: xattr-present`. No macOS ARM, o
  bloqueio foi reproduzido na atualização de 0.0.36 para 0.0.37 e em
  `agents remove` após uma instalação nova da 0.0.37; os arquivos gerados
  tinham o atributo `com.apple.provenance`. Preserve os arquivos e os
  atributos durante a revisão.
- macOS: fora da atualização com cópia nativa, a aplicação recusa arquivos com
  ACL listada (`acl-present`) ou com consulta inconclusiva (`acl-unverified`); o
  plano informa esses bloqueios nos arquivos afetados. A proteção não cobre
  alterações concorrentes após a consulta.
- Linux: a cópia pede ao `cp` que preserve xattrs e o verificador compara os
  atributos quando `getfattr` está disponível. Sem essa ferramenta, a cópia
  pode prosseguir com aviso, mas a preservação não foi verificada de forma
  independente.
- NTFS: a atualização abre o arquivo original com acesso exclusivo, confere as
  identidades e os hashes do original e da proposta e grava no fluxo
  principal. O arquivo mantém identidade, DACL e fluxos alternativos. Uma
  interrupção durante a gravação pode deixar conteúdo parcial: consulte o
  diário e compare o destino com o backup antes de retomar o trabalho.
- Remoções, diretórios, mudanças simultâneas e ACLs no Windows têm limites
  próprios: mantenha uma cópia verificada dos dados importantes antes de
  recuperar arquivos.

## Estágio temporário e publicação

- Se o planejamento encontrar um caminho incerto no estágio temporário, o kit
  pode manter e informar a pasta inteira no diretório temporário do sistema.
  Ela pode conter cópias de arquivos do projeto, e um caminho informado como
  incerto pode já não existir. O sigilo depende das permissões e ACLs do
  ambiente.
- Uma falha na aplicação ou no `sync`, antes ou depois da tentativa de
  publicar, pode deixar um temporário no estágio privado da operação.
- Quando o planejamento do estágio falha e a tentativa de removê-lo também
  falha, `planInstallation` preserva a cadeia da falha principal em `cause` e
  disponibiliza a falha de limpeza em `cleanupError`, propriedade não
  enumerável. Esse valor pode conter mensagens e caminhos sensíveis:
  inspecione-o apenas localmente. A saída JSON da CLI informa a falha de limpeza
  com mensagem fixa. Quando a remoção final é a única falha, seu valor fica em
  `cause`.
- A substituição exige que o estágio e o destino permitam a mesma operação de
  publicação. Se o sistema recusar a substituição entre montagens com `EXDEV`,
  preserve o backup e consulte o diário antes de tentar de novo.
- No macOS, `/tmp` e `/var/folders` são aceitos quando forem os aliases de
  sistema esperados. Destinos que atravessam links humanos continuam
  recusados, inclusive quando apontados por `TMPDIR`, `TEMP` ou `TMP`.

## Fronteiras Git

- O `sync` escolhe o nome completo do backup antes de verificar o índice, de
  modo que um submódulo irmão não relacionado pode coexistir com ele. O
  instalador ainda pode recusar submódulos dentro da pasta de backups por
  precaução.
- `--check` não reserva o nome que será usado em outra execução.
- Se a fronteira com outro repositório surgir durante a operação, ela pode
  parar parcialmente aplicada e preservar os caminhos informados, sem reverter
  o que já foi feito.
- Um índice com nomes que não podem ser decodificados como UTF-8 pode impedir
  a operação por precaução, mesmo quando o caminho problemático não está
  relacionado.
- No Windows, nomes curtos NTFS podem apontar para nomes diferentes. Quando a
  identidade de caminhos preparados não pode ser verificada, o kit pode
  indicar `E_STAGED` mesmo para arquivos aparentemente independentes. Sistemas
  de arquivos remotos podem ter aliases próprios que essa verificação não
  identifica em todos os casos.

## Concorrência

- As verificações não são atômicas com outras alterações no sistema de
  arquivos. A verificação e a remoção ou restauração de um arquivo são
  operações separadas: uma edição concorrente exatamente nesse intervalo
  ainda pode ser perdida.
- Antes de aplicar alterações, o instalador recusa arquivos com múltiplos
  hardlinks detectados ou cuja contagem não possa ser verificada. A contagem é
  conferida de novo antes da escrita, o que não elimina alterações concorrentes
  entre a conferência e a operação. O plano informa esses bloqueios; uma mudança
  posterior exige nova verificação.
- Após uma falha, a recuperação tenta preservar e informar caminhos cuja
  identidade não pôde ser comprovada. O número de identidades acompanhadas é
  limitado; sob pressão de descritores, outras alterações também podem ser
  preservadas. Com um limite muito baixo de descritores, como 32, a operação
  pode falhar: revise os caminhos informados e aumente o limite.

## Estado e registros de remoção

- `removed-file-unverified`: um registro de remoção em `derived.json` não tem
  entrada no estado instalado. Se a entrada existir com hash diferente, o
  estado é inválido e a CLI retorna `E_STATE`. O sincronizador direto também
  avisa.
- Se o planejamento falhar depois da leitura, o `sync --check` indica que a
  observação foi anterior à falha; erros antes da leitura ainda podem
  ocultá-la.
- O kit conserva registros desconhecidos e bloqueia alterações no alvo
  identificado pela mesma grafia, inclusive com `--force`. A comparação de
  aliases e a reconciliação automática da migração ainda não estão completas.
- `E_MIGRATION_REVIEW`: a migração automática do caso em que o registro de
  remoção corresponde ao estado, o alvo está ausente e seria recriado ainda
  não está disponível.

## Arquivos humanos, blocos e links

- Nomes de entradas com caixa diferente são reaproveitados quando há uma única
  opção. Configurações que não são instruções não recebem mesclagem
  arbitrária.
- Recursos nativos humanos são preservados, inclusive com `--force` e nomes
  iguais aos do kit. A revisão de arquivos desconhecidos continua necessária,
  inclusive com `--force`.
- Um exemplo com possível link à origem pode gerar aviso conservador: a
  detecção não interpreta todas as construções Markdown nem atribui
  propriedade ao arquivo.
- Arquivos mistos não passam a pertencer ao kit. A visibilidade deles para o
  Git depende da regra aplicada à pasta do cliente.
- `preserved` lista caminhos próprios encontrados no planejamento ou em
  colisões, sem inventariar rotas não examinadas, como um fallback não
  utilizado. Um formato não suportado ou um bloco alterado é informado.
- A preservação de links não autoriza trocar arquivos gerenciados por links.
  Links em caminhos já pertencentes ao kit, no hub, no estado ou em
  ferramentas continuam sujeitos à recusa de segurança.
- Se um recurso for retirado, somente o bloco comprovado dele é removido; o
  texto humano fica.
- Destinos dentro de `.git`, `node_modules` ou `.pbai4devs` são recusados,
  inclusive com variações de maiúsculas e minúsculas.

## Regras Claude legadas

- Ao atualizar uma instalação antiga com regras Claude, a CLI pode preservar
  as regras e recusar a operação por escopo ou metadados não verificados,
  inclusive com `--force`. Revise os arquivos indicados, suas fontes e
  dependências; não apague as regras para contornar a recusa.
- Um hash registrado não comprova os metadados atuais nem a ativação efetiva
  no cliente. Uma regra preservada pode continuar ativa globalmente.
- Na migração da 0.0.21, o kit atualiza referências Claude globais com origem
  comprovada. A referência Git antiga só é retirada quando o conteúdo exato é
  comprovado e o caminho está fora do índice.
- Uma referência Markdown existente, integralmente idêntica à gerada e sem
  registro anterior, é preservada e pode satisfazer a descoberta sem ser
  adotada. Registros históricos de remoção seguem a política anterior e
  exigem revisão.

## Clientes: formatos e comportamento observado

Complementa a [compatibilidade][compat], que é o texto lido pelos agentes: aqui
ficam o histórico de versões, os relatos de teste e os detalhes por cliente.
Os padrões de caminho e as fontes de cada cliente estão em `formats` e
`sources`, em [ADAPTERS.json][adapters].

- **Entradas.** `GEMINI.md` importa `AGENTS.md`; `CLAUDE.md` aponta para esse
  mesmo guia.
- **Recursão.** O kit mantém o layout que cada fornecedor documenta e não
  presume recursão em agentes ou comandos quando só há documentação de
  arquivos diretos. MiniMax, Copilot CLI/SDK e DeepSeek usam filhos
  imediatos; ZCode exige skills planas em plugins.
- **Codex.** Com só o Codex selecionado, `.agents` recebe apenas as skills.
  Se essa rota estiver obstruída, a skill usa `.codex/skills`, reconhecida
  pelo carregador do Codex 0.171.0. Uma rota preservada não recebe
  apontamentos novos: no Zod, `.codex/skills` continua apontando para as
  skills do projeto e o Codex recebe o kit em `.agents/skills`. Quando a rota
  principal volta, os apontamentos alternativos obsoletos só saem com
  propriedade comprovada; com as duas rotas obstruídas, a operação informa o
  conflito sem substituí-las. Os perfis Markdown em `.codex/agents` servem
  para consulta. [Carregador][codex-roots] · [Subagentes][codex-agents]
- **Claude.** O cliente documenta skills no nível `skills/nome` e descoberta
  recursiva em `.claude/agents/`; o kit usa agentes planos. Apenas `paths`
  delimita uma regra em `.claude/rules`; referências sem esse campo entram no
  contexto inicial. A versão `0.0.21` gerou apontamentos condicionais sem
  `paths`; com eles, uma sessão carregou regras `manual`, `model_decision` e
  `glob` na inicialização. Hoje o sync gera regras globais apenas para
  `always_on` e exige `paths` explícito e válido para `glob`. Referências
  legadas não comprovadas são preservadas e exigem revisão. A migração e a
  recuperação concorrente ainda precisam de validação completa nas
  plataformas suportadas. [Memória][claude-memory] ·
  [Subagentes][claude-agents] · [Nomes repetidos][claude-skills]
- **Cursor.** Na versão publicada `0.0.21`, a regra Git usa
  `alwaysApply: true`, embora a origem indique decisão por relevância; pelas
  [regras do Cursor][cursor-rules], isso a aplica em todas as sessões. As
  versões seguintes alinham o metadado; confira a versão instalada antes de
  confiar no escopo pretendido.
- **Copilot, pastas.** Os recursos de projeto ficam em `.github/skills/`,
  `.github/agents/` e `.github/instructions/`; a entrada de instruções é
  `AGENTS.md` ou `.github/copilot-instructions.md`. A configuração da CLI no
  projeto fica em `.github/copilot/`, no checkout local; a pessoal, em
  `~/.copilot/` ou no diretório indicado por `COPILOT_HOME`. A seleção
  `copilot` registra `.vscode` para diagnóstico, sem criar a pasta.
  [Skills][cp-skills] · [Configuração da CLI][cp-config] ·
  [Instruções][cp-instructions]
- **Copilot, regras.** `always_on` usa `applyTo: '**'` e `glob` conserva o
  padrão da regra. Nos pacotes npm `0.0.21` e `0.0.30`, regras geradas sem
  YAML do cliente usam `applyTo: '**'` qualquer que seja o `trigger`: uma
  regra manual ou com glob pode alcançar escopo maior que o pretendido;
  atualize o kit e confira os metadados gerados. Em teste local, instruções
  sem `applyTo` também entraram no contexto inicial. O Copilot CLI não
  expande referências `@` dentro de `*.instructions.md`, e a inclusão por
  `@` é documentada para [arquivos de instruções específicos][cp-at], não
  para todo arquivo de agente. Em uma prova, o cliente anunciou descoberta
  contextual para um arquivo do glob, sem leitura observada da origem; em
  outra sessão, leu a fonte. O comportamento não é garantido em toda sessão.
- **Copilot com Claude.** O Copilot CLI pode receber referências equivalentes
  de `.claude/rules` e de `.github/instructions`; o suporte a instruções
  varia entre [ambientes do Copilot][cp-support]. Em teste local com Copilot
  CLI `1.0.109`, referências `.claude/rules` manuais e com glob também
  entraram no contexto inicial. Os metadados da rota Copilot não restringem
  as referências vindas de outros clientes.
- **Copilot, prompts.** Arquivos `.prompt.md` pertencem ao harness Local do
  VS Code, anunciado para remoção em fevereiro de 2027.
- **OpenCode.** Os perfis novos usam `permissions` do formato V2, com ações
  como `shell` e `edit`; o revisor anterior conserva o formato legado.
  Perfis que não editam fontes partem de uma regra `*`, porque ferramentas
  MCP e automações também gravam: sem terminal ela nega; com terminal, pede
  aprovação. Isso vale também para ler fora do projeto.
  Confira a [migração de permissões][opencode-permissions] na versão usada.
  Permissão de terminal não isola caminhos: o perfil e os scripts continuam
  responsáveis por respeitar o escopo autorizado.
- **Antigravity.** O cliente busca um nível por padrão. Os arquivos
  `.agents/skills.json`, `rules.json` e `agents.json` registram cada
  referência e o sincronizador os atualiza ao criar, mover ou remover
  recursos; não são os índices de mesmo nome em `.pbai4devs`. Comandos ficam
  como referências. O cliente lê `AGENTS.md` e `GEMINI.md` no projeto e usa
  `~/.gemini/config/` para preferências pessoais; equipes podem configurar
  pastas pessoais com `.gemini/config.json` no projeto. O Gemini CLI saiu da
  seleção na `0.0.36`. [Descoberta][antigravity] ·
  [Transição do Gemini CLI][gemini-transition]
- **ZCode.** Cada perfil do kit declara as ferramentas que sua função usa.
  [Subagentes][zcode-agents]
- **Kimi.** O cliente também aceita `.agents`. Comandos exigem configuração
  de plugin. [Agentes][kimi-agents]

[Voltar à manutenção](README.md)

[compat]: ../../../.pbai4devs/COMPATIBILITY.md
[adapters]: ../../../.pbai4devs/templates/clients/ADAPTERS.json
[codex-roots]: https://github.com/openai/codex/blob/rust-v0.171.0/codex-rs/ext/skills/src/host_roots.rs#L127-L164
[codex-agents]: https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents
[claude-memory]: https://code.claude.com/docs/en/memory
[claude-agents]: https://code.claude.com/docs/en/sub-agents#choose-the-subagent-scope
[claude-skills]: https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name
[cursor-rules]: https://cursor.com/docs/rules
[cp-skills]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills
[cp-config]: https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference
[cp-instructions]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions
[cp-at]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions#referencing-other-files
[cp-support]: https://docs.github.com/en/copilot/reference/custom-instructions-support
[opencode-permissions]: https://opencode.ai/docs/permissions/
[antigravity]: https://antigravity.google/docs/customization-discovery
[gemini-transition]: https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
[zcode-agents]: https://zcode.z.ai/en/docs/subagents#configuration-scope
[kimi-agents]: https://moonshotai.github.io/kimi-code/en/customization/agents.html

[reading-en]: ../../maintainers/limits.md
[reading-pt]: limits.md
[reading-es]: ../../es/maintainers/limits.md
