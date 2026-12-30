---
description: Verificação, pacotes e releases do AgentDevKit.
---

# Manutenção e releases

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Para atualizar o kit em um projeto, use [instalação](../guides/installation.md).
Este guia explica como manter e publicar o gerador.

## Manter fontes e guias

Edite `src/` para o código, `tests/` para os testes e `.pbai4devs/` para os
recursos compartilhados. Documente objetivo, pré-requisito, exemplo e resultado
esperado. Use links para os detalhes e evite repetir a mesma regra.

Ao mudar layouts, revise templates, compatibilidade e testes. Ao mudar comandos,
revise ajuda, idiomas e exemplos. Markdown começa com frontmatter e H1.
Resultados e capturas de verificação permanecem ignorados.

## Verificar sem desperdiçar CI

Quando uma alteração exige validação, o Linux executa a suíte completa uma
vez. O Windows e o macOS executam uma tarefa cada para os testes que dependem
do ambiente nativo.

| Sistema | Perfil e cobertura |
| --- | --- |
| Linux / Node 24 | `full` verifica o produto, a infraestrutura, a documentação e as permissões do Linux. Quando é preciso gerar o pacote, testa o arquivo exato da versão. |
| Linux / Node 26 | `smoke` verifica a compatibilidade da CLI. |
| Windows / Node 24 | `native-windows` testa a instalação offline, CRLF, permissões e fluxos NTFS, backups e aliases 8.3. |
| macOS / Node 24 | `native-macos` testa a instalação offline, aliases, ACLs, atributos estendidos, recuperação e regras do Claude. |

Em um push para `main` que altera os arquivos da distribuição, a tarefa
`package` executa `full` após a aprovação das demais verificações e armazena
o artefato validado. Nas outras execuções que exigem validação, a tarefa
`full` pode rodar em paralelo com as demais. Os dois perfis nativos executam
`infrastructure.mjs --native`. O perfil do macOS também executa
`native-macos-metadata` no runner `macos-15-intel`. Confira os
[runners disponíveis][runners] antes de mudar a arquitetura e registre a
arquitetura usada nos testes locais.

O CI usa Node 24 e 26. O inicializador continua aceitando Node 18, opção que
você pode testar localmente. Os grupos `portable` são opcionais para diagnóstico
local. O CI não repete todos os grupos em cada sistema. Inclua cada nova suíte
em um grupo portátil ou documente por que ela roda apenas em `full`.

O workflow [Security tools smoke][security-ci] instala os três scanners com
pins revisados em Linux, macOS e Windows. Depois analisa fixtures locais sem
rede, com casos inseguros e corrigidos. Essa prova valida o funcionamento das
ferramentas; não certifica a segurança de uma aplicação. Relatórios normalizados
são guardados como artifacts, sem binários ou fontes das fixtures.

`npm run verify` executa o perfil completo. Use `npm run ci:portable` para rodar
todos os grupos portáteis localmente ou `npm run ci:smoke` para uma verificação
rápida da CLI. `npm run test:examples` verifica os
cenários em uma pasta temporária fora de Git quando a mudança afeta a geração.
A [contribuição](../CONTRIBUTING.md) explica os checks durante o
desenvolvimento.

## Quando um teste pode ser pulado

O runner dos perfis de CI exige resultado observável. Falha, cancelamento,
TODO, skip sem motivo e grupo sem provas aprovadas interrompem o perfil. Uma
exceção deve informar o requisito que impede a execução naquele ambiente.

- macOS comprova ACL, xattr, flags e aliases de sistema. As fixtures de caixa
  e aliases dependem do comportamento real do volume.
- Windows em NTFS comprova DACL, fluxos alternativos e aliases 8.3. A fixture
  deve criar um alias que resolva o arquivo.
- Linux comprova xattr, ACL POSIX e `O_NOATIME` com volume compatível, `attr`,
  `acl` e Python 3 quando exigido. O perfil completo exige os três testes de
  xattr do sincronizador pelo nome. Uma fixture simula a falta de `getfattr`.
- `native-linux-ownership` roda cinco casos isolados com troca real de UID.
  O restante do perfil completo do CI roda como usuário comum.
- Linux e macOS comprovam bits POSIX, sinais para grupos e nomes de arquivo
  incompatíveis com Windows. Para proteção de diretórios, Windows usa
  junctions quando representam a mesma fronteira.
- Symlinks de arquivo, hardlinks, GNU Make e Docker Compose exigem suporte
  do ambiente. A limitação que impediu a prova aparece no log.

A infraestrutura registra cada exclusão por arquivo, teste e motivo. No
comando instalado, isso resulta em `partial`; o release aceita apenas as
exclusões de plataforma previstas para o perfil completo. O CI executa as
provas obrigatórias na própria plataforma e falha se forem puladas.

## Gerar um pacote

O [CI][ci] roda em pushes e PRs; também pode ser iniciado em **Run workflow**.
Quando é preciso gerar o pacote, o perfil completo produz
`agentdevkit-<versão>.tgz`, `SHA256SUMS`, notas e manifesto. O artefato registra
o commit, a execução e o checksum para identificar exatamente o que foi testado.
O nome inclui o SHA e o número da tentativa.
Downloads do Actions exigem login, com retenção de 14 dias.
A instalação usa o pacote nomeado no [npm público](packages.md);
as releases preservam artefatos e checksums para auditoria.

Para investigar localmente:

```console
npm run build
```

O resultado fica em `.agent-tests/release/<versão>/`. Esse comando não publica
nada. Nunca versione o tarball ou seus relatórios.
`pack:release` permanece disponível com o mesmo comportamento.

O perfil `verify` testa o tarball que construiu. Para usar o mesmo candidato
em verificações dirigidas, passe o caminho absoluto do arquivo `.tgz` como
`AGENTDEVKIT_TARBALL` a `npm run test:distribution`. O teste registra a
verificação em `.agent-tests/release-artifact-verification.json`. Sem a
variável, o teste de distribuição gera seu próprio pacote temporário.

Nas suítes de compatibilidade, informe `--tarball <arquivo>` a
`npm run test:oss --` ou `npm run test:docs --`. Para testar a atualização,
informe `--from-version <versão publicada> --to-tarball <arquivo>` a
`npm run test:upgrade --`. Registre o SHA-256 do candidato com as provas.

## Publicar uma versão

1. Atualize versão e lockfile, changelog, exemplos e escopo da entrega.
2. Conclua testes, documentação e revisão independente. Use o tarball do
   checkout candidato nas provas de instalação, compatibilidade e matriz.
   Para a prova de atualização, comece na última versão publicada e termine
   no mesmo tarball candidato.
3. Integre a mudança à `main` e acompanhe o CI. Quando a versão mudar,
   acompanhe também o workflow de publicação.

O perfil completo exige os testes estritos de recuperação concorrente. Se algum
falhar, o pacote permanece sem aprovação para publicação. Consulte o
[roadmap](../product/roadmap.md) e os [testes](https://github.com/pathbit/AgentDevKit/blob/main/tests/README.pt-BR.md).

Com as verificações obrigatórias do CI aprovadas, a automação cria a tag
`v<versão>` no commit verificado e inicia a publicação. Se a versão for a mesma,
o push não gera outra release. A automação mantém as tags existentes. Se a
versão mudou e a tag aponta para outro commit, a automação falha para revisão.
Versões inferiores às já registradas também não são publicadas automaticamente.
Se um push cancelar o CI anterior e a versão ainda não tiver tag, o próximo
CI aprovado da branch principal poderá publicar a versão no seu próprio commit.

O [workflow de release][release] localiza o CI aprovado de um push na branch
principal, confere o commit e baixa seu artifact por ID. Verifica procedência,
versão e checksum antes de publicar. Não repete a suíte nem reempacota.
Também envia o mesmo pacote ao [npm público e GitHub Packages](packages.md),
confere a integridade nos dois destinos e testa versão, instalação, diagnóstico
e sincronização. O consumo pelo npm é anônimo; pelo GitHub, autenticado.

A tag `v<versão>`, a release do GitHub e os pacotes nos dois registros
identificam a mesma entrega. A execução manual também exige a tag;
não crie outra tag para uma versão nem mova uma tag já publicada. Publicações
feitas fora desse fluxo não criam tags automaticamente.

Para consultar os arquivos de uma versão no mesmo checkout:

```console
git fetch --tags
git show v0.0.19:package.json
git diff v0.0.19..main -- src/
```

Em um projeto-alvo, fixe a versão desejada do pacote e revise o plano antes
de aplicá-la:

```console
npx @pathbit/agentdevkit@0.0.19 update --dry-run --json
```

O comando usa aquela versão do kit; não reverte automaticamente o histórico
Git nem arquivos próprios do projeto. Confira os conflitos e faça backup antes
de aplicar uma versão anterior.

Nos pushes para `main` que geram um pacote, **Linux / Node 24 / complete**
aguarda a aprovação da verificação de idioma, do teste de compatibilidade e
dos dois perfis nativos. Se houver falha, use **Re-run failed jobs** no CI
original do push.
Ao repetir um único job obrigatório, o GitHub também repete o job do Linux
assim que todas as verificações passam. Ele gera e testa um novo pacote para
essa tentativa.

Se o artefato expirou, repita **Linux / Node 24 / complete** no push original.
Nos workflows antigos que geravam o pacote em paralelo com a matriz, use
**Re-run all jobs**. Confira se o artefato corresponde à tentativa aprovada
antes de repetir uma release que falhou.
Uma execução manual de CI serve para diagnóstico, mas não substitui essa
procedência. Uma release existente não é sobrescrita.

Se o upload falhar após a criação do rascunho, ele permanece privado. Confira
o rascunho antes de tentar novamente: o publicador não substitui uma release
existente, mesmo em rascunho. Remova somente o rascunho incompleto dessa
tentativa após conferir a origem; nunca apague uma release publicada para
repetir o fluxo.

Para usar a automação atual em uma tag existente, execute
`gh workflow run release.yml --ref main -f tag=vX.Y.Z` com a tag real.
Uma reexecução usa o workflow original. Consulte o [guia](packages.md).
Se a criação da tag ou o acionamento falhar, consulte a execução **Automatic
release tag**. Uma tag no commit correto pode ser retomada sem movê-la; se ela
apontar para outro commit, investigue antes de qualquer publicação.

Se a release já existe e falta somente o pacote em um registro, use o modo
`package_only` descrito em [pacote npm](packages.md#publicar-pelo-actions).
Ele não tenta recriar a release existente.

Execuções concluídas com falha podem ser removidas mediante solicitação,
sem apagar execuções aprovadas, tags ou releases. Confira a lista e preserve
os identificadores das execuções e releases mantidas antes da limpeza.

## Conferir a entrega pública

Confira a versão na [página do pacote][package] e instale pelo nome em um
projeto descartável, seguindo [pacote npm](packages.md). Teste seleção,
`doctor` e `sync --check`. Compare a integridade do registro com o artefato
aprovado; uma aprovação de CI não substitui a instalação real pelo registro.

[Wiki](../README.md) · [Comunidade](community.md)

[ci]: https://github.com/pathbit/AgentDevKit/actions/workflows/ci.yml
[release]: https://github.com/pathbit/AgentDevKit/actions/workflows/release.yml
[package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[security-ci]: https://github.com/pathbit/AgentDevKit/actions/workflows/security-tools.yml
[runners]: https://docs.github.com/en/actions/reference/runners/github-hosted-runners

[reading-en]: ../../maintainers/maintenance.md
[reading-pt]: maintenance.md
[reading-es]: ../../es/maintainers/maintenance.md
