---
description: Configuração de servidores MCP por projeto e sincronização por cliente.
language: pt-BR
---

# MCP no projeto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Começar no diretório do projeto

Abra o terminal na raiz do workspace. Se o kit ainda não estiver instalado
no projeto, rode `init` com a versão que você vai usar para MCP. A CLI grava
as declarações em `.pbai4devs/mcp/servers.json`, inclusive quando o
executável `agentdevkit` foi instalado globalmente. O arquivo tem
`schemaVersion: 1` e um objeto `servers` indexado pelo ID de cada servidor.
Você também pode editar esse JSON diretamente.

Use `@latest` quando a versão publicada já listar `mcp` na ajuda. Para
reproduzir o fluxo, use o número de uma versão compatível no lugar de
`latest`. Para experimentar antes da publicação, passe ao `npx` o caminho
do tarball candidato. Substitua o caminho de exemplo pelo arquivo recebido.

```console
npx --yes @pathbit/agentdevkit@latest --help
npx --yes --package="/caminho/agentdevkit-candidate.tgz" -- agentdevkit mcp list
```

Com `npx`, adicione o servidor e confira o plano antes de sincronizar.

```console
npx --yes @pathbit/agentdevkit@latest mcp add openai-docs --url https://developers.openai.com/mcp
npx --yes @pathbit/agentdevkit@latest mcp list
npx --yes @pathbit/agentdevkit@latest sync --dry-run --json
npx --yes @pathbit/agentdevkit@latest sync
npx --yes @pathbit/agentdevkit@latest sync --check
```

Se você já tem `agentdevkit` no `PATH`, pode rodar o mesmo fluxo com
`agentdevkit mcp add …`, `agentdevkit mcp list` e `agentdevkit sync`.
Em qualquer modo, `mcp set` substitui a declaração de um ID existente
e `mcp remove` retira a declaração. Rode `sync` depois de cada alteração
que quiser aplicar e `sync --check` para verificar se há pendências.
Para usar `npx` nos exemplos seguintes, troque `agentdevkit` por
`npx --yes @pathbit/agentdevkit@latest` ou pela chamada com seu tarball.

## Declarar um servidor local ou autenticado

Se o seu projeto já tem um servidor MCP por stdio, coloque o comando e
os argumentos depois de `--`. Use `--from` para importar uma definição
JSON, por exemplo, ao substituir a declaração de `project-tools`.

```console
agentdevkit mcp add project-tools -- node ./scripts/mcp-server.mjs
agentdevkit mcp list
agentdevkit mcp set project-tools --from ./project-mcp.json
agentdevkit mcp remove openai-docs
agentdevkit sync
agentdevkit sync --check
```

Por exemplo, para um servidor HTTP que usa um token e um projeto com
Codex selecionado, salve esta definição em `project-mcp.json` com a URL
do seu servidor. Forneça `MCP_TOKEN` no ambiente do cliente.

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

Uma declaração HTTP usa `type: "http"` com `url`. Uma declaração stdio
usa `type: "stdio"` com `command` e aceita `args` e `env`. O campo
opcional `clients` restringe a projeção aos IDs indicados entre os
clientes selecionados no projeto. Consulte `sync` ou `doctor` para
conferir quais campos e filtros de ferramentas são compatíveis.

## Trabalhar em outro workspace

Passe `--target` em cada comando quando o terminal estiver em outra pasta.
O caminho de `--from` é relativo ao diretório do terminal, e as opções do
AgentDevKit para um servidor stdio ficam antes de `--`.

```console
agentdevkit mcp list --target "../outro-projeto"
agentdevkit mcp add project-tools --target "../outro-projeto" -- node ./scripts/mcp-server.mjs
agentdevkit sync --target "../outro-projeto"
agentdevkit sync --check --target "../outro-projeto"
```

## Onde a sincronização grava

O manifesto, os arquivos nativos e o estado de sincronização ficam no
workspace escolhido. Quando o Claude Code ou o OpenCode 2 está instalado
e aceita registrar a declaração no escopo de projeto, o kit pode usar
o comando nativo `claude mcp add-json --scope project` ou `opencode mcp add`
em um diretório temporário privado. Só as entradas verificadas são
aplicadas junto com as demais mudanças do workspace. Se o cliente estiver
ausente, for incompatível ou tiver apenas um comando global, o kit usa
o arquivo nativo do projeto. `sync --dry-run` e `sync --check` consultam
o plano sem chamar os clientes nativos.

Codex lê `.codex/config.toml`, Claude lê `.mcp.json`, e o Copilot CLI
lê `.mcp.json` quando presente ou `.github/mcp.json` nos demais projetos.
O sync aponta conflitos se a raiz ocultaria entradas próprias do Copilot
ou impediria aplicar o escopo e os filtros declarados.
VS Code usa `.vscode/mcp.json` para MCPs do editor, e OpenCode 2 lê
`mcp.servers` em `opencode.json(c)`. A sincronização preserva as
configurações existentes e registra as entradas gerenciadas em
`.pbai4devs/mcp/managed.local.json`. O cliente decide a confiança no projeto
e cuida do início do servidor, da autenticação e das chamadas MCP.

[Compatibilidade](../COMPATIBILITY.md)

[reading-en]: ../../../../.pbai4devs/mcp/README.md
[reading-pt]: README.md
[reading-es]: ../../../es/kit/mcp/README.md
