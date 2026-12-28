---
description: Paquete con nombre como forma de instalación y actualización.
status: approved
version: 0.0.5
---

# Instalación desde el registry

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Instalar el paquete publicado en npm público por nombre y versión, sin login.
El usuario eligió este canal para instalar con `npx`, sin descargar la release.

Dependencias: [publicación en GitHub Packages](../github-packages/SPEC.md),
[estructura estándar](../v0.0.4/SPEC.md), [PRD](../../product/prd.md) y
[diseño](../../product/design.md). Cambio solicitado y ejecución autorizada.

## Contrato

- La CLI, las notas y las guías usan `npx` con el nombre, la versión y el
  registry del paquete.
- No exigir login para instalar y enlazar la página pública del paquete.
- Mantener el TGZ como artefacto técnico aprobado, con checksum y procedencia.
- Después de publicar, instalar desde el registry en un proyecto temporal y
  probar la versión, `init`, `doctor` y `sync --check` con una caché nueva, sin
  credenciales.
- Dar prioridad al secret `NPMJS_TOKEN`, asignado a `NPM_TOKEN` en la
  publicación; usar OIDC cuando no exista. La autenticación es solo para quien
  mantiene el paquete.
- Preservar las credenciales fuera de Git, los archivos humanos y las versiones
  anteriores.

## Criterios de aceptación

| ID | Resultado | Prueba |
| --- | --- | --- |
| AC-001 | La CLI sugiere el paquete con nombre en todos los sistemas. | Pruebas y salida. |
| AC-002 | Notas y guías usan el registry y apuntan al paquete. | Lint y revisión. |
| AC-003 | La publicación valida el consumidor y rechaza los fallos. | Pruebas negativas. |
| AC-004 | El paquete se instala desde npm público sin login. | Actions real. |
| AC-005 | Las versiones y los datos anteriores se preservan. | Distribución y Git. |

Evidencias en `.agent-tests/registry-installation/`. El alcance son la CLI y
los archivos; no hay interfaz web ni de escritorio que validar en este cambio.

[Specs](../README.md) · [Paquete npm](../../maintainers/packages.md)

[reading-en]: ../../../specs/v0.0.5/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.5/SPEC.md
[reading-es]: SPEC.md
