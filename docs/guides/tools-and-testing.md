---
description: Preparo das ferramentas e escolha de verificações reais.
---

# Ferramentas e testes

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

O kit traz definições e automações. Instalar o kit não instala todas as tools
nem escolhe a stack da aplicação. Consulte o [catálogo][tools].

## Runtime e preparo

O núcleo usa Node.js 24+ com npm; a regra completa e a instalação por sistema
estão nos [pré-requisitos](prerequisites.md).

Para preparar somente o runtime a partir do hub:

```console
node .pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.mjs --runtime-only
```

O mesmo JavaScript atende aos sistemas suportados. Não há bootstrap PowerShell,
SH ou Bash no kit. O executável nativo `tar` é usado sem shell para extrair o
arquivo oficial após conferir SHA-256. Veja o [guia do bootstrap][bootstrap].

Para preparar uma ferramenta do catálogo, consulte o [guia de plugins][plugins].
Se precisar preparar um grupo de ferramentas, execute a partir do hub:

```console
node .pbai4devs/scripts/preparar-ferramentas/SCRIPT.mjs setup
```

`setup` reutiliza instalações saudáveis e verifica as compatíveis. Um nome
ou grupo limita a seleção. Ferramentas com seleção obrigatória, como as do
grupo `workflow`, exigem um ID ou grupo explícito. `check`, `info` e `run`
operam sobre a instalação disponível. Downloads, caches e recibos permanecem
locais e ignorados.
O gerenciador recusa links simbólicos nos caminhos que escreve ou usa como
estado local; a atualização não segue esses links para fora da instalação.

Pela CLI, `tools setup base` limita o preparo a navegador e lint. A instalação
dos CLIs não instala browsers nem FFmpeg e não concede permissões desktop.

## Escolher a prova

| Mudança | Verificação |
| --- | --- |
| Lógica ou API | Testes e assertivas de resultado. |
| Fluxo web | Navegador real, ações e resultado visível. |
| Aplicativo desktop | Abrir o aplicativo e executar o fluxo. |
| Documento visual | Renderizar ou abrir o artefato e inspecionar. |
| Gerador e Git | Instalar, sincronizar e comparar arquivos/índice. |

Use [verificar-trabalho][verify] para vincular aceites às provas. Web pode usar
[agent-browser][browser] ou o conector Playwright; desktop pode usar
[agent-desktop][desktop]. Confira console, rede, permissões e efeitos reais.
Uma captura isolada não demonstra o funcionamento completo.

Registre ambiente, comandos e resultados por critério, inclusive falhas e
verificações não executadas.

## Verificar o AgentDevKit

No checkout, `npm test` verifica o produto; `npm run test:infra` verifica as
automações compartilhadas; `npm run check` valida as fontes. Os perfis de
[CI](../maintainers/maintenance.md) evitam repetir a suíte completa em cada sistema.

Os testes do produto ficam em `tests/`, na raiz. Os testes compartilhados
ficam em `scripts/<nome>/tests/` dentro do hub e não são instalados nos
projetos. Em uma aplicação atendida, o código de testes segue os diretórios
acordados para aquele projeto.

A [matriz de maturidade][matrix] usa oito projetos sintéticos. Ela comprova
contratos do kit; não aprova um produto real nem certifica todos os aplicativos.
Os pareceres simulados dessa matriz não substituem revisão independente.
Use `npm run examples` para gerar exemplos para inspeção.
`npm run test:examples` cria novas cópias temporárias e executa os cenários.
O [guia dos exemplos][examples]
explica cada cenário; o [guia de desenvolvimento](../maintainers/development.md)
reúne as verificações do repositório.

## Guardar os resultados

Versione código de testes e fixtures. Guarde relatórios, capturas, vídeos,
downloads e saídas Playwright em caminhos ignorados pelo projeto e confira com
`git check-ignore -v -- <caminho>`. Registre o resultado de cada verificação e
feche a entrega pela [revisão][review].

[Wiki](../README.md) · [Recursos](resources.md)

[tools]: ../../.pbai4devs/tools/README.md
[plugins]: plugins.md#consultar-e-instalar
[bootstrap]: ../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md
[verify]: ../../.pbai4devs/skills/projeto/verificar-trabalho/SKILL.md
[browser]: ../../.pbai4devs/tools/agent-browser/README.md
[desktop]: ../../.pbai4devs/tools/agent-desktop/README.md
[matrix]: ../../.pbai4devs/scripts/testar-maturidade/README.md
[review]: ../../.pbai4devs/commands/revisar-entrega/COMMAND.md
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples

[reading-pt]: tools-and-testing.md
[reading-en]: ../en/guides/tools-and-testing.md
[reading-es]: ../es/guides/tools-and-testing.md
