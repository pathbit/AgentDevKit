---
description: Exclusión local de clientes con elección explícita del proyecto.
---

# Ignore de clientes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> Esta spec registra el contrato histórico de la release. La decisión posterior
> es no editar `.git/info/exclude` ni crear o modificar ignores en la raíz o en
> los clientes. También se conservan los ignores existentes en el hub, aunque
> algunos archivos queden visibles. La revisión y la validación están
> pendientes en el [roadmap](../../product/roadmap.md).

Git no aplica `../` en el `.gitignore` del hub a las carpetas hermanas. El kit
usa exclusiones locales de Git y el proyecto elige las excepciones en su
`.gitignore`.

## Criterios de aceptación

- AC-001: Las carpetas de clientes se ignoran por defecto en los repositorios
  Git, sin modificar el `.gitignore` de la raíz.
- AC-002: Una excepción literal de la raíz, como `!/.claude/`, permite
  versionar el cliente y sigue vigente después de instalar, actualizar y
  sincronizar.
- AC-003: Las credenciales y los artefactos siguen protegidos; las excepciones
  inseguras se informan antes de cualquier cambio.
- AC-004: Los archivos humanos y el índice Git, incluidos los cambios
  preparados, se preservan. Los archivos ya rastreados siguen rastreados.
- AC-005: La documentación y las pruebas explican y verifican la precedencia,
  los límites, los clones, los clientes compartidos, los escenarios sin Git y
  los sistemas admitidos.

[reading-en]: ../../../specs/client-ignore/SPEC.md
[reading-pt]: ../../../pt-BR/specs/client-ignore/SPEC.md
[reading-es]: SPEC.md
