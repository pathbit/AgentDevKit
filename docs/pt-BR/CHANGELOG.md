---
description: Alterações verificáveis por versão do AgentDevKit.
---

# Changelog

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## 0.1.2

- Cada um dos 11 agentes agora define seu papel e os limites das ferramentas
  do Claude em `AGENT.md`. O Claude recebe o papel diretamente. Configurações
  próprias em `claude.yaml` continuam tendo prioridade.
- O diagnóstico do ambiente conta os hooks configurados por evento sem
  executá-los nem imprimir comandos. Confira a ativação no Claude Code.
- A matriz de projetos distingue comandos e skills homônimos no Copilot e
  verifica se os comandos exigem invocação manual.
- O CI divide as verificações de clientes no Windows e recria o pacote
  após a aprovação das verificações obrigatórias, inclusive em uma repetição
  parcial.

## 0.1.1

Esta versão de manutenção mantém a CLI e o kit compartilhado sem alterações.

- A automação de tags agora consulta os jobs de CI em lotes menores e repete
  as requisições que falham antes de decidir se deve publicar um pacote.
- As verificações da documentação agora reconhecem comentários HTML de várias
  linhas e atributos entre aspas nos títulos.
- Os testes verificam se o macOS preserva arquivos protegidos durante as
  atualizações e executam cada cenário de preservação do Git em um projeto
  temporário próprio.

## 0.1.0

O kit agora é em inglês primeiro: nomes de pastas, agentes, comandos, skills e
regras, mensagens dos scripts e documentos estão em inglês. As mensagens da CLI
e os documentos também existem em português do Brasil e em espanhol. Esta
versão inclui o que tinha sido preparado como 0.0.46, que nunca foi publicada.

### Antes de atualizar

- **Idioma.** Instalações novas começam em inglês; passe `--lang pt` ou
  `--lang es` para outro idioma. Uma instalação existente mantém o dela.
- **Os nomes antigos deixam de funcionar.** Não há atalhos: `/proximos-passos`
  agora é `/next-steps`. Atualize seus documentos e automações com as
  [tabelas de nomes antigos e novos](#nomes-antigos-e-novos).
- **Atualize juntos todos que usam o projeto.** A 0.0.45 não lê um projeto
  instalado ou atualizado pela 0.1.0 (`E_STATE`, ou `E_SOURCE_LOCK` em um
  clone). Depois de baixar uma atualização já commitada, rode `sync` com a
  0.1.0.
- **Clone sem estado.** O Git ignora `.pbai4devs/state/agentdevkit.json`. Em um
  projeto sem `.pbai4devs/source-lock.json`, `init` e `update` param com
  `E_EARLIER_STATE` e não mudam nada, e o mesmo faz o `sync` sem
  `.pbai4devs/project.json`. Copie o arquivo de estado do computador onde o kit
  foi instalado, ou rode `npx @pathbit/agentdevkit@0.0.45 init` com os mesmos
  `--agents` e `--lang` em uma pasta vazia e copie o arquivo de estado dela.
  Depois rode `update --dry-run` e `update`.

### O que o `update` faz com uma instalação anterior

- Substitui os arquivos do kit que você não editou.
- Move um recurso que você editou, com a pasta dele, para o nome novo, depois
  de um backup. Só o campo `name` e os links para caminhos renomeados mudam. Um
  nome novo já ocupado é relatado como conflito.
- Remove os arquivos de agente com nomes antigos quando consegue provar que o
  kit os escreveu, mesmo commitados e mesmo em um clone sem registro deles.
  Mantém os demais e os lista em `keptMirrors`. Só o `update` os relata.
- Reescreve no Markdown do hub os links que apontam para caminhos renomeados,
  inclusive os das suas regras e os links para uma pasta renomeada.
- Mantém um `state/configuracao/ESTADO.md` existente. Instalações novas usam
  `state/configuration/STATE.md`. Chaves e status antigos no cabeçalho dos seus
  documentos continuam sendo lidos.
- Grava `mirrors.conf` no lugar de `espelhos.conf` e o acrescenta ao bloco do
  kit em `.pbai4devs/.gitignore`.

### Limites conhecidos da atualização

- **`.claude/rules/git/RULE.md` versionado**, de uma versão inicial: em um
  projeto sem `.pbai4devs/project.json`, o `update` para; com ele, `doctor` e
  `sync --check` terminam com 1. Apague o arquivo com `git rm`, faça o commit e
  rode `update` de novo. Em um projeto com `project.json`, `git rm --cached` não
  basta.
- **Scripts do kit editados** mantêm o código antigo e podem dar resultados
  errados sem acusar erro. O `update` os lista em `keptScripts`. Tire sua cópia
  do projeto, rode `update` e reaplique a alteração.
- **Referência Claude editada de uma regra renomeada**, em `.claude/rules/`:
  sem `project.json`, o `update` para até você tirar o arquivo; com ele, o
  arquivo é mantido.
- **Script de ferramenta editado à mão**
  (`.pbai4devs/tools/<name>/SCRIPT.mjs`): o `update` para com `E_OPERATION`.
  Tire o arquivo e rode `update` de novo.

### O que mudou

- Novos comandos `mcp list`, `mcp add`, `mcp set` e `mcp remove`, e a
  sincronização de servidores MCP.
- Os scripts do kit informam chaves e valores em inglês no JSON; ajuste o que
  os interpreta. As flags dos scripts agora são `--execute`, `--preparation` e
  `--target-branch`; `--executar`, `--preparacao` e `--destino` continuam
  valendo.
- `review-delivery` também lê specs em espanhol.
- Quando o estado não pode ser lido, as mensagens saem no idioma da instalação.
- No OpenCode, `reviewer`, `architect` e `planner` só podem ler, buscar e usar
  skills. `validator`, `security-auditor`, `qa-engineer` e
  `performance-analyst` pedem aprovação para as demais ferramentas.
- `doctor`, `sync --check` e o script `sync-agents --check` deixam de falhar em
  uma pasta sem Git. `sync --check` lista os caminhos que mudariam.
- `--json` não traz mais `untrackedPaths`, `localIgnore.edits` nem
  `localIgnore.missing`, que eram sempre vazios.
- `--version` imprime uma linha. `--purpose` é opcional. Uma chamada inválida de
  `tools` termina com 2 e `E_ARGS`.
- Um projeto movido ou copiado volta a aceitar os comandos, com um aviso. Uma
  pasta que só tem `.pbai4devs/project.json` pode ser instalada com `init`.
- Os testes dos scripts do kit não são mais instalados nos projetos. O `update`
  remove os antigos, menos de uma pasta `tests/` com arquivo seu ou editado.
  Os exemplos de `test-browser` passaram de `tests/` para `assets/`.
- Correções: selecionar o Claude de novo depois de removê-lo, o `.gitignore` do
  hub que faltava em projetos versionados, o idioma do bloco gerenciado e dos
  comandos sugeridos, a saída fechada cedo (`EPIPE`) e a indicação de `init` em
  uma pasta sem o kit. O inspetor lista em `scan.depthLimited` as pastas além
  de seis níveis.
- O pacote npm não leva mais `docs/`. `npm run build` funciona com npm 12.
- Os guias ficaram mais curtos, e o `INSTRUCTIONS.md` usa tabelas.
- `AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS` muda o limite de 60 s da conferência de
  sincronização.

### Nomes antigos e novos

Nomes que não mudaram, como as skills `git-*`, não aparecem. As skills do
Copilot chamadas `command-<name>` acompanham os nomes dos comandos.

#### Agentes

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `analista-performance` | `performance-analyst` | `especialista-frontend` | `frontend-specialist` |
| `arquiteto` | `architect` | `implementador` | `implementer` |
| `auditor-seguranca` | `security-auditor` | `planejador` | `planner` |
| `documentador` | `documenter` | `revisor` | `reviewer` |
| `engenheiro-qa` | `qa-engineer` | `validador` | `validator` |
| `especialista-backend` | `backend-specialist` | | |

#### Comandos

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `atualizar-documentacao` | `update-documentation` | `proximos-passos` | `next-steps` |
| `atualizar-ferramentas` | `update-tools` | `revisar-entrega` | `review-delivery` |
| `auditar-seguranca` | `audit-security` | `sincronizar` | `sync` |
| `diagnosticar` | `diagnose` | `status-roadmap` | `roadmap-status` |
| `documentar-legado` | `document-legacy` | `testar-navegador` | `test-browser` |
| `implementar-entrega` | `implement-delivery` | `validar-entrega` | `validate-delivery` |
| `instalar-ferramentas` | `install-tools` | `verificar-agentes` | `check-agents` |
| `planejar-entrega` | `plan-delivery` | `verificar-dependencias` | `check-dependencies` |
| `preparar-dev` | `prepare-dev` | `verificar-segredos` | `check-secrets` |
| `preparar-seguranca` | `prepare-security` | | |

#### Regras

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `ambiente-local` | `local-environment` | `proximos-passos` | `next-steps` |
| `documentacao` | `documentation` | `qualidade` | `quality` |
| `estrutura` | `structure` | `seguranca` | `security` |
| `execucao-local` | `local-execution` | | |

#### Skills

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `atualizar-documentacao` | `update-documentation` | `gerenciar-roadmap` | `manage-roadmap` |
| `avaliar-arquitetura` | `assess-architecture` | `implementar-backend` | `implement-backend` |
| `avaliar-performance` | `assess-performance` | `implementar-frontend` | `implement-frontend` |
| `configurar-projeto` | `configure-project` | `implementar-spec` | `implement-spec` |
| `corrigir-vulnerabilidade` | `fix-vulnerability` | `modelar-ameacas` | `model-threats` |
| `criar-agente` | `create-agent` | `planejar-qa` | `plan-qa` |
| `criar-comando` | `create-command` | `preparar-dev` | `prepare-dev` |
| `criar-design-doc` | `create-design-doc` | `preparar-ferramentas` | `prepare-tools` |
| `criar-prd` | `create-prd` | `proximos-passos` | `next-steps` |
| `criar-recurso` | `create-resource` | `revisar-autorizacao` | `review-authorization` |
| `criar-regra` | `create-rule` | `revisar-codigo` | `review-code` |
| `criar-skill` | `create-skill` | `revisar-seguranca` | `review-security` |
| `criar-spec` | `create-spec` | `sincronizar-agentes` | `sync-agents` |
| `criar-ux-ui` | `create-ux-ui` | `usar-skills-externas` | `use-external-skills` |
| `documentar-legado` | `document-legacy` | `validar-adversarial` | `validate-adversarially` |
| `executar-script` | `run-script` | `verificar-trabalho` | `verify-work` |

#### Pastas de categoria de skills

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `arquitetura` | `architecture` | `projeto` | `project` |
| `desenvolvimento` | `development` | `qualidade` | `quality` |
| `produto` | `product` | `seguranca` | `security` |

#### Pastas de scripts

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `auditar-seguranca` | `audit-security` | `revisar-entrega` | `review-delivery` |
| `diagnosticar-ambiente` | `diagnose-environment` | `sincronizar-agentes` | `sync-agents` |
| `executar-script` | `run-script` | `testar-infraestrutura` | `test-infrastructure` |
| `gerenciar-skills-externas` | `manage-external-skills` | `testar-maturidade` | `test-maturity` |
| `inspecionar-projeto` | `inspect-project` | `testar-navegador` | `test-browser` |
| `preparar-ferramentas` | `prepare-tools` | `verificar-configuracao` | `check-configuration` |
| `reunir-contexto-spec` | `gather-spec-context` | `verificar-recursos` | `check-resources` |

#### Pastas de templates

| Antes | Agora | Antes | Agora |
| --- | --- | --- | --- |
| `ambiente-local` | `local-environment` | `plano-implementacao` | `implementation-plan` |
| `comando` | `command` | `readme-pasta` | `folder-readme` |
| `configuracao` | `configuration` | `readme-projeto` | `project-readme` |
| `configuracao-raiz` | `root-config` | `revisao-entrega` | `delivery-review` |
| `contribuicao` | `contributing` | `revisao-seguranca` | `security-review` |
| `instrucoes-agentes` | `agent-instructions` | `seguranca` | `security` |
| `levantamento-legado` | `legacy-survey` | | |

#### Arquivos do hub

| Antes | Agora |
| --- | --- |
| `COMPATIBILIDADE.md` | `COMPATIBILITY.md` |
| `espelhos.conf` | `mirrors.conf` |
| `state/configuracao/ESTADO.md` | `state/configuration/STATE.md` |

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
