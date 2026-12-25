---
description: "Install Node.js and npm on Windows, macOS or Linux before using the kit."
language: en
---

# Prepare the prerequisites

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The CLI requires **Node.js 24 or later with npm**. On Windows, the minimum is
24.13.1 in the 24 line and 25.4.0 in the 25 line. With Node.js 18 to 23, the CLI
uses a Node.js 24 from the kit cache or downloads the official one from
`nodejs.org` (needs network access and `tar`). It stops and asks you to install
Node.js 24 when that preparation fails, as on Alpine/musl, with Node.js 17 or
earlier and, on Windows, when the version in use is 23, 24.0 to 24.13.0 or 25.0
to 25.3 and the cache is empty.

The `npx` command included with npm runs AgentDevKit without a global
installation. Use your project's existing runtime and package manager to build
and test the application. Git is optional for installing the kit.

## Check before installing

Run these commands in your computer's terminal or your agent's terminal.

```console
node --version
npm --version
npx --version
```

Once Node.js 24+ is available and all three commands work, follow the
[quick start](../../../README.en.md#quick-start) or see the
[installation methods](installation.md#install). Run the checks in the
environment where you will open the project. For example, Windows and WSL
each have their own Node.js installation.

## Windows

Use **Node.js 24.13.1 or later in the 24 LTS series**, or Node.js LTS 26 or
later. These releases fix file removal on Windows paths with accented
characters. Check the version before running the kit.
[Node.js 24.13.1 release notes][node-unicode].

If you have [WinGet][winget], run the following command in PowerShell.

```powershell
winget install --id OpenJS.NodeJS.LTS --exact --source winget
```

If you are installing manually, select a compatible LTS release from the
[official Node.js downloads][node] and use the Windows `.msi` installer for
your architecture. Keep the options to install npm and add Node.js to PATH
enabled. Reopen your terminal, including the integrated terminal in VS Code,
and repeat the three commands above.

## macOS

On the [official download page][node], select Node.js LTS 24 or later and
the macOS `.pkg` installer. Complete the installation, reopen the terminal
and check the versions. The installer includes npm and npx.

If you already use Homebrew, install Node.js with the following commands.

```sh
brew install node@24
export PATH="$(brew --prefix node@24)/bin:$PATH"
```

The second line applies to the current terminal. For other terminals, follow
Homebrew's instructions for adding Node.js to PATH in your existing profile.
[Official Homebrew formula][brew].

## Linux

In Bash or Zsh, use [nvm][nvm] to install Node.js 24 for your user account.
On Debian or Ubuntu, install these dependencies if needed.

```sh
sudo apt-get update
sudo apt-get install -y curl ca-certificates tar xz-utils
```

On another distribution, install the equivalent packages with your package
manager. Run the official nvm installer before installing Node.js.

```sh
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.41.0/install.sh | bash
```

Reopen the terminal to load nvm, then run the following commands.

```sh
nvm install 24
nvm use 24
```

nvm configures your user profile. Node.js comes with npm and npx. On Alpine
and other distributions that use musl, check the version and architecture
support on the [official download page][node]. Binaries built for glibc
require a glibc environment.

## Prepare with agent help

You can ask for help in your agent's app or terminal with this prompt.

> Check Node.js, npm and npx in this environment. If any are missing,
> install Node.js 24+ using the method appropriate for my system. Preserve
> the existing configuration and verify that all three commands work.
> Then help me choose npm or GitHub Packages and the agents for this project.

The agent needs terminal access, network access and permission to install
software on the system. Without Node/npm, `npx` cannot run the kit yet.

When the [kit bootstrap][bootstrap] downloads a runtime, it uses native
`tar`, checks the checksum and uses a temporary PATH setting.

## After installing the kit

Choose the tools required for the task. For example, use these commands to
set up and check Markdown linting on its own.

```console
npx @pathbit/agentdevkit plugins info markdownlint-cli2
npx @pathbit/agentdevkit plugins install markdownlint-cli2
npx @pathbit/agentdevkit plugins check markdownlint-cli2
```

For GitHub Packages, add `--registry=https://npm.pkg.github.com` before the
package name, as shown in the [installation guide](installation.md#github-packages).
The [plugins guide](plugins.md) explains how to choose a tool by ID.
`tools setup` sets up and checks compatible tools for a selection.
`tools setup base` limits setup to browser and lint tools. Browsers, FFmpeg
and desktop permissions require separate setup when the task calls for them.
See the requirements in [tools and testing](tools-and-testing.md).

[Wiki](../README.md) · [Install kit](installation.md)

[node]: https://nodejs.org/en/download
[node-unicode]: https://nodejs.org/en/blog/release/v24.13.1
[winget]: https://learn.microsoft.com/en-us/windows/package-manager/winget/install
[brew]: https://formulae.brew.sh/formula/node@24
[nvm]: https://github.com/nvm-sh/nvm#installing-and-updating
[bootstrap]: ../../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md

[reading-pt]: ../../guides/prerequisites.md
[reading-en]: prerequisites.md
[reading-es]: ../../es/guides/prerequisites.md
