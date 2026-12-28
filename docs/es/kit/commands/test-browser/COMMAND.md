---
description: Verifica un flujo web real con las herramientas de navegador disponibles.
language: es
---

# Probar en el navegador

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: URL, acciones y resultado esperado. Requisitos previos: una aplicación
accesible, datos de prueba y una herramienta de navegador disponible. Reúne lo
que falte.

Sigue [verify-work](../../skills/project/verify-work/SKILL.md)
para el flujo web. Usa las pruebas del proyecto, agent-browser o el
[runner de Playwright](../../scripts/test-browser/REFERENCE.md), según las
herramientas disponibles. El runner MCP no es un programa Node.

Salida: aserciones, consola/red, viewports y el resultado de cada criterio;
informes y capturas en `.agent-tests/`. Los fixtures de infraestructura no
prueban el producto.

[reading-en]: ../../../../../.pbai4devs/commands/test-browser/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/test-browser/COMMAND.md
[reading-es]: COMMAND.md
