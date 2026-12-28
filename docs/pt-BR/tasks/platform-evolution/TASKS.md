---
description: Grupo de tarefas para a evolução e entrega do AgentDevKit.
status: em andamento
---

# Evolução da plataforma

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Este grupo reúne os pedidos de evolução; veja a [lista agrupada](GROUPS.md)
para prioridades e acompanhamento. Marque cada item concluído somente
após implementação e validação; preserve arquivos e configurações existentes.

## Validação atual

- O primeiro grupo da pipeline completa no macOS passou: 37 testes.
- O grupo seguinte encontrou falhas estritas já pendentes em recuperação,
  backup e metadados. A execução foi interrompida após identificá-las; os
  testes cancelados não são resultados de falha do produto.
- O perfil completo foi reordenado para executar recuperação estrita primeiro,
  mantendo as outras suítes obrigatórias depois dela. A suíte estrita atual no
  macOS terminou com 21 aprovados, 17 falhas e três ignorados; os grupos
  seguintes não foram executados. Os 32 testes da lógica da pipeline passaram
  em macOS e Linux. A suíte de falhas de remoção passou com 31 testes no macOS
  e Linux após a restauração deixar de apagar o arquivo antes de preparar a
  cópia anterior. A mudança reduz uma perda em falha de recriação, mas não
  resolve as corridas de substituição nem o restante do gate.
- O sync verifica novamente o conteúdo do backup após ajustar timestamps e
  interrompe a operação se detectar mudança no conteúdo ou horário de acesso.
  O cenário de edição nessa etapa passou em macOS e Linux, assim como um teste
  que simula alteração de horário. O Linux usa leitura sem atualização de
  acesso; a verificação pode recusar arquivos ou sistemas que não a permitam.
  A verificação não é atômica e não resolve a troca de ancestrais ou edições
  posteriores; Windows e outros filesystems permanecem não verificados. Um
  teste confirmou que a recusa da leitura sem atualização do acesso interrompe
  o sync e preserva o backup em revisão no Linux.
- Uma revisão independente apontou possíveis recusas legítimas em volumes
  que atualizam o horário de acesso ou negam `O_NOATIME`. A releitura Linux
  passou a abrir o descritor antes de aplicar permissões restritivas à cópia:
  em fixture com usuários distintos, o backup de arquivo legível somente pelo
  grupo foi produzido com o modo original antes da proteção posterior. O sync
  completo desse cenário ainda não é suportado: agora é recusado antes de
  escrever para evitar substituir um arquivo com outro proprietário ou sem
  leitura do proprietário. Outro teste revelou que o
  planejamento pode alterar um horário de acesso antigo antes do backup; essa
  preservação também continua pendente. Não há prova de Windows.
- A CLI e o sync direto verificam proprietário POSIX no planejamento e antes
  de aplicar. Em uma fixture Linux com usuários distintos, ambos recusaram a
  operação e preservaram o conteúdo e o índice; um teste simulado também
  cobriu mudança após o planejamento em macOS e Linux. Isso não comprova
  preservação de grupos, ACLs, mudanças simultâneas ou suporte no Windows.
- Uma revisão independente apontou que o rollback do sync remove um arquivo
  antes de recriá-lo. Um teste sintético confirmou, em macOS e Linux, que uma
  falha na recriação pode deixar o caminho ausente. A regressão está no grupo
  estrito; ainda falta corrigir a recuperação sem sobrescrever outro conteúdo.
  Uma tentativa de preparar a cópia e renomeá-la foi descartada: testes
  mostraram regressão na preservação de arquivos criados durante a restauração.
- O caminho normal de `sync --force` tem agora um teste ativo: a cópia anterior
  do catálogo foi conferida em macOS e Linux, com índice, regras Git e arquivo
  humano staged e unstaged preservados. Ele não cobre falha nem concorrência.
- Na instalação e no sync, uma troca do nome temporário detectada antes da
  limpeza agora interrompe a operação e preserva o substituto. O teste passa
  em macOS e Linux. Outro teste estrito reproduziu a perda quando a troca ocorre
  entre a verificação e a remoção: a proteção continua parcial e não atômica.
- No macOS, 25 testes de proteção confirmaram os casos cobertos de recusa
  diante de ACL ou atributos estendidos. Um experimento isolado com `cp -p`
  preservou uma ACL e um atributo sintéticos, tanto pela origem nominal quanto
  por um descritor herdado; reescrever a primeira cópia manteve os metadados.
  O experimento não executou o kit nem provou segurança contra concorrência,
  metadados arbitrários, recuperação ou portabilidade.
- Uma prova de referência de diretório após renomeação funcionou no Linux
  testado e retornou `ENOENT` no macOS testado. Não foi integrada ao produto;
  não prova proteção dos ancestrais nem compatibilidade com outros ambientes.
- No router, índice, `.gitignore`, configuração e exclusões Git mantiveram os
  hashes anteriores; a instalação candidata ainda apresenta conflitos e não
  está pronta para publicação como correção desses casos.
- A candidata passou a tratar uma barreira estrutural em regras Claude como
  conflito nas atualizações, preservando o motivo do caminho. Testes exercitam
  `doctor`, `update` e `--force` com link não gerenciado e Git staged. A
  instalação inicial mantém o comportamento aditivo; isso não resolve a
  migração dos outros conflitos nem prova segurança contra concorrência. A
  suíte Claude passou no macOS (37 testes) e no Linux (36, um ignorado).
  O diagnóstico da candidata no router ainda retorna pendências.
- Um diretório humano no nome de uma regra Claude antes causava erro genérico
  no planejamento. A candidata agora registra o diretório preservado e bloqueia
  a atualização; `init` continua adicionando o kit sem remover seu conteúdo.
  Uma fixture também verificou o caso de arquivo humano no lugar do ancestral.
  As suítes Claude e de coexistência passaram no macOS (52 testes); no Linux,
  a suíte Claude passou com 39 testes e um ignorado. Uma execução anterior foi
  descartada por coincidir com a edição do código durante o teste.

## Mapa dos pedidos

As mensagens foram consolidadas por assunto, inclusive decisões que substituíram
pedidos anteriores. O [roadmap](../../product/roadmap.md) mantém o histórico
das entregas; os itens numerados abaixo registram o andamento desta revisão.
Uma funcionalidade documentada ou publicada ainda precisa das provas indicadas.
O [inventário por recurso](RESOURCE-VALIDATION.md) mostra as provas individuais
registradas e as que ainda faltam para a versão `0.0.21`.

- **Segurança dos projetos:** integração aditiva, colisões, migração,
  recuperação e concorrência; preservar arquivos, índice e configuração Git.
  O `.gitignore` da raiz pertence ao projeto. Ver itens 1, 9 e 10.
- **Estrutura e clientes:** manter `.pbai4devs` como origem; selecionar clientes
  e gerar seus apontamentos, sem replicar ferramentas, scripts ou templates.
  Validar clientes e recursos nativos, inclusive Copilot e Antigravity. Itens 9
  e 10.
- **Fluxo de trabalho:** guiar configuração, produto, UX/design, arquitetura,
  roadmap, specs e implementação nessa ordem; reunir dúvidas antes do plano e
  conferir critérios de aceite. Não inventar conteúdo de produto. Ver evolução
  contínua no roadmap.
- **Especialistas e qualidade:** evoluir arquitetura, backend, frontend, QA,
  segurança, revisão e performance; usar subagentes quando disponíveis e provas
  adversariais proporcionais. Ver itens 2, 6 e 9.
- **Ferramentas e testes:** verificar instalação automática de Node ausente e
  instalação, atualização e validação das ferramentas em um comando por
  sistema; padronizar provas de navegador ou desktop quando cabíveis. Versionar
  testes e receitas; ignorar resultados, variações de caixa de `.playwright*`
  e clones ou projetos temporários. Ver evolução contínua no roadmap.
- **Distribuição e CI:** validar pacote e metadados, npm público e GitHub
  Packages, instaladores úteis, releases e tags da mesma versão; testar CI em
  Linux, macOS e Windows. Publicar nos dois registries após os gates e validar
  as instalações. Ver itens 4 e 8.
- **Documentação e comunidade:** manter README, wiki, guias, exemplos, issues e
  links claros e atuais; documentar os comandos e preservar a autoria humana
  dos commits. Validar Markdown com frontmatter adequado ao tipo e lint. Ver
  itens 3, 5, 7 e 8.
- **Aplicação no router:** validar a versão instalada e os comandos sem alterar
  arquivos humanos, índice ou `.gitignore`; aplicar novas versões somente após
  comprovar a preservação. Ver itens 1 e 9.
- **Operação local:** investigar sessões ou loops indesejados do OpenCode e
  documentar a remoção manual quando identificada; não criar agendamentos sem
  solicitação. Verificação pendente.

## Andamento

O registro narrativo de evidências de cada item saiu deste arquivo; consulte
`git log -p -- docs/tasks/platform-evolution/TASKS.md`.

1. [-] **Preservação e migração:** concluir os testes e corrigir a migração de
   diretórios e os diagnósticos de erros, sem apagar dados ou alterar o índice.
2. [-] **Práticas externas:** comparar [ECC](https://github.com/affaan-m/ECC) e
   [Superpowers](https://github.com/obra/superpowers) com o kit. Priorizar
   avaliações com evidências, diagnóstico e revisão; respeitar licenças e evitar
   copiar conteúdo desnecessário ou ativar automações sem pedido.
3. [ ] **Autoria:** verificar código, documentação, metadados e histórico a
   publicar; remover referências aos agentes usados no desenvolvimento sem
   remover instruções de compatibilidade. Reforçar nas skills Git que autoria,
   committer e coautoria de agentes não devem constar nos commits.
4. [-] **Instalação:** verificar publicação no npm e testar formas úteis de
   execução com npm, Yarn, pnpm e Bun, documentando versões, pré-requisitos e
   limitações observadas; não afirmar compatibilidade sem prova.
5. [-] **Links externos:** inventariar e testar os links versionados, conferir
   pertinência e corrigir destinos; distinguir falha comprovada de bloqueio,
   autenticação, limite de acesso ou indisponibilidade temporária.
6. [-] **Performance:** incorporar ao fluxo a definição prévia de carga,
   métrica, limites e prova comparável, conforme o artigo fornecido; evitar
   assumir percentil ou quantidade de repetições universais.
7. [-] **Exemplos:** criar exemplos sintéticos úteis para projetos novos e
   existentes, preservando dados humanos e sem conteúdo privado.
8. [ ] **Entrega:** revisar arquivos e índice, dados sensíveis, testes,
   documentação e pacote publicado. Depois criar commit com identidade do
   usuário e enviar as alterações autorizadas; verificar o resultado remoto.
9. [-] **Compatibilidade e execução:** validar versões publicadas em projetos
   existentes e executar cada skill e agente individualmente.
10. [-] **Sincronização:** reconhecer referências legadas estritas sem assumir
    propriedade nem sobrescrevê-las, mantendo o alerta de escopo não verificado.

Resultados, capturas e projetos temporários ficam fora do Git. Registre aqui
ou no roadmap as evidências, pendências e limites reais de cada etapa.

[reading-en]: ../../../tasks/platform-evolution/TASKS.md
[reading-pt]: TASKS.md
[reading-es]: ../../../es/tasks/platform-evolution/TASKS.md
