---
description: "Instalar Node.js y npm en Windows, macOS o Linux antes de usar el kit."
language: es
---

# Preparar los requisitos previos

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

La CLI exige **Node.js 24 o superior con npm**. En Windows, el mínimo es 24.13.1
en la serie 24 y 25.4.0 en la serie 25. Con Node.js 18 a 23, la CLI usa un
Node.js 24 de la caché del kit o descarga el oficial de `nodejs.org` (requiere
red y `tar`). Se detiene y pide instalar Node.js 24 cuando esa preparación
falla, como en Alpine/musl, con Node.js 17 o anterior y, en Windows, cuando la
versión en uso es 23, 24.0 a 24.13.0 o 25.0 a 25.3 y la caché está vacía.

npm incluye el comando `npx`, que ejecuta AgentDevKit sin instalación global.
Usa el runtime y el gestor de paquetes que tu proyecto ya usa para compilar y
probar la aplicación. Git es opcional para instalar el kit.

## Comprueba antes de instalar

En la terminal de tu computadora o de tu agente, ejecuta:

```console
node --version
npm --version
npx --version
```

Con Node 24+ y los tres comandos funcionando, sigue el
[inicio rápido](../../../README.es.md#inicio-r%C3%A1pido) o consulta los
[métodos de instalación](installation.md#instalar). Usa el mismo entorno en el
que abrirás el proyecto: Windows y WSL, por ejemplo, tienen instalaciones
separadas.

## Windows

Usa **Node.js 24.13.1 o posterior de la serie 24 LTS**, o Node.js LTS 26 o
posterior. Esas series incluyen la corrección de la eliminación en rutas de
Windows con acentos. Comprueba la versión antes de ejecutar el kit.
[Notas de Node.js 24.13.1][node-unicode].

En PowerShell, con [WinGet][winget] disponible:

```powershell
winget install --id OpenJS.NodeJS.LTS --exact --source winget
```

Sin WinGet, abre la [descarga oficial de Node.js][node], selecciona una versión
LTS compatible y usa el instalador `.msi` de Windows para tu arquitectura.
Mantén habilitados npm y la inclusión en el PATH. Cierra y vuelve a abrir la
terminal; en VS Code, vuelve a abrir también la terminal integrada. Repite los
tres comandos anteriores.

## macOS

En la [descarga oficial][node], selecciona Node LTS 24 o superior y el
instalador `.pkg` de macOS. Completa la instalación, vuelve a abrir la terminal
y comprueba las versiones. El instalador incluye npm y npx.

Si ya usas Homebrew, puedes mantener ese flujo:

```sh
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
```

La segunda línea vale solo para la terminal actual; para las demás, sigue las
instrucciones de PATH que muestra Homebrew, sin reemplazar todo tu perfil
([fórmula oficial][brew]).

## Linux

En Bash o Zsh, usa [nvm][nvm] para instalar Node 24 en tu usuario. En
Debian/Ubuntu, prepara las dependencias si faltan:

```sh
sudo apt-get update
sudo apt-get install -y curl ca-certificates tar xz-utils
```

En otra distribución, instala los equivalentes con tu gestor de paquetes.
Ejecuta el instalador oficial de nvm y después instala Node:

```sh
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

Vuelve a abrir la terminal para cargar nvm; después ejecuta:

```sh
nvm install 24
nvm use 24
```

nvm configura el perfil de tu usuario e incluye npm/npx con Node. En Alpine u
otra distribución con musl, confirma la compatibilidad de la versión y de la
arquitectura en la [descarga oficial][node]; no uses un binario glibc en ese
entorno.

## Preparar con ayuda del agente

También puedes pedirlo en la aplicación o en la terminal de tu agente:

> Comprueba Node, npm y npx en este entorno. Si faltan, instala Node 24+ con el
> mecanismo adecuado para mi sistema, conserva la configuración existente y
> continúa hasta validar los tres comandos. Después ayúdame a elegir los agentes
> que usaré en este proyecto.

El agente necesita acceso a la terminal y a la red, y permiso para instalar en
el sistema.

El [bootstrap del kit][bootstrap] usa `tar` nativo cuando necesita descargar un
runtime, verifica el checksum y no modifica el PATH de forma permanente.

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
