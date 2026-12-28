---
description: Preservar el ignore del proyecto al instalar AgentDevKit.
---

# Ignore del proyecto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> Esta spec registra el contrato histórico de la release. La decisión posterior
> es no editar `.git/info/exclude` ni crear o modificar ignores en la raíz o en
> los clientes. También se conservan los ignores existentes en el hub. La
> actualización de los criterios y su validación están pendientes en el
> [roadmap](../../product/roadmap.md).

El archivo `.gitignore` de la raíz pertenece al proyecto. La instalación, la
actualización y la sincronización preservan sus bytes, sus permisos y su estado
en el índice Git, incluso cuando un estado antiguo del kit registra ese
archivo.

## Criterios de aceptación

- AC-001: El kit no crea, modifica, elimina ni quita del índice el `.gitignore`
  de la raíz.
- AC-002: Los derivados y los artefactos locales se protegen mediante
  `.git/info/exclude`.
- AC-003: Los conflictos con reglas humanas se informan antes de los cambios;
  las excepciones ambiguas no se consideran seguras solo porque el archivo no
  exista.
- AC-004: Sin Git, la instalación informa del pendiente e indica ejecutar la
  sincronización después de `git init` y antes de `git add`.
- AC-005: Los archivos humanos y las configuraciones existentes se preservan.
- AC-006: La instalación y la actualización se verifican en proyectos usando el
  paquete.

## Verificación

Las pruebas de exclusión local cubren negaciones, migración, archivos
rastreados, permisos y worktrees. Las pruebas de instalación y compatibilidad
comprueban la preservación del proyecto y el comportamiento con y sin Git.

[reading-en]: ../../../specs/project-ignore/SPEC.md
[reading-pt]: ../../../pt-BR/specs/project-ignore/SPEC.md
[reading-es]: SPEC.md
