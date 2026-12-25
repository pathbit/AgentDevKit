---
description: Instalar Node.js e npm no Windows, macOS ou Linux antes de usar o kit.
language: pt-BR
---

# Preparar os pré-requisitos

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

A CLI exige **Node.js 24 ou superior com npm**. No Windows, o mínimo é 24.13.1
na série 24 e 25.4.0 na série 25. Com Node.js 18 a 23, a CLI usa um Node.js 24
do cache do kit ou baixa o oficial de `nodejs.org` (exige rede e `tar`). Ela
para e pede a instalação do Node.js 24 quando esse preparo falha, como em
Alpine/musl, com Node.js 17 ou anterior e, no Windows, quando a versão em uso é
23, 24.0 a 24.13.0 ou 25.0 a 25.3 e o cache está vazio.

O npm inclui o comando `npx`, que executa o AgentDevKit sem instalação global.
Use o runtime e o gerenciador de pacotes que seu projeto já usa para compilar e
testar a aplicação. Git é opcional para instalar o kit.

## Confira antes de instalar

No terminal do computador ou do agente, execute:

```console
node --version
npm --version
npx --version
```

Com Node 24+ e os três comandos funcionando, siga o
[começo rápido](../../README.md#começo-rápido) ou consulte os
[métodos de instalação](installation.md#instalar).
Use o mesmo ambiente em que abrirá o projeto: Windows e WSL, por exemplo,
têm instalações separadas.

## Windows

Use **Node.js 24.13.1 ou posterior na série 24 LTS**, ou Node.js LTS 26 ou
posterior. Essas séries incluem a correção de remoção em caminhos Windows
com acentos. Confira a versão antes de executar o kit.
[Notas do Node.js 24.13.1][node-unicode].

No PowerShell, com [WinGet][winget] disponível:

```powershell
winget install --id OpenJS.NodeJS.LTS --exact --source winget
```

Sem WinGet, abra o [download oficial do Node.js][node], selecione uma versão
LTS compatível e use o instalador Windows `.msi` da sua arquitetura.
Mantenha npm e a inclusão no PATH habilitados. Feche e reabra o terminal;
no VS Code, reabra também o terminal integrado. Repita os três comandos acima.

## macOS

No [download oficial][node], selecione Node LTS 24 ou superior e o instalador
macOS `.pkg`. Conclua a instalação, reabra o terminal e confira as versões.
O instalador inclui npm e npx.

Se já usa Homebrew, pode manter esse fluxo:

```sh
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
```

A segunda linha vale para o terminal atual. Para outros terminais, siga as
instruções de PATH exibidas pelo Homebrew; não substitua seu perfil inteiro.
Veja a [fórmula oficial][brew].

## Linux

Em Bash ou Zsh, use o [nvm][nvm] para instalar Node 24 no seu usuário.
Em Debian/Ubuntu, prepare as dependências se faltarem:

```sh
sudo apt-get update
sudo apt-get install -y curl ca-certificates tar xz-utils
```

Em outra distribuição, instale os equivalentes pelo seu gerenciador de pacotes.
Execute o instalador oficial do nvm e depois instale o Node:

```sh
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

Reabra o terminal para carregar o nvm; então execute:

```sh
nvm install 24
nvm use 24
```

O nvm configura o perfil do seu usuário e inclui npm/npx com o Node.
Em Alpine ou outra distribuição com musl, confirme o suporte da versão e
arquitetura no [download oficial][node]; não use um binário glibc nesse ambiente.

## Preparar com ajuda do agente

Você também pode pedir no aplicativo ou terminal do seu agente:

> Confira Node, npm e npx neste ambiente. Se faltarem, instale Node 24+ pelo
> mecanismo adequado ao meu sistema, preserve a configuração existente e
> continue até validar os três comandos. Depois me ajude a escolher npm ou
> GitHub Packages e os agentes que usarei neste projeto.

O agente precisa de acesso ao terminal, à rede e das permissões de instalação do
sistema. Sem Node/npm, o `npx` ainda não pode executar o kit.

O [bootstrap do kit][bootstrap] usa `tar` nativo quando precisa baixar um
runtime, verifica o checksum e não altera o PATH permanentemente.

## Depois de instalar o kit

Escolha as ferramentas necessárias à tarefa. Para preparar e verificar
somente lint Markdown, por exemplo:

```console
npx @pathbit/agentdevkit plugins info markdownlint-cli2
npx @pathbit/agentdevkit plugins install markdownlint-cli2
npx @pathbit/agentdevkit plugins check markdownlint-cli2
```

Para usar GitHub Packages, acrescente `--registry=https://npm.pkg.github.com`
antes do nome do pacote, como no [guia de instalação](installation.md#github-packages).
O [guia de plugins](plugins.md) explica como escolher um item pelo ID.
`tools setup` prepara e verifica as ferramentas compatíveis de uma seleção.
`tools setup base` limita o preparo a navegador e lint. A instalação dos CLIs
não instala browsers, FFmpeg nem concede permissões desktop; veja os requisitos
da tarefa em [ferramentas e testes](tools-and-testing.md).

[Wiki](../README.md) · [Instalar o kit](installation.md)

[node]: https://nodejs.org/en/download
[node-unicode]: https://nodejs.org/en/blog/release/v24.13.1
[winget]: https://learn.microsoft.com/en-us/windows/package-manager/winget/install
[brew]: https://formulae.brew.sh/formula/node@24
[nvm]: https://github.com/nvm-sh/nvm#installing-and-updating
[bootstrap]: ../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md

[reading-pt]: prerequisites.md
[reading-en]: ../en/guides/prerequisites.md
[reading-es]: ../es/guides/prerequisites.md
