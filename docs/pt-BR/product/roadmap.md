---
description: Entregas publicadas, especificações e próximos passos do AgentDevKit.
status: vigente
---

# Roadmap

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

O AgentDevKit compartilha recursos entre agentes e os instala em projetos
novos ou existentes, preservando os arquivos da equipe. O trabalho segue
produto, experiência, design, arquitetura, roadmap, spec, implementação e revisão.
O [PRD](prd.md), a [UX da CLI](ux-ui.md) e o [design técnico](design.md)
estão registrados como aprovados; isso não substitui os testes de cada entrega.

Este roadmap organiza o que já foi especificado e o que falta verificar.
`[x]` identifica uma **release publicada**; não significa que todos os
critérios das specs tenham sido novamente auditados. `[-]` indica trabalho em
andamento; `[ ]`, trabalho pendente. Os resultados dependem das evidências e
do ambiente indicado, não apenas de uma marcação neste documento.

## Entregas publicadas

As releases de `v0.0.1` a `v0.0.45` constam no [GitHub][releases]. O
[changelog][changelog] detalha cada versão; a tabela agrupa as entregas para
facilitar a leitura. As versões registram comportamento histórico e não
substituem as decisões mais recentes do projeto.

| Estado | Versões | Entrega | Especificações relacionadas |
| --- | --- | --- | --- |
| [x] | 0.0.1–0.0.3 | Distribuição, seleção de clientes e fontes compartilhadas. | [0.0.1][v1], [0.0.2][v2], [0.0.3][v3] |
| [x] | 0.0.4–0.0.6 | Estrutura do projeto, exemplos, registros, licença e apresentação. | [GitHub Packages][packages], [0.0.4][v4], [0.0.5][v5], [0.0.6][v6] |
| [x] | 0.0.7–0.0.10 | Projetos existentes, preservação, coexistência e dois registries. | [0.0.7][v7], [0.0.8][v8], [0.0.9][v9], [dois registries][dual], [0.0.10][v10] |
| [x] | 0.0.11–0.0.13 | Segurança local, integração aditiva e provas em projetos reais. | [segurança][security], [integração][additive], [projetos reais][real] |
| [x] | 0.0.14–0.0.16 | Preservação do ignore da raiz, especialistas e CI portátil. | [ignore do projeto][project-ignore], [desenvolvimento][development], [CI][ci] |
| [x] | 0.0.17–0.0.21 | Migração de estado, sincronização, ignore local histórico e tags. | [estado][state], [sincronização][sync], [ignore de clientes][client-ignore], [ferramenta][tool], [tags][tags] |
| [x] | 0.0.22–0.0.23 | Descoberta, preservação, destinos e ordem de implementação. | [descoberta][discovery], [destinos][targets], [ordem][order] |
| [x] | 0.0.24–0.0.27 | Proteção de conteúdo humano, revisão, índice e limites de consultas Git. | [descoberta][discovery], [sincronização][sync] |
| [x] | 0.0.28–0.0.30 | Preparo e execução de scripts, bootstrap e matriz de projetos. | [desenvolvimento][development], [descoberta][discovery] |
| [x] | 0.0.31–0.0.33 | Diário de recuperação, revisão por critérios e migração de adaptadores. | [recuperação][recovery], [diário][journal], [escopo Claude][claude-scope] |
| [x] | 0.0.34 | Jornada guiada e referências a métodos já presentes no projeto. | [experiência guiada][guided] |
| [x] | 0.0.35 | Inventário e jornada de documentação de sistemas existentes. | [documentação de legado][legacy-doc] |
| [x] | 0.0.36–0.0.38 | Seleção de clientes salva por projeto, retirada do Gemini CLI, subagentes nativos do ZCode e prévia de bloqueios de metadados no macOS. | [changelog][changelog] |
| [x] | 0.0.39–0.0.42 | Lista marcável de agentes, `init --local`, integração e publicação pela `main`, npm 12 e proveniência do macOS. | [changelog][changelog] |
| [x] | 0.0.43–0.0.45 | Seleção versionada em `project.json`, diários e backups em `.pbai4devs/.local/`, comandos do Copilot como skills e diagnóstico de ignore por worktree. | [changelog][changelog] |

A [spec inicial][v1] organiza a primeira entrega; as demais estão no
[índice de specs][specs]. Uma spec aprovada registra escopo, não comprova por
si só que seus critérios continuam atendidos em todas as versões ou clientes.
O [controle das specs](spec-audit.md) reúne o estado da auditoria de cada uma.

## Prioridades e pendências

| Frente | Próxima verificação |
| --- | --- |
| Preservação e recuperação | Revalidar os critérios das specs de recuperação com as provas de Git, metadados e concorrência para cada plataforma. [Controle das specs](spec-audit.md) |
| Clientes, comandos e recursos | Conferir mudanças de descoberta, metadados e compatibilidade no cliente afetado e testar a preservação ao atualizar instalações existentes. [Compatibilidade](../../../.pbai4devs/COMPATIBILITY.md) |
| Sincronização MCP | Aprovar a proposta de fonte compartilhada e sincronização para os harnesses selecionados. [Spec MCP](../specs/mcp-harness-sync/SPEC.md) |
| Documentação de sistemas existentes | Verificar a ligação entre inventário, comportamento do código e provas por fluxo. [Guia](../guides/documentation.md) |
| Pipeline e distribuição | Executar as provas do commit candidato e comparar o artefato aprovado nos dois registries quando houver uma nova versão. [Manutenção](../maintainers/maintenance.md) |

## Dependências para uma próxima publicação

1. Concluir os ajustes e resolver os critérios pendentes das specs afetadas.
2. Testar o estado final e registrar evidências, limitações e revisão independente.
3. Aprovar a matriz de CI e verificar o artefato candidato antes da publicação.
4. Definir a próxima versão e publicar release e pacotes associados à sua tag;
   comparar os artefatos publicados e testar sua instalação nos dois registros.

Nenhuma versão ou data futura é presumida. A aprovação de uma spec ou a
existência de uma tag não substitui os testes da alteração em andamento.

## Evolução contínua

O registro de validações de candidatas anteriores saiu deste arquivo; consulte
`git log -p -- docs/product/roadmap.md`.

- [ ] Revisar as specs e os critérios afetados pela política atual de Git,
  mantendo o histórico das releases e sem declarar critérios antigos aprovados
  por equivalência. Registrar decisões e dependências antes de novos incrementos.
- [ ] Evoluir skills, perfis e provas de arquitetura, backend, frontend, QA,
  segurança, revisão e performance conforme necessidades comprovadas. Usar
  subagentes disponíveis e revisão adversarial quando o escopo permitir.
- [ ] Aperfeiçoar o fluxo de configuração, produto, UX, design, arquitetura e
  specs: reunir dúvidas no início, respeitar dependências e validar critérios
  antes de implementar. Templates devem apoiar decisões sem inventar produto.
- [ ] Validar seleção e sincronização dos clientes suportados nas interfaces
  disponíveis, inclusive Copilot e Antigravity. Fontes compartilhadas permanecem
  no hub; recursos e configurações preexistentes do usuário são preservados.
- [ ] Verificar detecção e instalação de Node.js quando ausente, conforme o
  sistema, e instalação, atualização e diagnóstico das ferramentas por comandos
  reproduzíveis. Orientar testes reais de navegador e desktop quando aplicáveis;
  versionar o código dos testes e manter resultados e projetos temporários fora
  do Git.
- [ ] Manter instalação, pré-requisitos, comandos, solução de problemas e
  publicação coerentes com o comportamento efetivo. [Issues][issues] e
  [contribuições][contributing] podem propor melhorias; cada entrega exige
  escopo e validação próprios.
- [-] Continuar verificando CI em Linux, macOS e Windows e o fluxo de tag,
  release e publicação nos dois registries com o mesmo artefato aprovado.
  O build local preserva uma saída anterior divergente e a verificação prepara
  cópia separada. As suítes de release passaram no macOS e Linux; `full` foi
  simulado. Windows, Actions real e publicação do estado atual estão pendentes.

### Itens em aberto do registro anterior

Enunciados dos itens que estavam pendentes ou em andamento no registro de
candidatas anteriores, na ordem original. Limites e evidências de cada um
estão no histórico Git indicado acima; use as frentes de prioridades e as
evidências da versão correspondente para decidir o que ainda precisa ser
verificado.

Preservação e confiabilidade:

- [-] Validar e entregar a correção local da divergência entre o sync da CLI e o
  sincronizador direto.
- [-] Verificar a integração dos
  [registros de recuperação](../specs/recovery-records/SPEC.md), do
  [diário em disco](../specs/disk-journal/SPEC.md) e do
  [backup e manifesto](../specs/recovery-manifest/SPEC.md) no instalador e
  no sync.
- [-] Corrigir a criação de temporários para não ampliar o modo de arquivos
  existentes; a [spec](../specs/sync-permissions/SPEC.md) registra provas e
  limites.
- [-] Concluir e revisar as alterações locais de `init`, `update`, `sync`,
  diagnóstico e auditoria.
- [-] Validar a
  [recuperação conservadora](../specs/conservative-recovery/SPEC.md)
  implementada no instalador e na sincronização.
- [-] Garantir proteção e diagnóstico dos backups que podem conter dados
  privados.
- [-] Verificar a preservação de metadados nativos de arquivos existentes nas
  plataformas suportadas.
- [-] Diagnosticar registros derivados divergentes sem substituir TOML humano.
- [-] Aplicar a decisão atual: novas operações não devem alterar a configuração
  Git, editar `.git/info/exclude` nem criar ou alterar ignores na raiz ou nos
  clientes.
- [-] Validar os ajustes de regras do Copilot e a preservação de regras e
  metadados humanos.
- [-] Corrigir o
  [escopo de regras Claude](../specs/claude-rule-scope/SPEC.md) e migrar
  apontamentos sem ampliar ativação nem apagar conteúdo humano.
- [-] Validar a skill de implementação em clientes reais.
- [-] Comprovar criação e uso de skills em sessões distintas.
- [-] Verificar compartilhamento entre clientes.
- [-] Ao criar agente com YAMLs nativos, usar o `sync` da CLI para recompor o
  manifesto e verificar o frontmatter gerado.
- [ ] Revisar conflitos e apontamentos desatualizados na sincronização do
  checkout de desenvolvimento, sem apagar conteúdo ou exclusões Git existentes.
  A situação depende dos arquivos e configurações locais de cada ambiente.
- [ ] Executar a suíte completa do estado final, incluindo o pacote instalado, e
  acompanhar a matriz real em Linux, Windows e macOS. Os casos NTFS, skips,
  volumes sem hardlinks e limites de concorrência devem ter resultado explícito.
- [-] Verificar backups, operação pendente e revisão do estado parcial na
  candidata de recuperação conservadora.
- [ ] Atualizar a documentação e registrar evidências e revisão independente do
  diff final antes de criar commit, tag ou publicar uma nova versão.

Provas em projetos e clientes:

- [-] Ampliar os testes em projetos vazios e existentes, inclusive arquivos de
  agentes próprios, staged, colisões, seleção de clientes e operações repetidas.
- [ ] Repetir as provas em projetos públicos reais, com revisões fixas e o
  pacote candidato. O comando `test:oss` é separado de `npm test`; registrar
  projetos, versões, resultados e bloqueios sem incluir clones ou relatórios no
  Git.
- [ ] Conferir o inventário dos catálogos contra as fontes reais antes de medir
  cobertura; reconstruir índices em cópias de teste, preservando o checkout.
- [ ] Manter uma matriz por projeto, cliente e skill ou perfil aplicável, com
  versão, recurso carregado, resultado e evidência. Distinguir estrutura,
  descoberta e execução real; registrar bloqueios e casos não aplicáveis.
  Combinações de seleção não substituem provas de execução em cada cliente.
- [ ] Manter as evidências da instalação `0.0.21` em projeto-alvo
  separadas das alterações futuras do kit; antes de nova aplicação, conferir
  novamente arquivos existentes, índice e `.gitignore` do projeto. Localizar e
  tornar consultável o relatório dessa instalação sem expor dados privados.

[Wiki](../README.md) · [Produto](README.md) · [Specs][specs] ·
[Processo de release](../maintainers/maintenance.md)

[releases]: https://github.com/pathbit/AgentDevKit/releases
[issues]: https://github.com/pathbit/AgentDevKit/issues
[contributing]: ../CONTRIBUTING.md
[changelog]: ../CHANGELOG.md
[specs]: ../specs/README.md
[v1]: ../specs/v0.0.1/SPEC.md
[v2]: ../specs/v0.0.2/SPEC.md
[v3]: ../specs/v0.0.3/SPEC.md
[packages]: ../specs/github-packages/SPEC.md
[v4]: ../specs/v0.0.4/SPEC.md
[v5]: ../specs/v0.0.5/SPEC.md
[v6]: ../specs/v0.0.6/SPEC.md
[v7]: ../specs/v0.0.7/SPEC.md
[v8]: ../specs/v0.0.8/SPEC.md
[v9]: ../specs/v0.0.9/SPEC.md
[dual]: ../specs/dual-registry/SPEC.md
[v10]: ../specs/v0.0.10/SPEC.md
[security]: ../specs/security-ecosystem/SPEC.md
[additive]: ../specs/additive-integration/SPEC.md
[real]: ../specs/real-projects/SPEC.md
[project-ignore]: ../specs/project-ignore/SPEC.md
[development]: ../specs/development-ecosystem/SPEC.md
[ci]: ../specs/ci-resilience/SPEC.md
[state]: ../specs/state-directory/SPEC.md
[sync]: ../specs/safe-synchronization/SPEC.md
[client-ignore]: ../specs/client-ignore/SPEC.md
[tool]: ../specs/tool-release/SPEC.md
[tags]: ../specs/automatic-release-tags/SPEC.md
[discovery]: ../specs/discovery-preservation/SPEC.md
[targets]: ../specs/target-paths/SPEC.md
[order]: ../specs/preimplementation-order/SPEC.md

[recovery]: ../specs/conservative-recovery/SPEC.md
[journal]: ../specs/disk-journal/SPEC.md
[claude-scope]: ../specs/claude-rule-scope/SPEC.md
[guided]: ../specs/guided-experience/SPEC.md
[legacy-doc]: ../specs/legacy-documentation/SPEC.md

[reading-en]: ../../product/roadmap.md
[reading-pt]: roadmap.md
[reading-es]: ../../es/product/roadmap.md
