---
description: >-
  Empacotamento, verificações do CI e publicação do artefato aprovado.
---

# Release

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

`assets.mjs` gera o tarball, checksum, notas e manifesto em
`.agent-tests/release/<versão>/`. Requer Node.js 24+ e npm.
As notas incluem comandos npx versionados para npm e GitHub Packages,
autenticação por host e links para instalação e pré-requisitos.

`docs.mjs` roda em `npm run check` e confere as âncoras dos links locais e
a estrutura das traduções, conforme os
[idiomas da documentação](../../docs/pt-BR/maintainers/languages.md).

`pipeline.mjs <perfil>` executa um perfil por vez:

| Perfil | O que verifica |
| --- | --- |
| `full` | Produto, infraestrutura, Markdown e o tarball exato, uma vez. Executa todas as suítes e os casos Linux, e prepara o CLI `skills` para testar a integração real com uma fixture local. |
| `check` | Recursos. |
| `smoke` | Node 26. |
| `portable` | Todos os grupos de portabilidade, localmente. |
| `portable-<grupo>` | Um grupo por job no CI, no Windows e no macOS. Os nomes estão em `portableProfiles` e `portableSyncProfiles`, em `pipeline.mjs`. |
| `native-macos-metadata` | Preservação nativa de metadados, em gate separado. |

O relatório de infraestrutura registra como parciais os testes exclusivos de
outra plataforma, e o pipeline aceita somente as omissões previstas. Falhas ou
ferramentas ausentes bloqueiam a verificação. O pipeline limita cada processo a
50 minutos no Windows e 40 nos demais sistemas; o job de verificação tem até 60
minutos para executar todos os seus passos. No Actions, os perfis portáteis usam
a saída TAP para registrar falhas conforme os testes terminam.

- `portable-resources` exerce a infraestrutura delegada a macOS e Windows.
- Os quatro perfis de sync executam os sete módulos do ponto de entrada
  `tests/TEST.mjs` do sincronizador; os dois de núcleo encaminham a `BASE.mjs` e
  `UPDATES.mjs`, respectivamente.
- No Windows, `portable-cli` confere se a instalação e o sync direto preservam a
  DACL de arquivos atualizados em NTFS, usando uma regra explícita de leitura na
  fixture.
- `portable-source-integration` isola o teste de convergência entre a CLI e a
  sincronização direta, incluindo a preservação do ignore e do índice Git.
- Conteúdo gerenciado, ciclo de vida e proteção de alterações humanas
  compartilham a fixture e executam em jobs dedicados.
- Callbacks isolados, testes de matriz, os testes Git de maior duração e a
  preservação de CRLF têm jobs próprios, para limitar a duração de cada job.
- Na seleção `all`, os cinco casos de obstrução são preservados; os três casos
  de raiz e grupo e os dois de folha ficam em perfis separados.

`auto-tag.mjs` aguarda com releituras limitadas se a API ainda não mostrar a
tag que acabou de criar. A release só é disparada após confirmar que a tag
aponta para o commit aprovado pelo CI.

`publish.mjs resolve` localiza um CI de push aprovado do mesmo commit da tag.
O resolvedor espera até 65 minutos se a execução ainda estiver em andamento.
`publish` confere procedência e hashes, e publica os mesmos bytes. Ausência de
artefato válido exige executar o CI; a publicação não gera outro pacote.

`packages.mjs` publica esse mesmo tarball no npm público e no GitHub Packages,
e verifica a CLI instalada por cada registro. O consumo do npm é anônimo;
no GitHub, autenticado. O modo manual `package_only` atende tags já publicadas
sem recriar a release. Veja [os dois registries](../../docs/pt-BR/maintainers/packages.md).

A publicação no npm usa OIDC quando `NPMJS_AUTH_MODE=oidc` ou quando o
segredo `NPMJS_TOKEN` está ausente. O GitHub Packages usa seu próprio token.
O workflow confirma `latest` no npm antes e depois de publicar.
Veja [manutenção](../../docs/pt-BR/maintainers/maintenance.md).

O build prepara os arquivos em área temporária e preserva uma saída anterior
divergente. Uma repetição aceita o mesmo conteúdo, inclusive o manifesto legado
com marca de verificação no formato reconhecido, sem reescrevê-lo. A marca antiga
não substitui as verificações da execução atual.

Após verificar o tarball, o perfil completo cria uma cópia marcada em diretório
exclusivo do runner, sem alterar o manifesto de origem. No CI, a opção explícita
`--github-output` informa ao passo de upload o caminho dessa cópia; a opção
exige `GITHUB_OUTPUT` em `RUNNER_TEMP` e fora do projeto. Falhas ou alterações
no diretório de origem não são resolvidas substituindo arquivos existentes.

Links simbólicos estáticos em `.agent-tests` ou na pasta `release` são
recusados. Se a limpeza falhar, preserve os caminhos informados e revise os
resíduos antes de tentar novamente. As verificações não são atômicas contra
alterações concorrentes nem comprovam ACLs ou atributos estendidos.

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
