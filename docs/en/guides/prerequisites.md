---
description: "Install Node.js and npm on Windows, macOS or Linux before using the kit."
language: en
---

# Prepare the prerequisites

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The CLI requires **Node.js 24 or later with npm**. On Windows, the minimum is
24.13.1 in the 24 series and 25.4.0 in the 25 series. With Node.js 18 to 23, the
CLI uses a Node.js 24 from the kit's cache or downloads the official one from
`nodejs.org` (requires network access and `tar`). It stops and asks you to
install Node.js 24 when that preparation fails, as on Alpine/musl, with Node.js
17 or earlier and, on Windows, when the version in use is 23, 24.0 to 24.13.0 or
25.0 to 25.3 and the cache is empty.

npm includes the `npx` command, which runs AgentDevKit without a global
installation. Use the runtime and the package manager your project already uses
to build and test the application. Git is optional for installing the kit.

## Check before installing

In the computer's terminal or the agent's terminal, run:

```console
node --version
npm --version
npx --version
```

With Node.js 24+ and the three commands working, follow the
[quick start](../../../README.en.md#quick-start) or see the
[installation methods](installation.md#install).
Use the same environment in which you will open the project: Windows and WSL,
for example, have separate installations.

## Windows

Use **Node.js 24.13.1 or later in the 24 LTS series**, or Node.js LTS 26 or
later. These series include the fix for removal on Windows paths with
accented characters. Check the version before running the kit.
[Node.js 24.13.1 release notes][node-unicode].

In PowerShell, with [WinGet][winget] available:

```powershell
winget install --id OpenJS.NodeJS.LTS --exact --source winget
```

Without WinGet, open the [official Node.js download page][node], select a
compatible LTS version and use the Windows `.msi` installer for your
architecture. Keep npm and the option to add to PATH enabled. Close and reopen
the terminal; in VS Code, also reopen the integrated terminal. Repeat the three
commands above.

## macOS

On the [official download page][node], select Node.js LTS 24 or later and
the macOS `.pkg` installer. Complete the installation, reopen the terminal
and check the versions. The installer includes npm and npx.

If you already use Homebrew, you can keep that workflow:

```sh
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
```

The second line applies only to the current terminal; for the others, follow the
PATH instructions printed by Homebrew, without replacing your whole profile
([official formula][brew]).

## Linux

In Bash or Zsh, use [nvm][nvm] to install Node.js 24 for your user account.
On Debian/Ubuntu, prepare the dependencies if they are missing:

```sh
sudo apt-get update
sudo apt-get install -y curl ca-certificates tar xz-utils
```

On another distribution, install the equivalents with your package manager.
Run the official nvm installer and then install Node.js:

```sh
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

Reopen the terminal to load nvm; then run:

```sh
nvm install 24
nvm use 24
```

nvm configures your user profile and includes npm/npx with Node.js.
On Alpine or another distribution with musl, confirm that the version and the
architecture are supported on the [official download page][node]; do not use a
glibc binary in that environment.

## Prepare with agent help

You can also ask in your agent's app or terminal:

> Check Node.js, npm and npx in this environment. If any are missing, install
> Node.js 24+ using the mechanism appropriate for my system, preserve the
> existing configuration and continue until the three commands are validated.
> Then help me choose the agents I will use in this project.

The agent needs access to the terminal and to the network and permission to
install on the system.

The [kit bootstrap][bootstrap] uses native `tar` when it needs to download a
runtime, verifies the checksum and does not change PATH permanently.

[Wiki](../README.md) · [Install the kit](installation.md)

[node]: https://nodejs.org/en/download
[node-unicode]: https://nodejs.org/en/blog/release/v24.13.1
[winget]: https://learn.microsoft.com/en-us/windows/package-manager/winget/install
[brew]: https://formulae.brew.sh/formula/node@24
[nvm]: https://github.com/nvm-sh/nvm#installing-and-updating
[bootstrap]: ../../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md

[reading-pt]: ../../guides/prerequisites.md
[reading-en]: prerequisites.md
[reading-es]: ../../es/guides/prerequisites.md
