---
description: Creación y publicación seguras de tags de versiones verificadas.
---

# Tags automáticos de release

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Criterios de aceptación

- AC-001: El CI crea `v<versión>` en el commit de la rama principal solo
  después de que pase toda la matriz e inicia la publicación del mismo commit.
- AC-002: Los cambios sin versión nueva no duplican publicaciones; los tags
  existentes nunca se mueven y las colisiones o regresiones de versión impiden
  la publicación.
- AC-003: La release y los dos paquetes usan el mismo artefacto y la misma
  versión del tag; la publicación exige el CI completo aprobado.
- AC-004: Las pruebas verifican eventos indebidos, fallos, colisiones,
  reanudación y carreras sin crear tags ni publicar paquetes reales.

[reading-en]: ../../../specs/automatic-release-tags/SPEC.md
[reading-pt]: ../../../pt-BR/specs/automatic-release-tags/SPEC.md
[reading-es]: SPEC.md
