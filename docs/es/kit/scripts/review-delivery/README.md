---
description: Verificación de los documentos, la revisión y las evidencias de una entrega.
language: es
---

# Revisar la entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Referencia del script. La secuencia de uso está en el
[comando](../../commands/review-delivery/COMMAND.md) y los campos del informe,
en la [plantilla](../../templates/delivery-review/TEMPLATE.md).

```sh
node .pbai4devs/scripts/review-delivery/SCRIPT.mjs prepare --id my-change
```

## `prepare`

- `--spec path/SPEC.md` extrae de la spec los criterios `AC-001`.
- `--scope file` limita la revisión; sin él, la instantánea recoge los cambios
  de Git.
- `--document file` incluye un PRD, un diseño y otros documentos.
- Los archivos README, AGENTS, CLAUDE y GEMINI versionables de la raíz forman
  parte de la revisión, incluso sin cambios. Las salidas locales ignoradas fuera
  del índice no son documentos obligatorios; los documentos rastreados siguen
  cubiertos aunque una regla ignore coincida con su nombre.
- La recopilación automática bloquea submódulos, sparse index, flags que ocultan
  cambios y filtros de Git aplicados; usa `--scope` cuando se conozca el
  alcance. El split index y el clon parcial se rechazan en cualquier modo.
- Las consultas a Git desactivan fsmonitor solo en el subproceso; no se cambia
  ninguna configuración.
- El informe está en `.agent-tests/<id>/<ejecucion>/`, con el alcance conservado
  en `baseline.json`.

## `seal` y `check`

- `seal <ruta/review.json>` registra en `seal.json` los hashes del informe y de
  la prueba.
- `check <ruta/review.json>` valida solo el alcance de los informes. Rechaza
  resultados pendientes, evidencias ausentes o versionadas y archivos
  modificados después de la revisión.
- Los cambios posteriores exigen una nueva ejecución, conservando las evidencias
  anteriores.
- La eliminación preparada (staged) de un archivo que sigue presente e ignorado
  se registra como `indexAction: untrack`. La instantánea conserva su hash
  físico; los cambios en el archivo, en la regla ignore o en esa acción del
  índice invalidan la revisión. Las diferencias entre el índice y el contenido
  probado siguen bloqueadas, incluso con `--scope`.
- Las salidas correctas incluyen `reviewVerification: "not-verified"`: el script
  comprueba el registro; no autentica al revisor ni confirma que la revisión
  haya ocurrido. La revisión semántica sigue siendo del revisor.

## `check-commit` y `check-merge`

- `check-commit <informe> [otros-informes...]`: la unión de las revisiones
  selladas debe cubrir todos los archivos preparados, incluidos los dos extremos
  de los renombrados. Solo acepta archivos normales con modo de Git `100644` y
  compara los bytes preparados con los revisados; se bloquean las
  normalizaciones por filtros o CRLF que cambien los bytes. Cada blob preparado
  está limitado a 64 MiB. No es atómico.
- `check-merge --target-branch refs/heads/<branch> <informe>
  [otros-informes...]`, desde el lado de origen, antes de un merge fast-forward:
  compara el commit y todo el diff con las revisiones selladas. Bloquea
  historiales divergentes, enlaces, submódulos, archivos ejecutables y
  operaciones de Git de más de 64 MiB.

[reading-en]: ../../../../../.pbai4devs/scripts/review-delivery/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/review-delivery/README.md
[reading-es]: README.md
