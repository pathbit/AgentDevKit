---
description: Preparación del servidor MCP local de dotcontext y conexión explícita por cliente.
language: es
---

# Dotcontext MCP

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El plugin instala [`@dotcontext/mcp`, del proyecto de Vinicius Lana][source],
bajo la [licencia MIT][license]. El binario `dotcontext-mcp` usa `--help` para
la comprobación de instalación. El servidor funciona por stdio cuando el cliente
lo inicia con `serve`.

```console
npx @pathbit/agentdevkit plugins install dotcontext-mcp
npx @pathbit/agentdevkit plugins check dotcontext-mcp
```

La instalación requiere selección explícita. Conectar el servidor requiere una
acción aparte en el cliente elegido. Los pasos anteriores solo preparan el
paquete y el lanzador local del kit. Habilitar hooks es una operación propia de
dotcontext. La licencia de la distribución incluye el aviso de copyright de
AI Coders Academy.

## Conectar por stdio

Usa el lanzador `.pbai4devs/tools/bin/dotcontext-mcp.mjs` directamente como
proceso del servidor. Así, stdin y stdout transportan los mensajes MCP. Pasa la
raíz del proyecto en `--repo-path` para que el servidor trabaje sobre el destino
indicado, incluso cuando el cliente inicie el proceso en otro directorio.

Elige un cliente y añade la entrada al archivo existente, conservando los demás
servidores y ajustes. Sustituye `/proyecto` y `/ruta/node` por las rutas
absolutas del proyecto y de Node 24+ en tu máquina.

| Cliente | Archivo y clave de la entrada |
| --- | --- |
| [Claude Code][claude] | `.mcp.json` en la raíz, bajo `mcpServers.dotcontext`. |
| [Cursor][cursor] | `.cursor/mcp.json`, bajo `mcpServers.dotcontext`. |
| [VS Code][vscode] | `.vscode/mcp.json`, bajo `servers.dotcontext`. |

Para estos clientes, usa los siguientes campos en la entrada `dotcontext`.

```json
{
  "type": "stdio",
  "command": "/ruta/node",
  "args": [
    "/proyecto/.pbai4devs/tools/bin/dotcontext-mcp.mjs",
    "serve",
    "--repo-path",
    "/proyecto"
  ]
}
```

En [Codex][codex], añade la tabla a `.codex/config.toml` en el proyecto de
confianza.

```toml
[mcp_servers.dotcontext]
command = "/ruta/node"
args = [
  "/proyecto/.pbai4devs/tools/bin/dotcontext-mcp.mjs",
  "serve",
  "--repo-path",
  "/proyecto",
]
```

Confirma en el cliente que el servidor aparece como conectado y que las
herramientas de contexto y del flujo PREVC están visibles, incluidas
`workflow-init` y `workflow-status`. La acción explícita `context init` de
dotcontext crea el scaffold del proyecto y puede añadir instrucciones y reglas
ignore.
Las acciones MCP siguen el [contrato de dotcontext][source].

[Herramientas](../README.md)

[source]: https://github.com/vinilana/dotcontext#mcp-server-setup
[license]: https://github.com/vinilana/dotcontext/blob/3a2733eba50cb13cf4913eb08de4e879e2cb5e23/LICENSE
[claude]: https://code.claude.com/docs/en/mcp
[cursor]: https://cursor.com/docs/mcp
[vscode]: https://code.visualstudio.com/docs/agent-customization/mcp-servers
[codex]: https://developers.openai.com/codex/mcp

[reading-en]: ../../../../../.pbai4devs/tools/dotcontext-mcp/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/dotcontext-mcp/README.md
[reading-es]: README.md
