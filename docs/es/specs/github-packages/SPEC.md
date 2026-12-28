---
description: Publicación del paquete único en el registry npm de GitHub.
status: approved
---

# Paquete npm en GitHub Packages

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Publicar `@pathbit/agentdevkit` en GitHub Packages, vinculado a este
repositorio, para instalarlo con `npx`. Alcance confirmado por el usuario en
esta solicitud.
El [PRD](../../product/prd.md), el [diseño](../../product/design.md) y la
[UX de la CLI](../../product/ux-ui.md) ya definen el producto. Este incremento
es un nuevo canal de distribución del paquete existente, sin cambios en la
interfaz de la CLI.

## Contrato

- Un paquete npm con la CLI, las skills y los recursos compartidos.
- Publicar el tarball aprobado del CI, preservando origen, versión y bytes.
- Usar el `GITHUB_TOKEN` de Actions con permiso de escritura de paquetes.
- Incluir la publicación en las releases futuras y permitir añadir al registry
  un tag existente sin volver a crear su release.
- Comprobar la integridad de la versión en el registry; las versiones con otros
  bytes son conflictos. Repetir con bytes iguales es seguro.
- Probar la instalación de la CLI desde el registry, con la credencial del
  workflow.
- Documentar que GitHub Packages exige autenticación incluso para paquetes npm
  públicos; no versionar credenciales ni modificar el login local del usuario.

No separar componentes en varios paquetes, no crear un registry npmjs y no
modificar tags publicados. Dependencia: [v0.0.3](../v0.0.3/SPEC.md).

## Criterios de aceptación

| ID | Resultado | Prueba |
| --- | --- | --- |
| AC-001 | Paquete único con registry y repositorio definidos. | Metadatos. |
| AC-002 | Publica el artifact aprobado, sin repack. | Pruebas y workflow. |
| AC-003 | Repetición y conflictos tratados por integridad. | Pruebas negativas. |
| AC-004 | La CLI instalada desde el registry se ejecuta correctamente. | Actions real. |
| AC-005 | Login, npx, límites y mantenimiento documentados. | Lint y revisión. |

Evidencias en `.agent-tests/github-packages/`, fuera de Git. La publicación de
la versión 0.0.3 usa el artefacto de su tag existente; las versiones futuras
siguen el CI.

[Specs](../README.md) · [Roadmap](../../product/roadmap.md)

[reading-en]: ../../../specs/github-packages/SPEC.md
[reading-pt]: ../../../pt-BR/specs/github-packages/SPEC.md
[reading-es]: SPEC.md
