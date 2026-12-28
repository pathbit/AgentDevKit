---
description: Catálogo de CLI y herramientas condicionales para los agentes.
language: es
---

# Herramientas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Cada carpeta mantiene un `TOOL.json`, un `SCRIPT.mjs` y una guía.
El catálogo local `catalog.json` relaciona estas definiciones con los comandos
de instalación, actualización, comprobación y ejecución. Cuando edites
definiciones, ejecuta `sync-agents` y `--check`; las versiones instaladas se
guardan en el estado local.
Para npm, el instalador consulta `latest` y usa `--ignore-scripts`.
Los escáneres nativos usan versiones revisadas y hashes SHA-256 en `TOOL.json`;
`update` aplica ese pin. Los paquetes y el estado quedan en `<nombre>/.local/`;
la caché en `.cache/` y los lanzadores en `bin/`, todos ignorados. Las
herramientas quedan solo en `.pbai4devs`.

| CLI | Grupo | Uso |
| --- | --- | --- |
| [agent-browser][browser] | base | Automatización web. |
| [markdownlint-cli2][lint] | base | Lint de Markdown. |
| [agent-desktop][desktop] | desktop | Automatización de escritorio. |
| [skills][skills] | discovery | Descubrimiento de skills. |
| [just-bash][bash] | shell | Shell sobre un sistema virtual. |
| [opensrc][source] | source | Código fuente de dependencias. |
| [webreel][video] | video | Guiones de grabación del navegador y videos. |
| [portless][proxy] | proxy | Proxy y URL locales estables. |
| [gitleaks](gitleaks/README.md) | security | Secretos en archivos y en Git. |
| [osv-scanner](osv-scanner/README.md) | security | Dependencias contra una base de datos local. |
| [opengrep](opengrep/README.md) | security | Código con reglas locales. |
| [openspec](openspec/README.md) | workflow | Validación y archivado de deltas. |
| [dotcontext-mcp](dotcontext-mcp/README.md) | workflow | Servidor MCP local por stdio. |

`setup` instala y comprueba las CLI compatibles de la selección general. El
grupo `base` selecciona el navegador y el linter. El grupo `security` selecciona
los tres escáneres. Las herramientas del grupo `workflow` requieren selección
explícita por nombre o por grupo. La selección general `all` omite estas
entradas.

```console
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs setup workflow
```

Las bases de datos de vulnerabilidades se preparan por separado; instalar la CLI
no convierte una base de datos ausente en un resultado limpio.
Comprueba Node/npm con el [primer uso][manager] antes de ejecutar los scripts.
El instalador usa el mismo Node 24+ con npm en todos los sistemas. Las
plataformas admitidas se indican en cada `TOOL.json`; que npm no imponga una
restricción no prueba que el SO se haya probado.

```console
node .pbai4devs/tools/skills/SCRIPT.mjs install
node .pbai4devs/tools/skills/SCRIPT.mjs update
node .pbai4devs/tools/skills/SCRIPT.mjs check
node .pbai4devs/tools/skills/SCRIPT.mjs run --version
```

Usa los mismos comandos en macOS, Linux y Windows. `install` reutiliza una
instalación sana; `update` consulta `latest`; `check` verifica sin red; `run`
ejecuta sin instalar; `info` muestra la configuración. Sin una acción, se
muestra la ayuda. `unlock <nombre>` en el instalador solo recupera locks locales
de procesos cuya finalización esté probada; conserva los locks activos y los de
origen incierto.
El [instalador común][manager] acepta nombres o grupos, como en `setup`,
`install base`, `update video`, `check source` y `list`.

La preparación verifica la CLI; los flujos de aplicación necesitan su propia
prueba específica.
El [flujo de seguridad](../commands/audit-security/COMMAND.md) usa análisis sin
conexión e informes censurados. Las descargas públicas requieren acceso a la
red, no una cuenta.
Skills usa descubrimiento sin importación automática ni symlinks. Portless es
opt-in: la preparación no inicia un proxy. Webreel requiere ejecutables
explícitos para grabar sin descargar recursos en `~/.webreel`; su guía enumera
los overrides. Usa las rutas de estado que admite `envPaths`, sin cambiar
`HOME`. Versiona las pruebas y los guiones de grabación; los resultados, videos
y capturas quedan en `.agent-tests/`.

[browser]: agent-browser/README.md
[lint]: markdownlint-cli2/README.md
[desktop]: agent-desktop/README.md
[skills]: skills/README.md
[bash]: just-bash/README.md
[source]: opensrc/README.md
[video]: webreel/README.md
[proxy]: portless/README.md
[manager]: ../scripts/prepare-tools/README.md

[reading-en]: ../../../../.pbai4devs/tools/README.md
[reading-pt]: ../../../pt-BR/kit/tools/README.md
[reading-es]: README.md
