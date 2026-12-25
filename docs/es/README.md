---
description: "Wiki de AgentDevKit, del primer uso al mantenimiento del kit."
language: es
---

# Documentación de AgentDevKit

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

AgentDevKit guarda instrucciones para agentes de código en `.pbai4devs` y genera
referencias para los clientes elegidos.

## Consulta por objetivo

| Objetivo | Camino |
| --- | --- |
| Hacer la primera petición | [Inicio rápido](../../README.es.md#inicio-r%C3%A1pido) |
| Preparar la máquina | [Requisitos previos](guides/prerequisites.md) |
| Instalar con Node.js y npm | [Instalación](guides/installation.md#instalar) |
| Comprobar los archivos generados antes de Git | [Lo que queda en el proyecto][install] |
| Actualizar el kit o cambiar de clientes | [Actualizar y elegir agentes][update] |
| Planificar el producto, ejecutar una aplicación o revisar entregas | [Flujo de trabajo][flow] |
| Inventariar o ampliar la documentación existente | [Inventariar y complementar](guides/documentation.md) |
| Ya uso otro flujo de planificación o de contexto | [Comparar funcionalidades](guides/comparacao.md) |
| Personalizar agentes | [Recursos][resources] → [compatibilidad][clients] |
| Entender cada pieza con un ejemplo | [Tipos de recurso](guides/resources.md#elegir-el-tipo-correcto) |
| Elegir especialistas y repartir el trabajo | [Perfiles y colaboración](guides/resources.md#especialistas-y-colaboraci%C3%B3n) |
| Registrar servidores MCP | [MCP en el kit](../../.pbai4devs/mcp/README.md) (en portugués) |
| Elegir y verificar herramientas para una tarea | [Plugins y créditos](guides/plugins.md) · [Herramientas y pruebas][tests] |
| Revisar la seguridad | [Escáneres locales y controles](guides/security.md) |
| Consultar comandos y respuestas JSON | [Referencia de la CLI](guides/cli.md) |
| Resolver una dificultad | [Soluciones y recuperación](guides/troubleshooting.md) |

## Entiende los términos

| Término | Significado |
| --- | --- |
| Skill | Procedimiento que orienta decisiones y acciones de una tarea. |
| Regla | Orientación aplicable a un contexto de trabajo. |
| Comando | Entrada de un caso de uso con pasos, argumentos y salida. |
| Perfil de agente | Responsable de una tarea completa. |
| Agente | Modelo en ejecución en el cliente; lee y sigue las instrucciones. |
| Cliente | Aplicación de IA que lee las referencias, como Claude Code, Codex o Copilot. |
| Adaptador | Traduce las referencias al formato de cada cliente. |
| Espejo | Referencia generada para un recurso del origen. |
| Plantilla | Modelo que se rellenará con decisiones del proyecto. |
| Spec | Alcance de una entrega con criterios verificables. |
| Evidencia | Registro de una verificación realmente ejecutada. |

La CLI instala, sincroniza y diagnostica archivos; el agente lee y ejecuta las
instrucciones según las capacidades de su cliente. Una referencia correcta no
demuestra que el cliente haya cargado o ejecutado la skill.

## Producto y mantenimiento

- [PRD](../product/prd.md): problema, público, requisitos y límites.
- [Experiencia de la CLI](../product/ux-ui.md): interacción, idiomas y salidas.
- [Diseño técnico](../product/design.md): componentes, estado y preservación de
  archivos.
- [Roadmap](../product/roadmap.md) y [specs](../specs/README.md): alcance de las
  entregas.
- [Tareas](../tasks/README.md): trabajo y evidencias por incremento.
- [Changelog](../../CHANGELOG.md): cambios por versión.
- [Contribuir][contrib] · [Desarrollo][development] · [Ejemplos][examples].
- [Mantenimiento](../maintainers/README.md) ·
  [Releases](../maintainers/maintenance.md) ·
  [Publicación](../maintainers/packages.md) ·
  [Comunidad](../maintainers/community.md).

Esta wiki documenta **AgentDevKit** y no se copia al proyecto que recibe el kit,
que usa las [plantillas](../../.pbai4devs/templates/README.md) para sus propios
documentos. El README, este índice y las guías están en
[portugués de Brasil][reading-pt], [inglés][reading-en] y [español][reading-es];
los demás documentos, solo en portugués. El idioma guardado en la CLI orienta
los mensajes de la herramienta y la comunicación de los agentes.

[Volver al proyecto](../../README.es.md)

[install]: guides/installation.md#lo-que-queda-en-el-proyecto
[update]: guides/installation.md#actualizar-y-elegir-agentes
[flow]: guides/workflow.md
[clients]: ../../.pbai4devs/COMPATIBILIDADE.md
[tests]: guides/tools-and-testing.md
[contrib]: ../../CONTRIBUTING.md
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples
[resources]: guides/resources.md
[development]: ../maintainers/development.md

[reading-pt]: ../README.md
[reading-en]: ../en/README.md
[reading-es]: README.md
