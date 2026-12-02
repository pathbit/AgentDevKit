---
description: Project MCP servers and synchronization for coding clients.
language: en
---

# Project MCP servers

## Start in the project directory

Open a terminal in the workspace root. If the kit is new to this project,
run `init` with the version you'll use for MCP. The CLI saves declarations
in `.pbai4devs/mcp/servers.json`, including when `agentdevkit` was installed
globally. The file contains `schemaVersion: 1` and a `servers` object keyed
by server ID. You can also edit this JSON directly.

Use `@latest` once the published version lists `mcp` in its help output.
For reproducible runs, replace `latest` with a compatible version number.
To try the workflow before publication, pass the path to the candidate
tarball to `npx`. Replace the example path with the file you received.

```console
npx --yes @pathbit/agentdevkit@latest --help
npx --yes --package="/path/to/agentdevkit-candidate.tgz" -- agentdevkit mcp list
```

With `npx`, add the server and review the plan before syncing.

```console
npx --yes @pathbit/agentdevkit@latest mcp add openai-docs --url https://developers.openai.com/mcp
npx --yes @pathbit/agentdevkit@latest mcp list
npx --yes @pathbit/agentdevkit@latest sync --dry-run --json
npx --yes @pathbit/agentdevkit@latest sync
npx --yes @pathbit/agentdevkit@latest sync --check
```

If `agentdevkit` is already on your `PATH`, run the same workflow with
`agentdevkit mcp add …`, `agentdevkit mcp list`, and `agentdevkit sync`.
With either invocation, `mcp set` replaces the declaration for an existing
ID and `mcp remove` removes its declaration. Run `sync` after a change
you want to apply and `sync --check` to check for pending changes.
To use `npx` for the following examples, replace `agentdevkit` with
`npx --yes @pathbit/agentdevkit@latest` or your tarball invocation.

## Declare a local or authenticated server

If your project already has a stdio MCP server, put its command and
arguments after `--`. Use `--from` to import a JSON definition, for example
when replacing the declaration for `project-tools`.

```console
agentdevkit mcp add project-tools -- node ./scripts/mcp-server.mjs
agentdevkit mcp list
agentdevkit mcp set project-tools --from ./project-mcp.json
agentdevkit mcp remove openai-docs
agentdevkit sync
agentdevkit sync --check
```

For example, for an HTTP server that requires a token and a project with
Codex selected, save this definition as `project-mcp.json` and enter
your server's URL. Supply `MCP_TOKEN` in the client's environment.

```json
{
  "type": "http",
  "url": "https://mcp.example.com/mcp",
  "headers": {
    "Authorization": "Bearer ${MCP_TOKEN}"
  },
  "clients": ["codex"]
}
```

An HTTP declaration uses `type: "http"` with `url`. A stdio declaration
uses `type: "stdio"` with `command` and accepts `args` and `env`. The
optional `clients` field restricts the projection to the specified IDs
among the selected project clients. Check `sync` or `doctor` diagnostics
for supported fields and tool filters.

## Work in another workspace

Pass `--target` to each command when your terminal is in another directory.
`--from` paths are relative to the terminal directory, and AgentDevKit
options for a stdio server go before `--`.

```console
agentdevkit mcp list --target "../other-project"
agentdevkit mcp add project-tools --target "../other-project" -- node ./scripts/mcp-server.mjs
agentdevkit sync --target "../other-project"
agentdevkit sync --check --target "../other-project"
```

## Where sync writes configuration

The manifest, native files, and sync state are stored in the selected
workspace. When Claude Code or OpenCode 2 is installed and can register a
declaration at project scope, the kit can use `claude mcp add-json --scope project`
or `opencode mcp add` in a private temporary directory. Only verified entries
are applied with the other workspace changes. If a client is missing,
incompatible, or provides only a global command, the kit uses the project's
native configuration file. `sync --dry-run` and `sync --check` inspect the
plan without invoking native clients.

Codex reads `.codex/config.toml` and Claude reads `.mcp.json`. Copilot CLI
reads `.mcp.json` when present and falls back to `.github/mcp.json`.
Sync reports conflicts when the root file would hide existing Copilot
entries or prevent the declared scope or filters from taking effect.
VS Code uses `.vscode/mcp.json` for editor-managed servers, and OpenCode 2
reads `mcp.servers` in `opencode.json(c)`. Sync keeps existing configuration
and records its own entries in `.pbai4devs/mcp/managed.local.json`.
The client handles project trust, server startup, authentication, and MCP calls.

[Compatibility](../COMPATIBILIDADE.md)
