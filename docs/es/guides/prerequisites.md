---
description: "Instalar Node.js y npm en Windows, macOS o Linux antes de usar el kit."
language: es
---

# Prerrequisitos

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

La CLI exige **Node.js 24 o superior con npm**. En Windows, el mínimo es 24.13.1
en la serie 24 y 25.4.0 en la serie 25. Con Node.js 18 a 23, la CLI usa un
Node.js 24 de la caché del kit o descarga el oficial de `nodejs.org` (requiere
red y `tar`). Se detiene y pide instalar Node.js 24 cuando esa preparación
falla, como en Alpine/musl, con Node.js 17 o anterior y, en Windows, cuando la
versión en uso es 23, 24.0 a 24.13.0 o 25.0 a 25.3 y la caché está vacía.

El comando `npx` que incluye npm ejecuta AgentDevKit sin instalación global. Usa
el entorno de ejecución y el gestor de paquetes de tu proyecto para compilar y
probar la aplicación. Git es opcional para instalar el kit.

## Consulte antes de instalar

Ejecuta estos comandos en la terminal de tu equipo o de tu agente.

```console
node --version
npm --version
npx --version
```

Cuando tengas Node.js 24+ y los tres comandos funcionen, sigue el
[inicio rápido](../../../README.es.md#inicio-r%C3%A1pido) o consulta los
[métodos de instalación](installation.md#instalar). Haz la comprobación en el
entorno donde abrirás el proyecto. Por ejemplo, Windows y WSL tienen
instalaciones de Node.js independientes.

## Windows

Usa **Node.js 24.13.1 o posterior de la serie 24 LTS**, o Node.js LTS 26 o
posterior. Estas versiones corrigen la eliminación de archivos en rutas de
Windows con caracteres acentuados. Comprueba la versión antes de ejecutar
el kit. [Notas de Node.js 24.13.1][node-unicode].

Si tienes [WinGet][winget], ejecuta el siguiente comando en PowerShell.

```powershell
winget install --id OpenJS.NodeJS.LTS --exact --source winget
```

Para instalarlo manualmente, elige una versión LTS compatible en la
[página oficial de descargas de Node.js][node] y usa el instalador `.msi`
de Windows para tu arquitectura. Mantén activadas las opciones de instalar
npm y añadir Node.js a PATH. Vuelve a abrir la terminal, incluida la
terminal integrada de VS Code, y repite los tres comandos anteriores.

## macOS

En la [página oficial de descargas][node], elige Node.js LTS 24 o posterior y
el instalador `.pkg` de macOS. Completa la instalación, vuelve a abrir la
terminal y comprueba las versiones. El instalador incluye npm y npx.

Si ya usas Homebrew, instala Node.js con estos comandos.

```sh
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
```

La segunda línea se aplica a la terminal actual. Para otras terminales,
sigue las instrucciones de Homebrew para añadir Node.js a PATH en tu perfil
actual. [Fórmula oficial de Homebrew][brew].

## Linux

En Bash o Zsh, usa [nvm][nvm] para instalar Node.js 24 en tu cuenta de
usuario. En Debian o Ubuntu, instala estas dependencias si es necesario.

```sh
sudo apt-get update
sudo apt-get install -y curl ca-certificates tar xz-utils
```

En otra distribución, instala los paquetes equivalentes con tu gestor de
paquetes. Ejecuta el instalador oficial de nvm antes de instalar Node.js.

```sh
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

Vuelve a abrir la terminal para cargar nvm y ejecuta los siguientes comandos.

```sh
nvm install 24
nvm use 24
```

nvm configura tu perfil de usuario. Node.js incluye npm y npx. En Alpine y
otras distribuciones que usan musl, comprueba la compatibilidad de la versión
y la arquitectura en la [página oficial de descargas][node]. Los binarios
compilados para glibc requieren un entorno con glibc.

## Preparados con ayuda del agente

Puedes pedir ayuda en la aplicación o la terminal de tu agente con este texto.

> Comprueba Node.js, npm y npx en este entorno. Si falta alguno, instala
> Node.js 24+ con el método adecuado para mi sistema. Conserva la
> configuración existente y verifica que funcionen los tres comandos.
> Luego ayúdame a elegir npm o GitHub Packages y los agentes para el proyecto.

El agente necesita acceso a la terminal y a la red, además de permiso para
instalar software en el sistema. Sin Node/npm, `npx` todavía no puede ejecutar
el kit.

Cuando el [bootstrap del kit][bootstrap] descarga un entorno de ejecución,
usa `tar` nativo, comprueba la suma de verificación y usa un PATH temporal.

## Después de instalar el kit

Elige las herramientas necesarias para tu tarea. Por ejemplo, estos comandos
preparan y comprueban solo el linter de Markdown.

```console
npx @pathbit/agentdevkit plugins info markdownlint-cli2
npx @pathbit/agentdevkit plugins install markdownlint-cli2
npx @pathbit/agentdevkit plugins check markdownlint-cli2
```

Para usar GitHub Packages, añade `--registry=https://npm.pkg.github.com`
antes del nombre del paquete, como se muestra en la
[guía de instalación](installation.md#github-packages). La
[guía de complementos](plugins.md) explica cómo elegir una herramienta por
su ID. `tools setup` prepara y comprueba las herramientas compatibles de una
selección. `tools setup base` se limita a las herramientas de navegador y
lint. Los navegadores, FFmpeg y los permisos de escritorio se preparan por
separado cuando la tarea los requiere. Consulta los requisitos en
[herramientas y pruebas](tools-and-testing.md).

[Wiki](../README.md) · [Instalar el kit](installation.md)

[node]: https://nodejs.org/en/download
[node-unicode]: https://nodejs.org/en/blog/release/v24.13.1
[winget]: https://learn.microsoft.com/en-us/windows/package-manager/winget/install
[brew]: https://formulae.brew.sh/formula/node@24
[nvm]: https://github.com/nvm-sh/nvm#installing-and-updating
[bootstrap]: ../../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md

[reading-pt]: ../../guides/prerequisites.md
[reading-en]: ../../en/guides/prerequisites.md
[reading-es]: prerequisites.md
