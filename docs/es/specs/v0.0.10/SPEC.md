---
description: Publicación de la documentación de instalación y de la distribución en los dos registries.
status: approved
version: 0.0.10
---

# Publicar y verificar las dos vías de instalación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Publicar la versión 0.0.10 con las guías de requisitos previos e instalación ya
aprobadas. Ofrecer los mismos bytes en npm y GitHub Packages y demostrar el
consumo de la versión publicada desde los dos destinos.

## Contrato

- Mantener npm público sin login y GitHub Packages con su propia
  autenticación.
- Usar solo el artefacto aprobado por el CI del commit del tag.
- Comprobar la versión, la integridad, la visibilidad pública y la asociación
  con el repositorio.
- Incluir los dos comandos de instalación en el README, las guías y las notas
  de la release.
- Preservar las versiones anteriores, los archivos humanos y las
  configuraciones existentes.
- Guardar las descargas y las evidencias en directorios ignorados.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | Versión, lockfile, changelog, guías y notas coherentes con 0.0.10. |
| AC-002 | CI aprobado en los cuatro perfiles y tag en el commit verificado. |
| AC-003 | Versión 0.0.10 pública en los dos registries, con los mismos bytes del CI. |
| AC-004 | Versión, init, doctor y sync --check pasan en los dos registries. |
| AC-005 | Licencia y guías incluidas, sin artefactos locales ni credenciales. |

## Validación

Probar la generación de las notas y la distribución local. Tras el CI, publicar
el tag, descargar el artefacto original y comparar los checksums de la release
y de los registries.
Usar cachés y proyectos nuevos: npm sin credenciales; GitHub con un token
exclusivo.
Comprobar `latest`, el README público, la licencia y los cuatro comandos de la
CLI.

Los instaladores nativos de los sistemas se documentan con fuentes oficiales;
esta release no afirma haberlos reinstalado en máquinas que ya tienen los
requisitos previos.

[reading-en]: ../../../specs/v0.0.10/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.10/SPEC.md
[reading-es]: SPEC.md
