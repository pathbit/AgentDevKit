---
description: La misma versión pública en npm y GitHub Packages y limpieza del historial fallido.
status: approved
---

# Publicación sincronizada

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Eliminar las ejecuciones antiguas con error, preservando las ejecuciones
aprobadas y las releases publicadas. Publicar el mismo AgentDevKit en npm y
GitHub Packages, sin cambiar el número ni el contenido de una versión ya
publicada.

## Contrato

- Borrar solo las ejecuciones terminadas con un fallo confirmado.
- Preservar tags, releases, assets y ejecuciones aprobadas.
- Usar en los dos registries el TGZ original aprobado por el CI.
- Mantener `npx` desde el npm público sin autenticación como opción
  predeterminada.
- Autenticar GitHub con su propio token, sin compartir credenciales.
- Confirmar la visibilidad pública, la versión y la integridad en los dos
  destinos.
- Publicar en ambos en los próximos tags; permitir completar un solo destino.
- Rechazar una versión existente con bytes distintos; nunca volver a empaquetar
  el tag.

## Criterios de aceptación

| ID | Prueba |
| --- | --- |
| AC-001 | Ejecuciones fallidas eliminadas; las aprobadas y las releases, preservadas. |
| AC-002 | Misma versión y mismo checksum en los dos registries. |
| AC-003 | GitHub público y asociado al repositorio correcto. |
| AC-004 | Tokens aislados y acceso anónimo a npm preservado. |
| AC-005 | La automatización publica en ambos y permite retomar un destino. |
| AC-006 | Pruebas y revisión aprobadas; consumo desde los dos destinos verificado. |

## Validación

Comparar los inventarios remotos antes y después de la limpieza. Probar los
perfiles de registry, los errores de autenticación, la integridad divergente,
la repetición y la selección del workflow.
Completar la versión `0.0.9` en GitHub con su artefacto original, comparar los
registries y probar la instalación, el diagnóstico y la sincronización.

Las pruebas quedan en `tmp/` o `.agent-tests/`, ignoradas por Git.

[reading-en]: ../../../specs/dual-registry/SPEC.md
[reading-pt]: ../../../pt-BR/specs/dual-registry/SPEC.md
[reading-es]: SPEC.md
