---
description: "Wiki de AgentDevKit, del primer uso al mantenimiento del kit."
language: es
---

# Documentación de AgentDevKit

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

AgentDevKit guarda las instrucciones compartidas en `.pbai4devs` y
genera referencias para los agentes de código que selecciones.

## Consulta por objetivo

| Objetivo | Guía |
| --- | --- |
| Hacer la primera petición | [Inicio rápido](../../README.es.md#inicio-r%C3%A1pido) |
| Preparar la máquina | [Requisitos previos](guides/prerequisites.md) |
| Instalar con Node.js y npm | [Instalación](guides/installation.md#instalar) |
| Revisar los archivos generados antes de Git | [Lo que queda en el proyecto][install] |
| Actualizar el kit o cambiar agentes | [Actualizar y elegir agentes][update] |
| Planificar un producto, ejecutar una aplicación o revisar entregas | [Flujo de trabajo][flow] |
| Inventariar o evolucionar la documentación existente | [Inventariar y actualizar](guides/documentation.md) |
| Usar un flujo de planificación existente | [Comparar integraciones](guides/comparacao.md) |
| Personalizar recursos de agentes | [Recursos][resources] · [Clientes compatibles][clients] |
| Ver cada tipo de recurso con un ejemplo | [Tipos de recurso](guides/resources.md#elegir-el-tipo-correcto) |
| Delegar y revisar el trabajo | [Perfiles y colaboración](guides/resources.md#expertos-y-colaboraci%C3%B3n) |
| Registrar servidores MCP | [MCP en el kit](../../.pbai4devs/mcp/README.md) (en portugués) |
| Elegir y verificar herramientas para una tarea | [Complementos y créditos](guides/plugins.md) · [Herramientas y pruebas][tests] |
| Revisar los controles locales | [Escáneres y controles](guides/security.md) |
| Consultar opciones o la salida JSON | [Referencia de la CLI](guides/cli.md) |
| Resolver un problema | [Soluciones y recuperación](guides/troubleshooting.md) |

## Entienda los términos

| Término | Significado |
| --- | --- |
| Skill | Procedimiento que orienta decisiones y acciones de una tarea. |
| Regla | Orientación aplicable a un contexto de trabajo. |
| Orden | Entrada de un caso de uso con pasos, argumentos y salida. |
| Perfil de agente | Responsable de una tarea completa. |
| Agente | Modelo en ejecución en el cliente; lee y sigue las instrucciones. |
| Cliente | Aplicación de IA que lee las referencias, como Claude Code, Codex o Copilot. |
| Adaptador | Traduz referencias al formato de cada cliente. |
| Espejo | Apuntamiento generado para un recurso del origen. |
| Template | Modelo que se rellenará con decisiones del proyecto. |
| Spec | Escopo de una entrega con criterios verificables. |
| Evidencia | Registro de una verificación realmente ejecutada. |

La CLI instala, sincroniza y diagnostica archivos; el agente lee y ejecuta las
instrucciones según las capacidades de su cliente. Una referencia correcta no
prueba que el cliente cargó o ejecutó la skill.

## Producto y mantenimiento

- [PRD](../product/prd.md): problema, público, requisitos y límites.
- [Experiencia de CLI](../product/ux-ui.md): interacción, idiomas y salidas.
- [Diseño técnico](../product/design.md): componentes, estado y preservación de
  archivos.
- [Roadmap](../product/roadmap.md) e [specs](../specs/README.md): alcance de las
  entregas.
- [Tareas](../tasks/README.md): trabajo y evidencias por incremento.
- [Changelog](../../CHANGELOG.md): cambios por versión.
- [Contribuir][contrib] · [Desarrollo][development] · [Ejemplos][examples].
- [Mantenimiento](../maintainers/README.md) ·
  [Releases](../maintainers/maintenance.md) ·
  [Publicación](../maintainers/packages.md) ·
  [Comunidad](../maintainers/community.md).

Esta wiki documenta **AgentDevKit** y no se copia al proyecto que recibe el kit,
que usa los [templates](../../.pbai4devs/templates/README.md) para sus propios
documentos. El README, este índice y las guías están en
[portugués de Brasil][reading-pt], [inglés][reading-en] y [español][reading-es];
los demás documentos, solo en portugués. El idioma guardado en la CLI orienta
los mensajes de la herramienta y la comunicación de los agentes.

[Volver al proyecto](../../README.es.md)

[install]: guides/installation.md#lo-que-est%C3%A1-en-el-proyecto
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
