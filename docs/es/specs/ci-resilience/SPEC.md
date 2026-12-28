---
description: Ejecución portable y publicación fiables después de fallos del CI.
---

# Fiabilidad de la pipeline

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Las verificaciones deben identificar la causa de los fallos y dar margen a
runners de distintas velocidades, sin reducir la cobertura ni liberar un
paquete antes de que aprueben todos los jobs.

## Criterios de aceptación

- AC-001: Las pruebas portables se ejecutan en grupos independientes en Windows
  y macOS; un fallo en cualquier grupo hace fallar el CI. El comando local
  sigue ejecutando todos los grupos y las suites críticas siguen cubiertas.
- AC-002: Los procesos de prueba y publicación informan de errores y señales
  útiles sin exponer credenciales. El tiempo agotado sigue siendo un fallo.
- AC-003: La release espera al CI durante el periodo configurado, con margen
  para la duración y la cola; sigue exigiendo el artefacto del commit y del
  intento aprobados y no acepta un CI fallido o de otro origen.
- AC-004: Linux, Windows y macOS ejecutan las verificaciones del CI real; los
  dos registries reciben y verifican el mismo paquete aprobado, si hay release.
- AC-005: La documentación explica los perfiles y cómo repetir todos los jobs
  al recuperar el artefacto de un intento anterior.

## Verificación

Ejecuta pruebas de regresión de los límites, los fallos, los grupos y la
publicación, además del perfil completo en local. Sigue los runners reales y la
release hasta que terminen; registra los resultados y la revisión independiente
en el gate de entrega.

[reading-en]: ../../../specs/ci-resilience/SPEC.md
[reading-pt]: ../../../pt-BR/specs/ci-resilience/SPEC.md
[reading-es]: SPEC.md
