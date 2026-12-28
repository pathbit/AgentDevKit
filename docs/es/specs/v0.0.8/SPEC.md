---
description: Correcciones verificadas de preservación, transacciones e interfaz CLI.
status: approved
version: 0.0.8
---

# Preservación y validación a fondo

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo y autorización

Atender la petición de una revisión profunda, corrigiendo los fallos
comprobados y publicando una nueva versión estable tras la validación. Esta
etapa continúa el [PRD](../../product/prd.md), el
[diseño](../../product/design.md) y las
[pruebas en proyectos reales](../v0.0.7/SPEC.md).

## Contrato

- No borrar ni sobrescribir archivos humanos por el aspecto de su Markdown.
  Exigir propiedad comprobada para la limpieza automática de referencias.
- Rechazar los conflictos conocidos antes de escribir. Ante fallos posteriores,
  restaurar los cambios propios sin reemplazar ediciones humanas concurrentes.
- Preservar los permisos en la actualización, el respaldo y el rollback,
  también en archivos de solo lectura cuando el sistema permita la operación.
- Rechazar componentes simbólicos en las rutas locales de herramientas, también
  después de operaciones externas, antes de escribir o confirmar una
  instalación.
- Preservar íntegros los argumentos después de `tools ... --`; la ayuda y la
  versión no exigen un directorio de proyecto válido.
- Comprobar los artefactos existentes y las excepciones literales además de los
  nombres de muestra, sin leer ignores de proyectos hermanos ni quitar del
  índice archivos humanos.
- Mantener el rechazo de los enlaces simbólicos incompatibles de Zod; no
  convertir ese bloqueo documentado en una instalación correcta.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | El Markdown humano se preserva; la limpieza usa propiedad comprobada. |
| AC-002 | Los fallos no dejan escrituras propias parciales ni cambian permisos. |
| AC-003 | El gestor no escribe fuera de la instalación a través de enlaces simbólicos. |
| AC-004 | La CLI reenvía los argumentos; la ayuda funciona sin proyecto. |
| AC-005 | El ignore protege los artefactos sin invadir proyectos hermanos. |
| AC-006 | Se verifican las regresiones, el paquete público y la actualización del router. |

## Verificación

Para AC-001 a AC-005, conservar las reproducciones anteriores y las pruebas de
regresión que fallan antes de la corrección, con aserciones de contenido, modo,
estado y Git.
Ejecutar las pruebas relevantes en Node 24/26 y revisar los diffs de forma
independiente. Las limitaciones de plataforma deben quedar explícitas.

Para AC-006, ejecutar la pipeline completa, los escenarios de madurez y la
matriz OSS del paquete generado. Confirmar en el CI Linux, macOS y Windows;
publicar el mismo TGZ, comparar el checksum y repetir el consumo público.
Actualizar el router con vista previa, respaldo, diagnóstico y comparación con
la línea base, preservando el índice existente.

Las pruebas y las fixtures se versionan. Los clones y las evidencias quedan en
`tmp/` y el registro de revisión en `.agent-tests/`. No prometer una ausencia
universal de bugs.

## Documentación afectada

Actualizar la referencia de la CLI, la instalación, las herramientas, el
changelog, el README, el roadmap y los índices. No crear documentos de producto
en los proyectos consumidores.

[reading-en]: ../../../specs/v0.0.8/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.8/SPEC.md
[reading-es]: SPEC.md
