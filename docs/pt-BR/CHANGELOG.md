---
description: Alterações verificáveis por versão do AgentDevKit.
---

# Changelog

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## 0.0.46

- Comandos `mcp list`, `mcp add`, `mcp set` e `mcp remove` e a sincronização de
  servidores MCP. O pacote 0.0.45 não os tem e responde `E_ARGS`. Ele também
  não lê um projeto instalado ou atualizado pela 0.0.46 (`E_STATE`).
- Os testes dos scripts do kit não são mais instalados nos projetos. `update`
  remove os que uma versão anterior instalou. Uma pasta `tests/` com arquivo
  seu ou editado fica inteira, porque os testes importam uns aos outros; os
  editados aparecem em `preserved`. Os exemplos de `test-browser` passaram
  de `tests/` para `assets/`.
- O pacote npm não leva mais `docs/`; os links dos READMEs e do
  `CONTRIBUTING.md` dele apontam para o GitHub.
- Selecionar o Claude de novo depois de desmarcá-lo volta a funcionar quando
  as regras preservadas em `.claude/rules/` continuam iguais: o estado mantém
  o registro delas em `retained`.
- Em um projeto com `project.json` sem `.pbai4devs/.gitignore`, `sync` e
  `update` criam o arquivo, e `sync --check` passa a concordar com o script
  `sync-agents --check`.
- `init` em uma pasta que só tem `.pbai4devs/project.json` instala o hub.
  Antes falhava com `E_UPGRADE` ou `E_OPERATION`.
- A linha do bloco gerenciado nos arquivos de instruções sai no idioma do
  projeto, e `doctor --lang` muda só o idioma da resposta.
- Os comandos sugeridos que gravam o idioma (`sync` e `update`) usam o idioma
  do projeto, não o de `--lang` em `doctor`, `document` ou `mcp`.
- No OpenCode, revisor, arquiteto e planejador passam a usar só leitura,
  busca e skills. Validador, auditor de segurança, engenheiro de QA e
  analista de performance pedem aprovação para as demais ferramentas. Antes,
  uma ferramenta MCP gravava arquivos sem aprovação nesses agentes. Ler fora
  do projeto passa a ser negado nos três primeiros e a pedir aprovação nos
  outros quatro.
- O assistente do primeiro uso não pergunta mais o objetivo. `--purpose` é
  opcional e só muda o próximo passo indicado.
- `sync --check` lista os caminhos que mudariam, como `--dry-run`.
- `--json` não traz mais os campos que eram sempre vazios: `untrackedPaths`,
  `localIgnore.edits` e `localIgnore.missing`.
- O script `sync-agents --check` termina com 0 em uma pasta sem Git e
  avisa quando a pasta do projeto mudou de caminho.
- `doctor` e `sync --check` concluem com código 0 e um aviso em uma pasta sem
  Git. Antes terminavam com código 1 e o item `git-pending`. `doctor --json`
  informa a situação em `localIgnore.status`.
- `--version` imprime uma linha. O próximo passo continua em
  `--version --json`.
- `sync`, `update`, `lang` e `agents` em uma pasta sem o kit informam que o
  projeto ainda não foi inicializado e indicam `init`.
- `tools` com chamada inválida termina com código 2 e `E_ARGS`. O script
  `prepare-tools`, chamado diretamente, termina com 64 nesse caso. O
  código da própria ferramenta em `tools run` é mantido.
- Uma saída fechada cedo, como em `agentdevkit doctor | head -1`, deixa de
  imprimir o stack trace de `EPIPE`.
- Um projeto movido ou copiado sem recuperação pendente volta a aceitar os
  comandos, com um aviso. `recovery --json` informa a pasta anterior em
  `recovery.movedFrom`.
- O inspetor registra pastas além de seis níveis em `scan.depthLimited` e em
  avisos `depth-limit`, sem marcar o inventário como truncado. `next` escolhe
  a etapa e cita a primeira pasta que ficou sem ler.
- A remoção do bloco gerenciado de um arquivo de instruções remove também as
  quebras de linha que o kit escreveu em volta dele.
- `npm run build` e os testes de pacote funcionam com npm 12.
- `AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS` ajusta o limite de 60 s da conferência
  de sincronização do script `check-resources`.
- A documentação está em inglês, com versões em português do Brasil e em
  espanhol, inclusive os do kit (`docs/pt-BR/kit/` e `docs/es/kit/`).
  `npm run check` exige as três e confere as âncoras dos links e a estrutura
  das traduções. Nomes de arquivos e âncoras de várias páginas mudaram.
- O guia da CLI mostra os valores de `--purpose` e usa `[diretório]` como a
  ajuda da CLI.
- README e guias usam `@latest` ou `<versão>` no lugar do número da versão.
- Os guias ficaram mais curtos. A instalação por GitHub Packages está em
  `docs/maintainers/packages.md`, as garantias e os limites em
  `docs/maintainers/limits.md` e o uso no checkout em
  `docs/maintainers/development.md`.
- `INSTRUCTIONS.md` do kit usa tabelas, e a entrada gerada no `AGENTS.md` tem
  três linhas.
- `next-steps` usa o idioma pedido no `AGENTS.md` em vez de ler o arquivo
  de estado inteiro.

## 0.0.45

- O diagnóstico de regras de ignore fica restrito à worktree selecionada.
- Worktrees registradas dentro do projeto deixam de gerar bloqueios no
  diretório pai. No macOS e no Linux, o diagnóstico reconhece exceções de
  compilação com nomes comprovados em subprojetos. Regras que podem reabrir
  artefatos locais continuam sendo sinalizadas.

## 0.0.44

- A atualização confere no próprio checkout os links de comandos para
  documentação e scripts do projeto que ficam fora do hub.
- A sincronização direta converte o formato legado dos comandos do Copilot
  em skills locais. O diagnóstico lista os prompts preservados que podem
  manter visível o aviso de migração do VS Code.
- No macOS, a limpeza dos prompts gerados aceita o atributo de
  proveniência atribuído pelo sistema. Arquivos com outros atributos
  continuam sujeitos à revisão.

## 0.0.43

- `init`, `sync` e `update` deixam de criar `.agent-tests/`. O kit guarda
  novos diários e backups em `.pbai4devs/.local/` e continua lendo diários antigos.
- `.pbai4devs/project.json` permite recriar a seleção de agentes em um clone
  limpo. `sync` usa as fontes do repositório. `update` atualiza as fontes do kit
  com propriedade comprovada e reaplica a seleção do projeto.
- Comandos do Copilot passam a ser skills acionadas manualmente em
  `.github/skills/`, dentro do projeto.

## 0.0.42

- O `init` e o `update` no macOS aceitam a proveniência que o sistema adiciona
  a um arquivo novo. A CLI continua verificando ACLs, flags e atributos
  presentes na origem.

## 0.0.41

- Os comandos dos READMEs em português, inglês e espanhol usam esta versão
  nos exemplos do npmjs e do GitHub Release.
- O verificador de publicação aceita a resposta de metadados do npm 12
  e confere o tarball com a integridade aprovada no CI.
- A documentação apresenta o npmjs como caminho principal e explica
  as opções de instalação pelo GitHub.

## 0.0.40

- O CI de integração e a publicação passam pela branch `main`.

## 0.0.39

- O assistente de instalação exibe uma lista marcável de agentes. Use
  `agents --select` para editar a seleção em um terminal interativo.
- O começo rápido mostra como simular a instalação, selecionar um cliente
  e fazer a primeira consulta em projetos novos ou existentes.
- `next --intent run` indica arquivos de referência para escolher o comando da
  equipe. O inventário reconhece mais formas de projeto e orienta o preparo
  por Compose sem executar comandos da aplicação.
- `init --local` ignora arquivos ainda não rastreados em `.pbai4devs` com
  uma regra no próprio hub. Atualizações e sincronizações mantêm a escolha.
- O CI testa a preservação de arquivos e do índice Git em projetos de várias
  linguagens, documentação, pastas vazias e monorepos.
- Cancelar o assistente preserva os arquivos e retorna o código 130. O menu
  continua visível quando a saída de erro está redirecionada.
- A instalação rejeita um arquivo no caminho de destino e detecta se outro
  processo substituiu o diretório desde a prévia interna da operação.
- O diagnóstico aceita exceções comprovadas para diretórios de compilação e
  ainda sinaliza arquivos privados que possam ficar visíveis no Git.

## 0.0.38

- A prévia no macOS informa bloqueios de metadados antes de aplicar a
  instalação, a atualização ou a sincronização.

## 0.0.37

- Gera subagentes nativos do ZCode com ferramentas explícitas por função e
  preserva perfis próprios do projeto quando ocupam o mesmo caminho.
- Distingue os recursos de projeto e pessoais do Copilot, ajusta seu modelo
  de ignore e exclui pastas de agentes da detecção da aplicação.
- Centraliza a orientação para migrar do Gemini CLI e corrige os exemplos de
  pastas geradas. Preserva as entradas que o Antigravity continua usando.

## 0.0.36

- Retira o Gemini CLI da seleção e da geração de recursos. Na atualização,
  remove referências comprovadamente gerenciadas e preserva arquivos próprios
  do projeto. O Antigravity continua usando `GEMINI.md`.
- Pergunta quais clientes vão usar o kit e salva a escolha por projeto.
  Sem seleção explícita ou salva, prepara a estrutura compartilhada.
  `agents add` e `agents remove` ajustam a seleção existente.
- Apresenta uma matriz de funcionalidades e reúne licenças e créditos no
  guia de plugins. OpenSpec e dotcontext MCP são integrações opcionais.
- Organiza instalação, sincronização e CLI em módulos com responsabilidades
  específicas. Conserva os pontos de entrada e o formato do estado local.
- Enxuga as skills de entrega, validação, sincronização e ferramentas.
  Comandos e manuais concentram procedimentos e decisões por caso.
- Revisa a documentação de primeiro uso e a referência de manutenção para
  conectar instalação, configuração, validação e atualização.

## 0.0.35

- O primeiro uso identifica se a equipe quer configurar agentes, planejar,
  executar ou documentar um sistema existente.
- `document` reúne evidências locais e gera um rascunho Markdown ou JSON.
- O fluxo de documentação por módulo liga fontes, testes e lacunas aos
  documentos que o projeto já mantém.

## 0.0.34

- Guia a verificação no terminal da instalação até a próxima etapa do projeto.
- Indica um plano somente leitura quando a sincronização precisa de revisão.
- Oferece `next --integrations` antes e depois da instalação para localizar
  onde consultar BMad, OpenSpec, GitHub Spec Kit, TLC e Dotcontext.
- Explica no GitHub e no npm quando usar o kit e quando aproveitar referências
  de outro método, com exemplos para projetos novos e existentes.

## 0.0.33

- Migra referências antigas do Claude cuja origem e conteúdo são comprovados.
- Retira adaptadores aposentados da seleção padrão e limpa seus apontamentos
  gerados. Antigravity usa `.agents` e Kimi usa `.kimi-code`.
- Migra o bloco conhecido do AgentDevKit 0.0.21 em `.git/info/exclude` quando há
  uma única worktree. Preserva a ordem das regras ativas e registra uma cópia
  local do arquivo original.
- Preserva lançadores locais e reaproveita os que já correspondem ao gerador.

## 0.0.32

- Conecta planejamento, implementação, validação e revisão por critérios de
  aceite, com instruções mais curtas e pontos de entrada por intenção.
- Reaproveita planos aprovados, respeita a stack do projeto existente e
  informa como preparar o destino local das evidências da revisão.
- Permite verificar o kit instalado via npm sem depender de um executável
  global e exige os testes nativos do sincronizador no Linux.
- Repete uma vez a verificação de proteção de arquivo no Windows quando ela
  excede o tempo limite. Recusas explícitas continuam interrompendo a operação.
- Valida instalação e atualização com o pacote candidato local e audita os
  recibos de recuperação e a proveniência da matriz de projetos.

## 0.0.31

- No Windows, seleciona uma versão do Node com a correção de remoção em
  caminhos Unicode. O mínimo na série LTS 24 é 24.13.1.
- Registra operações de instalação e sync em um diário local. Após uma falha,
  preserva o estado parcial, indica a cópia anterior e exige revisão para
  retomar as alterações.
- Prepara substituições no estágio privado da operação e verifica se o volume
  permite publicar os arquivos. As verificações de metadados incluem os
  atributos estendidos no Linux e as permissões de arquivos no Windows.
- A revisão de segurança prioriza as correções pela exposição e pelo impacto,
  cita a evidência de cada achado e registra verificações pendentes.
- Confere os blobs staged do arquivo e dos atributos Git antes de aceitar uma
  referência gerenciada que difere apenas por CRLF; não executa filtros locais.
- Corrige a identificação de projetos sem Git quando as mensagens locais do
  Git estão traduzidas; erros e interrupções continuam bloqueando a operação.
- Preserva comandos Gemini existentes com bloco sem propriedade comprovada e
  permite instalar os demais recursos sem adotar esse arquivo.
- Evita repetir a referência quando um prompt Gemini existente corresponde
  integralmente ao gerado, preservando o arquivo sem reivindicar propriedade.
- Mantém `{{args}}` coerente entre a CLI e o sync direto em comandos Gemini
  compartilhados, sem duplicar o marcador presente no texto humano.

## 0.0.30 — 2026-11-14

- Melhora a detecção de Node e npm com preloads que escrevem na saída, sem
  alterar `NODE_OPTIONS`; respostas ambíguas bloqueiam o download.
- Acrescenta uma matriz reproduzível de projetos novos e existentes, com
  snapshots por etapa e resultados mantidos em diretórios temporários.

## 0.0.29 — 2026-11-14

- Oferece `--raw` para separar a saída do script dos metadados do kit, com
  os limites de instrumentação do ambiente documentados.
- Esclarece a preservação do índice em consultas sem escrita de `git-commit`.

## 0.0.28 — 2026-11-14

- Encadeia preparo do runtime, diagnóstico e execução por `--executar`, com
  plano somente de leitura e opção de não instalar o runtime.
- Rejeita alvos inválidos antes de preparar o ambiente e reconhece o primeiro
  Node compatível no PATH; documenta os limites de saída e isolamento.

## 0.0.27 — 2026-11-14

- Esclarece que desativar locks opcionais não garante a preservação dos bytes
  do índice Git e orienta a interromper consultas sem método seguro comprovado.
- Delimita a garantia do teste de consultas à fixture realmente exercitada.

## 0.0.26 — 2026-11-14

- Preserva os bytes do índice nas consultas do gate para os casos suportados e
  recusa configurações que não consegue verificar com segurança.
- Exige cobertura e comparação dos arquivos preparados em `check-commit`;
  bloqueia flags, nomes, modos e transformações não comprovados.
- Aguarda a decisão antes de editar documentos com contradições não resolvidas.

## 0.0.25 — 2026-11-14

- Verifica a cobertura e o conteúdo revisado antes de um merge fast-forward;
  bloqueia situações que o gate não consegue comprovar.
- Esclarece a validação na origem e a interrupção do merge quando o gate falha.
- Amplia as provas de preservação em projetos existentes e explica os limites
  do campo `preserved`. Os projetos de exemplo gerados continuam locais.

## 0.0.24 — 2026-11-14

- Preserva catálogos, configuração e blocos existentes sem comprovação de
  propriedade, inclusive ao usar `--force` ou sincronização direta.
- Mantém o estado coerente quando a sincronização atualiza saídas gerenciadas.
- Acrescenta testes de colisão, arquivos idênticos e preservação do índice Git.

## 0.0.23 — 2026-11-13

- Corrige a resolução de destinos inexistentes diretamente sob a raiz.
- Aceita aliases temporários confiáveis do macOS e recusa destinos que
  atravessam links humanos, inclusive os indicados por variáveis de ambiente.
- Orienta roadmap e spec antes da configuração técnica e acrescenta uma
  verificação do estado antes da implementação.
- Aplica a verificação também aos especialistas e orienta consultas Git que
  preservam os bytes do índice.

## 0.0.22 — 2026-11-13

- Descoberta de skills do Codex sem duplicação, com alternativa segura quando a
  rota principal está obstruída.
- Sincronização e atualização reconciliam o estado sem substituir recursos ou
  metadados humanos.
- Scripts reconhecem caminhos por aliases e exemplos de maturidade usam saídas isoladas.
- Testes ampliados para combinações de clientes, projetos existentes e
  preservação do Git.

## 0.0.21 — 2026-11-13

- Criação automática da tag da versão após aprovação da matriz de CI.
- Publicação acionada pela automação com proteção contra colisões de tags.

## 0.0.20 — 2026-11-13

- Atualização da ferramenta agent-browser compatível com sua distribuição atual.
- Orientações para consultar e recuperar versões pelas tags publicadas.

## 0.0.19 — 2026-11-13

- Pastas dos clientes são ignoradas localmente por padrão, com exceções do projeto.
- O índice Git e os arquivos já rastreados permanecem intactos.

## 0.0.18 — 2026-11-13

- Sincronização preserva recursos próprios, colisões e alterações humanas.
- Limpeza de recursos obsoletos exige comprovação de propriedade.
- Comandos e efeitos sobre arquivos, índice e backups documentados.

## 0.0.17 — 2026-11-13

- A pasta compartilhada de estado passa a se chamar `.pbai4devs/state`.
- Instalações existentes migram os dados sem alterar o índice ou o ignore.

## 0.0.16 — 2026-11-13

- Testes portáteis distribuídos entre jobs para Windows e macOS.
- Diagnósticos de subprocessos e espera do CI melhorados para releases.
- Instruções para recuperar o artefato da tentativa correta do CI.

## 0.0.15 — 2026-11-13

- Especialistas e skills para arquitetura, backend, frontend, QA e performance.
- Revisão de código e validação adversarial orientadas por evidências.
- Delegação de tarefas independentes com responsabilidades e limites claros.
- Preservação de arquivos e configurações existentes coberta por integração.
- Permissões de somente leitura do revisor compatíveis com OpenCode V2.
- Testes portáveis com concorrência limitada e diagnóstico de falhas da CLI.

## 0.0.14 — 2026-11-12

- O `.gitignore` da raiz pertence ao projeto e não é alterado pelo kit.
- Exclusões locais ficam no Git e conflitos são informados antes da instalação.
- Projetos sem Git recebem orientação para ativar a proteção após `git init`.
- Negação ambígua, blocos antigos e artefatos rastreados recebem diagnóstico.

## 0.0.13 — 2026-11-12

- Proteção de caches de agentes mesmo com negações genéricas no `.gitignore`.
- Matriz de compatibilidade ampliada para os sete projetos públicos solicitados.
- Dois exemplos reproduzíveis com produto, design e três specs testadas.

## 0.0.12 — 2026-11-12

- Entradas e recursos existentes recebem referências em blocos próprios do kit.
- Texto, metadados e alterações humanas são preservados nas atualizações.
- Comandos Gemini recebem complementos dentro do prompt TOML.
- Arquivos mistos não são desindexados nem ignorados como se fossem do kit.
- Título principal do README: Pathbit AI - AgentDevKit.

## 0.0.11 — 2026-11-12

- Skills de segurança incluídas nas instalações, com revisão e correção guiadas.
- Agentes, comandos e regras conectados em fluxos de entrega e auditoria.
- Gitleaks, OSV-Scanner e Opengrep locais, com versões e hashes revisados.
- Auditoria offline e preparo explícito de bases, sem conta de análise externa.
- Relatórios redigidos, testes reais dos scanners e preservação de recursos próprios.
- Curadoria de ferramentas e skills com licenças, fontes e limites documentados.

## 0.0.10 — 2026-11-12

- Mesmo pacote publicado no npm e GitHub Packages, com versão e bytes iguais.
- Instalação via npx nos dois registries, com credenciais isoladas por destino.
- Guias de pré-requisitos para Windows, macOS e Linux, incluindo Node/npm.
- README, wiki e notas de release com os dois caminhos de instalação.
- Diagnóstico de mapeamentos antigos de registry sem apagar configurações.

## 0.0.9 — 2026-11-12

- Links e configurações humanos preservados na instalação dos agentes.
- Colisões com recursos nativos próprios não são sobrescritas pelo kit.
- Sincronização mantém recursos humanos, inclusive com `--force`.
- Caminhos preservados são informados sem registrar propriedade indevida.
- Matriz OSS verifica agentes preexistentes e sincronização independente.
- Inventário e fluxo documental exigem leitura e complementos sem substituição.
- Exercícios documentais cobrem projetos reais e um projeto vazio.

## 0.0.8 — 2026-11-11

- Preservação de arquivos humanos que parecem apontamentos gerados.
- Conflitos de ignore recusados antes das gravações e rollback revisado.
- Permissões mantidas em atualização, backup e restauração de arquivos.
- Caminhos simbólicos de ferramentas bloqueados antes de escrita externa.
- Argumentos de ferramentas preservados após `--`; ajuda sem projeto válido.
- Verificação de artefatos com nomes próprios, arquivos e regras aninhadas.

## 0.0.7 — 2026-11-11

- Artefatos de testes e pastas temporárias protegidos em projetos existentes.
- Regras locais respeitam o escopo do projeto e as exceções do usuário.
- Teste opt-in em clones reais, com commits fixos e comparação de arquivos.
- Relato explícito de bloqueios por links simbólicos preexistentes.

## 0.0.6 — 2026-11-11

- Metadados npm com autoria PathBit, palavras-chave e licença MIT.
- README público sem frontmatter, com links absolutos para o GitHub.
- Licença canônica instalada no hub, preservando a licença do consumidor.
- Verificação de versão estável, consumo anônimo e atualização do router.

## 0.0.5 — 2026-11-11

- Documentação organizada em guias, produto e manutenção, com índices próprios.
- Instalação e próximos passos usam o pacote nomeado no npm público, sem login.
- Notas e guias apontam para o registro e sua página de versões.
- Publicação verifica instalação, diagnóstico e sincronização sem autenticação.
- Publicação prioriza o secret `NPMJS_TOKEN`; sem token, usa OIDC.

## 0.0.4 — 2026-11-11

- Código em `src/`, testes em `tests/` e publicação em `scripts/release/`.
- Exemplos completos em `examples/generated/`, com guia versionado e comandos.
- Preparação dos exemplos sem depender de pastas geradas na raiz.
- Relatórios de exemplos atualizados, sem reutilizar resultados antigos.
- Guia rápido de desenvolvimento e automações npm para verificar e empacotar.
- Compatibilidade de instalação, atualização e publicação mantida.

## Distribuição no GitHub Packages

- Pacote único `@pathbit/agentdevkit` instalável pelo registro com npx.
- Publicação do artefato verificado e retomada para tags existentes.
- Documentação de autenticação e acesso aos pacotes.

## 0.0.3 — 2026-11-11

- Fontes do produto, testes e automações concentrados em `.pbai4devs`.
- Saídas de agentes e preferências locais fora do versionamento.
- Layouts de clientes declarativos e entradas geradas com preservação humana.
- Bootstrap JavaScript e uso de npx mantido, sem scripts shell próprios.
- CI dividido por responsabilidade e release reutilizando artifact aprovado.

## 0.0.2 — 2026-11-11

- Seleção persistente de agentes na instalação e no comando `agents`.
- Instalação e sincronização limitadas aos clientes escolhidos e dependências.
- Remoção de apontamentos desmarcados com preservação de arquivos próprios.
- Pacotes verificados como artifacts do CI e geração manual pelo Actions.
- Releases reutilizam o pacote testado, com verificação de checksum.
- Formulários de bugs e melhorias e modelo de pull request.
- Wiki organizada por tarefa: instalação, CLI, fluxo, recursos e recuperação.
- Guias de ferramentas, testes, arquitetura, contribuição e releases.

## 0.0.1 — 2026-11-11

- Extração das fontes compartilhadas para o repositório AgentDevKit.
- Origem `.pbai4devs` com skills, regras, comandos, modelos e testes.
- Documentação inicial em português, com entradas em inglês e espanhol.
- CLI para instalar, atualizar, diagnosticar e indicar próximos passos.
- Testes de distribuição para preservar projetos e excluir artefatos locais.

Os resultados de validação ficam em relatórios ignorados e no CI, separados
deste registro das funcionalidades entregues.

[reading-en]: ../../CHANGELOG.md
[reading-pt]: CHANGELOG.md
[reading-es]: ../es/CHANGELOG.md
