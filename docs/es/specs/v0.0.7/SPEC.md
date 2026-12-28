---
description: Pruebas en proyectos reales y protección de artefactos locales.
status: approved
version: 0.0.7
---

# Compatibilidad con proyectos existentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo y autorización

Atender la petición de probar el paquete publicado en proyectos open source con
contenido real, usando clones en `tmp/`, que está ignorado. Corregir la falta
de protección de artefactos que se detectó en proyectos que no tenían las
reglas de AgentDevKit.

El trabajo usa el [PRD](../../product/prd.md),
el [diseño](../../product/design.md) y la
[distribución pública](../v0.0.6/SPEC.md). No modifica las aplicaciones
clonadas.

## Contrato

- Clonar commits fijos de Express, Zod y Chi; preservar los proyectos
  originales.
- Comparar bytes, tipos, permisos, enlaces, HEAD y cambios staged.
- Verificar la instalación, la actualización, la repetición, la skill propia y
  los conflictos.
- Proteger los artefactos en el ignore local sin reescribir el `.gitignore` del
  usuario ni quitar del índice archivos humanos. Respetar los proyectos
  hermanos y las excepciones.
- Mantener el rechazo de enlaces simbólicos. Un bloqueo seguro no demuestra una
  instalación correcta; informarlo y verificar que no haya cambios.
- Versionar la prueba; guardar clones, logs y resultados solo en `tmp/`.
- Publicar las correcciones como una nueva versión estable; repetir la prueba
  pública.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | La matriz real registra el resultado y la preservación por proyecto. |
| AC-002 | Los artefactos se ignoran sin modificar fuentes ni proyectos hermanos. |
| AC-003 | Las regresiones y la revisión independiente aprueban la corrección. |
| AC-004 | El paquete estable publicado repite los resultados y actualiza el router. |

## Verificación

- **AC-001:** ejecutar el runner contra npm, incluidos el caso staged y los
  bloqueos; registrar commits, versión y hashes. No confundirlo con las pruebas
  de las aplicaciones.
- **AC-002:** probar Git, la instalación sin Git, un proyecto anidado,
  mayúsculas y minúsculas mezcladas, excepciones humanas y artefactos ya
  rastreados. No forzar sobrescrituras.
- **AC-003:** ejecutar las pruebas del paquete, la infraestructura, el lint y
  la distribución.
  Comparar las pruebas nativas de Express antes y después, sin modificar sus
  fuentes.
- **AC-004:** comprobar la release, `latest`, el checksum y la instalación
  anónima; repetir la matriz con el paquete publicado y actualizar el router
  con respaldo y diagnóstico.

Las evidencias de los clones quedan en `tmp/oss-compatibility/`; el informe de
revisión en `.agent-tests/oss-compatibility/` hace referencia a copias de esas
pruebas.
Zod y Chi no tendrán pruebas nativas sin los runtimes/gestores que exigen.
No concluir una compatibilidad universal a partir de esta matriz.

## Documentación afectada

Actualizar la instalación, las pruebas, el changelog, los índices y el roadmap.
Documentar la protección de artefactos locales y los límites de las
configuraciones preexistentes.

[reading-en]: ../../../specs/v0.0.7/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.7/SPEC.md
[reading-es]: SPEC.md
