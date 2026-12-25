---
description: "Ampliar los documentos existentes y crear solo lo que falta."
language: es
---

# Documentación sin perder el contexto

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Usa `document` para empezar el relevamiento de un sistema y
`atualizar-documentacao` para revisar los documentos afectados por una entrega.
El agente usa el inventario como punto de partida para leer las fuentes y
proponer complementos en las rutas autorizadas.

## Documentar un sistema en uso

Consulta el inventario directamente en la raíz del proyecto, incluso antes de
instalar el kit. Usa `--json` para automatización y `--markdown` para obtener un
borrador.

```console
npx @pathbit/agentdevkit document
npx @pathbit/agentdevkit document --markdown
```

La consulta local reúne manifiestos, nombres de scripts, muestras de código y de
pruebas, infraestructura y documentos. Usa el resultado para elegir los módulos
y flujos que vas a leer. Con el kit instalado, `next --intent document` remite a
la [skill documentar-legado][legado].

En cada flujo relevante, parte de una entrada de código, sigue los efectos y
comprueba las pruebas. Cita archivo, línea, símbolo o prueba para los hechos.
Explica qué evidencias sustentan cada inferencia y qué fuente puede responder a
las preguntas pendientes. Juzga qué sustenta una lectura estática y registra
resultados de ejecución solo cuando se hayan verificado realmente.

Usa la [plantilla de relevamiento][levantamento] para consolidar el análisis.
Para cambios autorizados, complementa los documentos existentes con
`atualizar-documentacao`. Usa el diseño, un ADR o una SPEC cuando necesites
documentar, respectivamente, la arquitectura, una decisión estructural o un
incremento. El relevamiento sigue en borrador hasta la revisión de los hechos y
de las lagunas.

## Comenzar por lo que existe

Después de instalar el kit, pide a tu agente:

```text
Usa atualizar-documentacao. Primero inventaría y lee los documentos existentes.
Propón complementos por archivo, conservando contenido, nombres y decisiones.
Organiza con índices y enlaces; crea solo los documentos que realmente falten.
```

El inventario se puede consultar en la raíz del proyecto:

```console
node .pbai4devs/scripts/inspecionar-projeto/SCRIPT.mjs
```

En el JSON del inspector, `documentation.files` lista los documentos y sus
papeles probables, y `documentation.scan` informa de los límites de la búsqueda.
Lee los archivos antes de usar sus papeles para decidir. Si `ARCHITECTURE.md` ya
describe el diseño del sistema, mantén esa ruta.

## Planificar el complemento

| Situación | Acción |
| --- | --- |
| Documento ya suficiente | Mantenerlo y registrar la ausencia de impacto. |
| Falta una información comprobada | Añadirla a la sección apropiada. |
| Documentos difíciles de encontrar | Crear o completar índices y enlaces. |
| El documento necesario no existe | Acordar la ruta y crear solo lo necesario. |
| Decisión no encontrada o contradictoria | Preguntar antes de escribir. |

Las plantillas ayudan a identificar lagunas. No sustituyen los documentos
existentes. Conserva sus secciones, anclas, hechos y decisiones; repetir el
flujo no debe duplicar contenido. No muevas ni elimines archivos para
estandarizar.

## Proyecto nuevo o existente

En un proyecto existente, aprovecha el README, las guías, los ADR y los
documentos de producto. Preparar el entorno o mejorar la documentación no exige
reiniciar el producto.

En un proyecto nuevo, descubre el producto y la experiencia antes que la
arquitectura y las specs. Mientras el objetivo sea solo configurar agentes,
mantén las plantillas sin inventar PRD, tecnología ni aprobación. Sigue el
[flujo de trabajo](workflow.md).

## Comprobar el resultado

Revisa el diff y los enlaces. Confirma que el contenido anterior se conservó,
que los archivos fuera del plan no cambiaron y que no aparecieron decisiones
inventadas. Usa `verificar-trabalho` y `revisar-entrega`; guarda las pruebas en
`.agent-tests/`.

[Wiki](../README.md) · [Skill compartida][skill] · [Pruebas][tests]

[skill]: ../../../.pbai4devs/skills/projeto/atualizar-documentacao/SKILL.md
[legado]: ../../../.pbai4devs/skills/projeto/documentar-legado/SKILL.md
[levantamento]: ../../../.pbai4devs/templates/levantamento-legado/TEMPLATE.md
[tests]: https://github.com/pathbit/AgentDevKit/blob/main/tests/README.md

[reading-pt]: ../../guides/documentation.md
[reading-en]: ../../en/guides/documentation.md
[reading-es]: documentation.md
