---
description: Instalación selectiva y persistente de los agentes que usa el proyecto.
status: approved
version: 0.0.2
---

# Seleccionar agentes por proyecto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Crear solo las referencias de los agentes elegidos, manteniendo el origen único
en `.pbai4devs`. La selección funciona en la terminal, en agentes de escritorio
y en ejecuciones sin interacción. Alcance solicitado y autorizado por el
usuario, según el [PRD](../../product/prd.md), la
[UX](../../product/ux-ui.md) y el [diseño](../../product/design.md).

## Comportamiento

- `init --agents codex,claude` instala los clientes seleccionados.
- `agents` consulta; `agents codex,claude` cambia; `agents all` activa todos.
- En el primer uso interactivo, la CLI pregunta el idioma y los agentes.
- En una aplicación, el agente puede reunir la elección por el chat y pasársela
  a la CLI.
- La prioridad es la opción explícita, la elección guardada y, por último,
  `all`.
- Sin terminal interactiva, con `--yes`, `--json` o `--dry-run`, no hay
  pregunta.
- La selección se persiste en `estado/agentdevkit.json`; `all` mantiene su
  sentido de todos, incluidos los clientes que se añadan en versiones futuras.
- Actualizar, sincronizar, cambiar de idioma y consultar no reactivan clientes
  desmarcados. Los estados antiguos sin selección siguen equivaliendo a `all`.
- Las dependencias de descubrimiento se incluyen: Codex necesita `.agents`, por
  ejemplo. Las carpetas efectivas pueden compartirse entre clientes.
- Desmarcar elimina solo los derivados propios comprobados. Los archivos
  humanos permanecen; los cambios en archivos administrados producen conflictos
  y respaldo.

El hub, los scripts, las plantillas y las herramientas permanecen completos.
Seleccionar agentes no instala herramientas, no elige el stack ni inicia el
producto. No incluye detección por procesos, configuración global de editores
ni login en los clientes.

## Plan

1. Centralizar IDs, alias, dependencias y entradas nativas en los adaptadores.
2. Filtrar el manifiesto y persistir la elección en la instalación.
3. Implementar la consulta, el cambio y las preguntas sin bloquear las
   automatizaciones.
4. Eliminar los derivados desmarcados con las protecciones de propiedad
   existentes.
5. Actualizar las guías y las skills de configuración; sincronizar los
   recursos.
6. Verificar la selección, la migración, la preservación, el paquete real y la
   distribución.

## Criterios de aceptación

| ID | Resultado observable | Prueba |
| --- | --- | --- |
| AC-001 | Genera solo los clientes elegidos y sus dependencias. | Adaptadores |
| AC-002 | La elección explícita y la pregunta interactiva funcionan. | CLI y terminal |
| AC-003 | Sin interacción, se usa la selección guardada o el fallback all. | CLI/JSON |
| AC-004 | La actualización y el sync preservan la elección. | CLI y script directo |
| AC-005 | Cambiar la selección preserva el contenido humano. | Hashes y conflictos |
| AC-006 | Los errores de entrada y la simulación no modifican el destino. | Pruebas negativas |
| AC-007 | El estado heredado y all mantienen la compatibilidad. | Migración y repetición |
| AC-008 | El paquete real, las guías y la revisión se verifican. | Paquete, lint y CI |

Usa Node 24/26, directorios vacíos y existentes e instalaciones desde el
tarball real.
Prueba las raíces, las entradas, los índices y el `.gitignore`; no te quedes
solo con el mensaje de éxito. Ejercita el sincronizador instalado sin depender
de `src/`.

El código de las pruebas se versiona. Los resultados y el informe por criterio
quedan en `.agent-tests/client-selection/<ejecución>/`. La selección de
archivos no demuestra la carga en todas las aplicaciones; registra por separado
lo que se ejecutó.

[Todas las specs](../README.md) · [Wiki](../../README.md)

[reading-en]: ../../../specs/v0.0.2/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.2/SPEC.md
[reading-es]: SPEC.md
