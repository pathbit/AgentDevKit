---
description: Publicación exclusiva de registros de recuperación en un directorio privado ya preparado.
status: approved
---

# Diario de recuperación en disco

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Este incremento implementa un componente aislado para publicar e inspeccionar
los [registros de recuperación](../recovery-records/SPEC.md). No lo conecta a
la CLI, al sync ni al proyecto consumidor y no corrige el rollback. La
autorización general del usuario cubre el incremento.
El [producto](../../product/prd.md), la
[experiencia](../../product/ux-ui.md), el [diseño](../../product/design.md) y
el [roadmap](../../product/roadmap.md) siguen siendo válidos.

## Contrato

El estado de aprobación de arriba se refiere a este contrato y a los criterios
de aceptación originales. La implementación adicional que se describe más
adelante está en revisión.

Quien llama proporciona un directorio de almacenamiento ya preparado, privado y
fiable, que contiene exclusivamente las carpetas `records` y `staging`. El
módulo no crea esas carpetas, no elimina contenido ni interpreta los
directorios ausentes como un diario vacío. Las entradas inesperadas en
`records`, los enlaces, los archivos especiales, los registros incompletos, los
estados pendientes y los fallos de lectura impiden una nueva reserva. La
inspección devuelve estados distintos y no modifica archivos.
En POSIX, los directorios deben pertenecer al UID efectivo, sin permisos para
el grupo u otros ni bits especiales. Los registros también deben pertenecer a
ese UID y tener el modo `0400`; sus propiedades observables se comparan durante
la lectura. Estas verificaciones no demuestran que no haya ACL ni impiden un
intercambio después de la última consulta.

Para reservar una generación, inspeccionar los registros y publicar `claim` con
el nombre canónico de la generación siguiente mediante un hardlink exclusivo.
Generar los bytes en un archivo exclusivo en `staging`, creado con el modo
`0600` sujeto al `umask`, dejarlo de solo lectura y sincronizarlo antes de la
publicación. Antes de encadenar otro registro, sincronizar el registro anterior
observado y su directorio. Inmediatamente después de publicar, sincronizar el
directorio de registros;
cualquier fallo se informa. La carpeta `staging` conserva los archivos de
origen, incluidos los residuos de errores; ninguno se borra automáticamente y
su tamaño todavía no está limitado. `begin` y `done`
siguen el mismo procedimiento y exigen el ID de la operación y la fase
anterior. Quien llama proporciona el hash del manifiesto: el módulo no verifica
el manifiesto ni el respaldo. No implementar la resolución ni la compactación
en este incremento.

Un `claim` o un `begin` sin terminal mantiene la operación pendiente. La
publicación exclusiva decide la disputa entre procesos cooperativos; un estado
`ready` leído antes de la disputa no autoriza, por sí solo, un cambio. El
límite de registros y bytes debe reservar espacio para los tres registros antes
de aceptar un claim.
`E_RECOVERY_BUSY` registra un `EEXIST` al publicar; no demuestra quién creó el
nombre. `E_RECOVERY_UNCERTAIN` informa de la generación, el ID y el tipo cuando
la publicación puede haber ocurrido, sin afirmar que ocurrió; los fallos
anteriores devuelven un error de E/S. Un fallo de lectura, un registro no
válido y una fase incorrecta son casos distintos.
Los errores no deben divulgar el contenido de los registros ni de los archivos
del usuario.
La lectura puede actualizar los metadatos de acceso del sistema de archivos.
Los cambios concurrentes en el inode o un listado incompleto pueden producir
temporalmente un resultado no válido. Las excepciones inesperadas durante la
lectura también se clasifican como diario no válido; el resultado no identifica
su causa.
El ID es visible en la inspección: no es un secreto ni demuestra que quien
llama a `begin` o `done` sea el proceso que reservó la operación.

El módulo presupone que ningún escritor externo modifica u oculta los registros
y que el directorio proporcionado es el correcto y sigue siendo seguro. Este
incremento no garantiza nada sobre enlaces en los ancestros, intercambios
concurrentes de directorios, ACL ni la integridad física del listado. La
ausencia de una cola entera, escrita por versiones antiguas o eliminada desde
fuera, no se detecta por hash. Un fallo de sincronización después de publicar
puede dejar visible el registro a pesar del error; hay que inspeccionar el
resultado. `fsync` no demuestra resistencia a un corte de energía, y los
hardlinks exclusivos pueden ser incompatibles con algunos sistemas de archivos
o de red. En Windows, las operaciones mutables devuelven
`E_RECOVERY_UNSUPPORTED` antes de acceder al diario; las ACL y la
compatibilidad futura exigen una prueba específica. En el prototipo, un fallo
de `fsync` después de publicar `done` puede devolver `E_RECOVERY_UNCERTAIN`
mientras la consulta devuelve `ready`. Ese estado no autoriza a integrar el
diario en el producto: repetir el `fsync` del recibo o verificar solo el
respaldo no demuestra que los cambios hayan terminado.
El archivo de preparación y el registro publicado son dos nombres del mismo
inode; dejarlo de solo lectura reduce los cambios accidentales, pero no impide
que el dueño lo edite.

Antes de la integración faltan todavía la ubicación y el vínculo con el
proyecto, la creación segura, los respaldos y el manifiesto completos, la
retención, la resolución explícita, el diagnóstico, la clasificación de
comandos y la conciliación del contrato histórico.
La resolución deberá disputar un terminal mutuamente exclusivo con `done` y
tener en cuenta los procesos de escritura suspendidos: insertar solo un
registro de resolución no impide que un proceso antiguo vuelva a modificar
archivos. Este componente no tiene ese bloqueo ni un procedimiento de
recuperación.

## Implementación en revisión

Después de detener a los procesos que escriben y revisar el estado del
proyecto, el operador puede registrar la resolución de la operación pendiente.
`resolveRecovery(raíz, generación, id)`
consulta la generación actual y exige que los dos identificadores coincidan
exactamente. Acepta las fases `claim` y `begin` y publica un recibo `resolved`
con el formato existente, con el hash del `claim` y el hash del `begin` cuando
lo hay. La inspección de la cadena reconoce la resolución y permite la
siguiente reserva. Los archivos públicos, el respaldo y los registros
anteriores siguen disponibles para revisión.
[Implementación del diario](../../../../.pbai4devs/scripts/lib/recovery-store.mjs)

Un ID o una generación que no coinciden y un diario no válido bloquean la
resolución. Un error que deje incierta la publicación del recibo exige una
nueva inspección. La exclusividad del nombre `resolved` impide sobrescribir
otro recibo de ese tipo. Como `done` tiene un nombre distinto, también hay que
terminar los procesos que escriben para impedir que continúe una operación
antigua. La presencia de los dos terminales invalida la cadena y bloquea nuevas
reservas.

En macOS, además del modo y del propietario, el componente exige una consulta
de ACL correcta y sin entradas en los directorios privados, en los registros y
en el archivo de preparación antes de escribir sus bytes. Una ACL heredada,
incluso en una carpeta `0700`, bloquea la operación. La prueba local confirmó
el rechazo antes de publicar un `claim` y después de añadir una ACL a un
registro.
[Pruebas de privacidad](https://github.com/pathbit/AgentDevKit/blob/main/tests/recovery-backup.test.mjs)

En Windows, `createPrivateRecoveryDirectory` usa el Windows PowerShell del
sistema y `CreateDirectoryW` para crear de forma exclusiva una carpeta con una
DACL protegida. La creación informa de `EEXIST` cuando el nombre ya está
ocupado. El diario verifica la raíz, `staging`, `records` y los archivos de
registro. La política acepta como propietario al usuario actual, a SYSTEM o al
grupo local Administradores. Solo acepta concesiones simples a esas identidades
y exige control total del usuario actual, heredable por archivos y subcarpetas
en el caso de los directorios. Los puntos de reanálisis (`reparse points`), las
concesiones más amplias y los fallos en la consulta impiden el uso.
[Implementación de la política de privacidad](../../../../.pbai4devs/scripts/lib/recovery-privacy.mjs)

Windows sincroniza los bytes del archivo mediante un descriptor con permiso de
escritura y publica el registro con un hardlink exclusivo. La entrada de
directorio queda fuera de ese `fsync`, por lo que la visibilidad después de
terminar el proceso no demuestra que el nombre persista tras un corte de
energía. La verificación en macOS cubrió la resolución en las dos fases, un
recibo no válido y la repetición después de un fallo de escritura. Falta
ejecutar las pruebas en un Windows real para verificar las DACL, la creación
exclusiva y las transiciones del diario en esa plataforma. La integración con
los comandos del producto y el contrato de rollback son trabajos aparte.
[Pruebas del diario][testes-diario] ·
[Recuperación conservadora](../conservative-recovery/SPEC.md)

## Criterios de aceptación

- **AC-001:** La inspección distingue entre vacío, pendiente, concluido y datos
  no válidos, sin seguir enlaces en los registros ni superar los límites del
  validador puro.
- **AC-002:** Claim, begin y done forman una secuencia encadenada; la fase, el
  ID, los límites y las colisiones no válidos se rechazan sin modificar los
  registros existentes.
- **AC-003:** Procesos reales disputan el mismo claim: solo uno gana. Terminar
  después del claim deja una operación pendiente reconocible en una nueva
  ejecución.
- **AC-004:** Los fallos inyectados antes y después del hardlink conservan los
  registros y los residuos para su inspección y no modifican archivos públicos
  de la fixture.
- **AC-005:** Las pruebas pasan en macOS y Linux; Windows se registra como no
  verificado hasta que haya una prueba real. Resultados en
  `.agent-tests/disk-journal/`.

Las pruebas no aprueban la integración, la recuperación de proyectos reales ni
una release.

[testes-diario]: https://github.com/pathbit/AgentDevKit/blob/main/tests/recovery-store.test.mjs

[reading-en]: ../../../specs/disk-journal/SPEC.md
[reading-pt]: ../../../pt-BR/specs/disk-journal/SPEC.md
[reading-es]: SPEC.md
