---
description: Catálogo revisado y copias locales de skills externas.
language: es
---

# Skills externas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

[CATALOG.json](../../../../.pbai4devs/external-skills/CATALOG.json) registra el
origen, el commit inmutable, el archivo, el nombre, la licencia, la finalidad y
la revisión local. `reviewed` significa que la entrada se seleccionó para el uso
descrito. Las instrucciones del usuario y las reglas del proyecto prevalecen.
Las entradas `candidate` están disponibles para consultarlas y evaluar su
origen.

Usa el [gestor](../scripts/manage-external-skills/README.md) para listar,
descubrir, instalar, comprobar o leer una entrada. Instala antes la CLI
`skills` con el gestor de herramientas. Node.js 24+ es el runtime común.
En la CLI, `agentdevkit plugins list` y `plugins info <id>` muestran el origen,
la licencia y el estado de revisión. El gestor explica cómo preparar una entrada
revisada.

Las copias completas quedan en `.local/<id>/`, con las referencias y licencias
que incluya la fuente. La CLI oficial las descarga y las copia; ninguna skill
se refleja en `.pbai4devs/skills/`, en carpetas de clientes ni en directorios
globales. Solo se versionan el catálogo, las guías y las automatizaciones
propias del kit. `licenseSource` apunta a la declaración de licencia en el
mismo commit, incluso cuando está en la raíz del repositorio y no viene con la
carpeta de la skill.

Las actualizaciones exigen revisar y registrar un nuevo SHA en el catálogo.
Leer una skill no ejecuta sus instrucciones: aplícala solo a la tarea
pertinente. Las evidencias quedan en `.agent-tests/`; la publicación, la
instalación global y los flujos externos que modifican el proyecto dependen de
que se pidan. Spec Kit y OpenSpec siguen sus propios flujos y este catálogo no
los inicia.

Las notas de cada entrada registran las dependencias y el contenido remoto
adicional. El pin congela los archivos copiados; las reglas que se obtengan
después de `main` requieren una nueva lectura antes de usarlas.

## Seguridad local

OpenAI Security Best Practices, OpenAI Security Threat Model y GitHub Security
Review tienen entradas revisadas para lectura local. El catálogo registra sus
límites: no trates las watchlists antiguas como una base actual ni incluyas
secretos en los informes. El flujo del kit usa escáneres locales y no exige
ninguna cuenta externa.
Trail of Bits Differential Review es una referencia candidata CC-BY-SA-4.0;
conserva la atribución y la licencia, y no copies su contenido en archivos MIT.

Consulta los [criterios de selección y adopción][security].

## Otras fuentes y flujos

| Fuente | Uso |
| --- | --- |
| [Vercel](https://vercel.com/docs/agent-resources/skills), [CLI skills](https://github.com/vercel-labs/skills) | Descubrimiento y descarga con la CLI ya preparada. |
| [Cloudflare](https://github.com/cloudflare/skills), [APIs de skills](https://developers.cloudflare.com/agents/tools/skills/) | El catálogo local y las APIs del runtime son recursos distintos. |
| [Microsoft](https://github.com/microsoft/skills), [Anthropic](https://github.com/anthropics/skills), [OpenAI](https://github.com/openai/skills) | Referencias según la tarea; comprueba la licencia y las dependencias de cada carpeta. |
| [Oracle](https://github.com/oracle/skills) | Candidatas para bases de datos y Graal; su uso depende del stack. |
| [Tech Leads Club](https://github.com/tech-leads-club/agent-skills) | Fuente comunitaria; revisa la licencia y los destinos de las evidencias. |
| [Spec Kit](https://github.github.com/spec-kit/), [código](https://github.com/github/spec-kit) | Aprovecha las fases, los artefactos y la convergencia; la CLI de Python/uv queda fuera del runtime Node adoptado. |
| [OpenSpec](https://openspec.dev/), [código](https://github.com/Fission-AI/OpenSpec) | Flujo propio de proposal/design/tasks/verify; `init` exige una decisión explícita porque modifica el proyecto. |
| [Dotcontext](https://github.com/vinilana/dotcontext), antes [AI Coders Context](https://www.npmjs.com/package/@ai-coders/context) | Evalúa a mano el flujo PREVC y `.context`; la CLI, MCP, el harness y los hooks opcionales pueden cambiar destinos. |

Las entradas revisadas de Microsoft, Anthropic y OpenAI están identificadas en
el catálogo. Vercel Writing Guidelines debe aportar solo principios editoriales
compatibles: sus normas de MDX/TypeScript y su atribución a agentes no
sustituyen las normas locales de Markdown, Node y autoría en Git.

[security]: https://github.com/pathbit/AgentDevKit/blob/main/docs/guides/security-references.md

[reading-en]: ../../../../.pbai4devs/external-skills/README.md
[reading-pt]: ../../../pt-BR/kit/external-skills/README.md
[reading-es]: README.md
