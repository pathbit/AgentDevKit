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
| `full` | Produto, infraestrutura, Markdown e testes do Linux. Prepara a CLI `skills` para testar a integração local. Quando é preciso gerar o pacote, testa o arquivo exato uma vez. |
| `check` | Arquivos versionados, recursos, documentação e idioma. |
| `smoke` | Compatibilidade da CLI no Linux com Node 26 no CI. |
| `native-windows` | Instalação offline, CRLF, permissões e fluxos NTFS, backups e aliases 8.3. |
| `native-macos` | Instalação offline, aliases do sistema, ACLs, atributos estendidos, recuperação e regras do Claude. |
| `native-macos-metadata` | Doze testes obrigatórios de metadados incluídos em `native-macos`. |
| `portable` | Todos os grupos opcionais de portabilidade, localmente. |
| `portable-<grupo>` | Um grupo local listado em `portableProfiles` ou `portableSyncProfiles` em `pipeline.mjs`. |

O CI executa `full` uma vez no Linux com Node 24. Cada perfil nativo roda em uma
tarefa com Node 24 e inclui `infrastructure.mjs --native`. O relatório de
infraestrutura registra como parciais os testes exclusivos de outro sistema.
O pipeline aceita apenas as exclusões de plataforma previstas. Falhas nos
testes ou ferramentas ausentes bloqueiam a verificação.

Cada tarefa de verificação tem 60 minutos. Cada processo de teste tem até
50 minutos no Windows e 40 nos demais sistemas.

Use os perfis portáteis localmente para investigar uma área específica.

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
  compartilham a mesma fixture em perfis separados.
- É possível testar separadamente os callbacks isolados, a matriz, os casos
  mais longos do Git e a preservação de CRLF.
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
