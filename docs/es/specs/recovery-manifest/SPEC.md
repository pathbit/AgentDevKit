---
description: Respaldo privado y manifiesto verificable para la recuperación conservadora.
status: approved
---

# Respaldo y manifiesto de recuperación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Este componente aislado prepara copias del snapshot que proporciona quien llama
y entrega el hash del manifiesto para el [diario](../disk-journal/SPEC.md). La
autorización general del usuario cubre el incremento. No modifica la CLI, el
sync ni proyectos consumidores; no corrige el rollback. El
[PRD](../../product/prd.md), la [experiencia](../../product/ux-ui.md), el
[diseño](../../product/design.md) y el [roadmap](../../product/roadmap.md)
siguen siendo válidos.

## Contrato del incremento original aprobado

El estado de aprobación de arriba se refiere a este contrato y a los criterios
de aceptación originales. La implementación adicional que se describe más
adelante está en revisión.

Quien llama proporciona una carpeta privada, fiable, existente y vacía y una
lista de entradas con ruta relativa, acción (`create`, `update`, `remove`,
`retain`), tipo anterior (`file`, `directory`, `absent`), modo y bytes de cada
archivo.
El componente lo valida todo antes de la primera escritura: rutas portables con
comprobación conservadora de mayúsculas y minúsculas y de los componentes
`.git` y `.agent-tests`, entradas únicas, tipos y acciones coherentes, modos
POSIX, bytes sin `SharedArrayBuffer` y límites de 4.096 entradas, 32 MiB por
archivo, 128 MiB en total y 4 MiB en el manifiesto.
Rechazar un formato o contenido desconocido, sin imprimir nombres ni bytes.
Rechazar también los caracteres y nombres reservados, los espacios o puntos
finales y los componentes largos. La comparación de mayúsculas y de
normalización no sustituye una prueba de alias en cada sistema de archivos y
puede rechazar nombres distintos.
Rechaza los alias Unicode reproducidos para `ß`, sigma y `ſ`, pero no
implementa todo el [case folding de Unicode][case-folding] ni la comparación
nativa de cada volumen. La integración debe rechazar lo que no pueda validar
con seguridad.

Generar copias exclusivas en `blobs/`, con nombres numéricos independientes de
las rutas del proyecto. En POSIX, la carpeta nace con `0700`, sujeto al
`umask`; cada copia nace con un máximo de `0600` y recibe el modo `0600` antes
del `fsync`. El modo original queda en el manifiesto. Sincronizar cada copia,
la carpeta y el manifiesto antes de retornar. El manifiesto canónico UTF-8
contiene las rutas, las acciones, los tipos, los modos, los tamaños, los hashes
SHA-256 y los nombres de las copias. Su hash completo, incluido el salto de
línea final, identifica el contenido que se debe indicar al diario. No
sobrescribir ni eliminar residuos después de un fallo.
Si la sincronización falla después de escribir el manifiesto, este puede
quedar visible e incluso verificable a pesar del error; eso no convierte la
preparación en un éxito ni demuestra durabilidad.

Una verificación aparte recibe el hash esperado y rechaza datos truncados,
alterados o no canónicos, entradas de más, enlaces, permisos amplios o tipos
inesperados. Exige `0700` en `blobs/` y `0600` en los archivos y comprueba el
tamaño y el hash de las copias, sin restaurar archivos.
Cuando Node informa del usuario efectivo, la carpeta y las copias deben
pertenecer a ese usuario. Este componente no registra el propietario original,
el grupo, las ACL, los atributos adicionales, las fechas ni los bits especiales
del proyecto.
El modo proporcionado debe estar entre `0000` y `0777`; si el original tiene
bits especiales, el planificador debe identificarlos y no descartarlos en
silencio.
Los resultados y errores no exponen contenido ni nombres. La lectura puede
actualizar los metadatos de acceso. En Windows, la preparación y la
verificación se rechazan hasta que haya una validación real; los bits POSIX y
`fsync` no demuestran las ACL, un ancestro seguro ni la resistencia a cortes de
energía.

El componente no lee el proyecto ni demuestra que el snapshot esté completo o
actualizado, ni que el planificador haya tratado con seguridad los archivos con
hardlinks, los enlaces simbólicos o los tipos especiales. El manifiesto
registra acciones, pero no contiene el contenido ni el hash planificado para
después de la operación. No ofrece autenticación, restauración, retención ni
borrado de datos. La verificación no puede detectar que quien controla el
manifiesto y el hash los sustituya a la vez. Las recomprobaciones detectan
algunos cambios durante la lectura, pero no convierten el respaldo en una vista
atómica de un directorio sujeto a escritores concurrentes. Antes de la
integración hay que resolver esos límites, la identificación del proyecto, la
captura completa y la coordinación con procesos antiguos.
El formato actual rechaza un archivo anterior con descendientes, incluido un
cambio planificado de archivo a directorio. Un `umask` que quite el acceso al
dueño puede impedir la escritura y dejar un residuo privado, que no se elimina.

## Implementación en revisión

En macOS, la preparación exige que no haya entradas de ACL en la raíz, en
`blobs/` ni en los archivos privados antes de escribir sus bytes. La
verificación repite la inspección en el manifiesto y en las copias. Una fixture
`0700` con una concesión heredada fue rechazada antes de recibir datos. Una
segunda fixture confirmó el rechazo de un blob al que se le añadió una ACL.

En Windows, quien llama proporciona una carpeta privada vacía. Puede crearla
con `createPrivateRecoveryDirectory`, que asigna una DACL protegida en la
creación exclusiva. La preparación comprueba la DACL de la raíz y de la carpeta
`blobs/` antes de escribir los datos del snapshot. La verificación comprueba
también la DACL del manifiesto y de cada blob. Ambas aplican la política de
propietario, concesiones y herencia descrita en el diario. Unos permisos más
amplios o un fallo al consultar la DACL impiden usar el respaldo. El modo
original proporcionado sigue siendo un metadato del manifiesto. Los permisos
verificados describen el almacenamiento del respaldo. La captura de las ACL
originales del proyecto sigue fuera de este formato.
[Política del diario](../disk-journal/SPEC.md#implementación-en-revisión) ·
[Implementación del respaldo](../../../../.pbai4devs/scripts/lib/recovery-backup.mjs)

En Windows, el componente sincroniza los bytes de los blobs y del manifiesto
mediante descriptores. La vía POSIX también ejecuta `fsync` de los directorios.
La persistencia de los nombres en Windows tras un corte de energía sigue sin
garantía. La verificación local en macOS cubrió la creación exclusiva y la
comprobación de los hashes. Falta ejecutar en Windows la prueba que concede
lectura a Todos (`Everyone`) y exige que se rechace el respaldo antes de
escribir, además del ciclo de preparación y verificación en una carpeta
privada.
[Pruebas del respaldo](https://github.com/pathbit/AgentDevKit/blob/main/tests/recovery-backup.test.mjs)

Quien llama puede verificar el respaldo y proporcionar el hash del manifiesto a
`begin`. La resolución manual exige la generación y el ID de la operación
pendiente y conserva el manifiesto, los blobs y los archivos públicos. La
integración de esas operaciones en la CLI y en el sync y la decisión sobre el
rollback pertenecen al alcance de la recuperación conservadora.
[Resolución en el diario][resolucao] ·
[Spec de integración](../conservative-recovery/SPEC.md)

[resolucao]: ../disk-journal/SPEC.md#implementación-en-revisión

## Criterios de aceptación

- **AC-001:** Preparar y verificar un snapshot sintético con archivos vacíos y
  binarios, directorios y ausencias preserva los bytes y modos en el
  manifiesto, sin modificar los archivos públicos de la fixture.
- **AC-002:** Las entradas no válidas, las colisiones, las rutas peligrosas,
  los formatos no admitidos y los límites se rechazan antes de escribir. Los
  fallos posteriores conservan los residuos, no sobrescriben otros archivos y
  no producen un éxito.
- **AC-003:** Se detectan la modificación, el truncamiento, la eliminación, un
  enlace o un archivo de más en el respaldo y un manifiesto incorrecto, sin
  divulgar contenido.
- **AC-004:** Una prueba asocia el hash verificado al `begin` del diario; no
  afirma que la CLI use ese mecanismo ni que el snapshot esté completo.
- **AC-005:** Las pruebas pasan en macOS y Linux; Windows real queda sin
  verificar. El código de prueba se versiona y las evidencias quedan en
  `.agent-tests/recovery-manifest/`.

[case-folding]: https://www.unicode.org/faq/casemap_charprop.html

[reading-en]: ../../../specs/recovery-manifest/SPEC.md
[reading-pt]: ../../../pt-BR/specs/recovery-manifest/SPEC.md
[reading-es]: SPEC.md
