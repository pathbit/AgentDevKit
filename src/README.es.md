---
description: Código de la CLI y del instalador de AgentDevKit.
---

# Código del paquete

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

La CLI, la instalación, el idioma y los siguientes pasos usan los recursos
compartidos.
Este directorio no forma parte de los recursos instalados en los proyectos.

| Módulo | Responsabilidad |
| --- | --- |
| `cli.mjs` | Entrada estable de la CLI. |
| `cli/` | Argumentos, ejecución, salida, avisos e informe de recuperación. |
| `install.mjs` | API de instalación, sync y diagnóstico que usa la CLI. |
| `installation/` | Plan, área de preparación, archivos administrados y transacción. |
| `config.mjs` | Rutas, versión y metadatos del paquete. |
| `adapters/` | Acceso a las estructuras compartidas de los agentes. |
| `i18n.mjs` y `next.mjs` | Idiomas y orientación sobre la siguiente acción. |
| `legacy-documentation.mjs` | Evidencias y recorrido para documentar un sistema existente. |
| `plugins.mjs` | Catálogo opcional y derivación a los gestores locales. |
| `installed-language.mjs` | Idioma de un comando ejecutado sin `--lang`. |

En `installation/`, `plan.mjs` coordina el plan. `prepare-stage.mjs` prepara la
copia privada y `stage-cleanup.mjs` se ocupa de su limpieza y sus diagnósticos.
`plan-state.mjs` concilia la propuesta con el estado registrado y
`native-outputs.mjs` concilia las referencias con los destinos del proyecto.
`apply.mjs` revalida el plan antes de escribir y usa `publish-file.mjs` para
publicar archivos. `state.mjs`, `legacy-state.mjs`, `ownership.mjs` y
`git-index.mjs` concentran la lectura, la migración, la propiedad y las
verificaciones del índice. `filesystem.mjs` reúne las operaciones seguras con
rutas y archivos, y `source-lock.mjs` registra las fuentes del hub de un
proyecto versionado.

Para un hub instalado por una versión anterior, `earlier-hub.mjs` lo reconoce,
`legacy-layout.mjs` mueve sus recursos a los nombres actuales y
`earlier-mirrors.mjs` vuelve a generar los archivos de cliente en un área de
preparación privada, para que se puedan eliminar los que no se editaron. Los
controles compartidos de Git, metadatos y recuperación están en
`.pbai4devs/scripts/lib/`.

Lo que el instalador garantiza ante hardlinks, ACL y fallos de limpieza del
área de preparación está en
[garantías y límites](https://github.com/pathbit/AgentDevKit/blob/main/docs/es/maintainers/limits.md).

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
