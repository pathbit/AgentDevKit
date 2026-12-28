---
description: Inventario de solo lectura de la estructura y la documentación del proyecto.
language: es
---

# Inspeccionar el proyecto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

```sh
node .pbai4devs/scripts/inspect-project/SCRIPT.mjs
```

El JSON identifica la tecnología, los comandos, la estructura y los documentos
existentes.
`documentation.files` conserva las rutas con sus mayúsculas y minúsculas, la
función probable, el tamaño y el hash cuando la lectura cabe en los límites. Las
referencias válidas del estado aparecen en `configured`; los nombres sugieren
funciones, pero no prueban el contenido ni la aprobación.
Para la madurez, el roadmap y las specs se leen en las rutas configuradas; los
estados son declaraciones, y un enlace local no prueba la aprobación ni la
revisión.
Una lista de specs ambigua o incompleta no autoriza a elegir un incremento; el
estado del enlace en el roadmap tampoco es más que un indicio por comprobar.
El inventario de specs lee como máximo 200 entradas por carpeta, 500 entradas en
total, 1 MiB por spec y 16 MiB de specs en total. Si se supera un límite, se
detecta un cambio en una carpeta o spec durante la lectura o una ruta no se
puede verificar, la lista se descarta y se marca como incompleta. La detección
usa la identidad y los metadatos del sistema de archivos; no es atómica y no
garantiza detectar todos los cambios simultáneos o revertidos durante la
inspección.

Los enlaces simbólicos se listan como opacos, sin leer sus destinos. El
contenido de los documentos y los valores de configuración no aparecen en el
informe. `scan` y `warnings` informan de los límites y de la lectura
incompleta; `scan.complete` resume esas condiciones. Una carpeta simbólica como
`docs` también aparece, sin suponer que esté vacía. Los enlaces sin clasificar
reciben `role: unclassified`; mientras quede una frontera sin inspeccionar,
`scan.complete` es falso. No uses un inventario incompleto como prueba de que
faltan documentos.
El inspector vuelve a validar la identidad de las rutas durante la lectura; así
detecta cambios, pero no es una garantía atómica contra todo intercambio
simultáneo.
En el nivel superior del informe, el inventario del proyecto lee hasta seis
niveles de carpetas: `scan.depthLimited` cuenta las carpetas más profundas que
no se leyeron, y `warnings` enumera las cinco primeras con `depth-limit`.
`scan.truncated` indica una lectura interrumpida por el límite de entradas, una
carpeta ilegible o un cambio.

`exclusions` describe las carpetas de clientes, los artefactos y las cachés que
quedan fuera del inventario. Los documentos humanos de `.github`, los ejemplos,
la wiki y los RFC se incluyen. El inventario excluye las referencias generadas
en `.github/skills`, agentes y comandos, además de los directorios de clientes
como `.zcode` y los de configuración como `.copilot`.

El script no crea ni modifica archivos. Lee los documentos relevantes antes de
planificar añadidos; conserva su estructura y usa plantillas solo para los
vacíos.
`--check` verifica la estructura técnica y las raíces de agentes declaradas en
el manifiesto. El manifiesto canónico que solo tiene el encabezado identifica la
selección `none` y no exige carpetas de clientes. Sin manifiesto, la
comprobación mantiene las raíces predeterminadas de la disposición anterior. La
carpeta `.vscode/` depende de que se adopte el editor. Una entrada ignore para
ella no basta por sí sola para exigir que exista.
`--root` solo acepta las fixtures documentadas por el propio comando, sin
ampliar el acceso a otros proyectos.

[reading-en]: ../../../../../.pbai4devs/scripts/inspect-project/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/inspect-project/README.md
[reading-es]: README.md
