---
description: Recuperación conservadora tras un fallo de instalación y sincronización.
status: draft
---

# Recuperación conservadora tras un fallo

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Eliminar la pérdida reproducida durante el rollback del instalador y del
sincronizador, preservar las rutas que puedan haber modificado personas y
ofrecer información para la recuperación manual. Esta garantía propuesta cubre
la recuperación tras un fallo; no elimina la ventana de edición concurrente
durante la aplicación normal. La implementación está en verificación y la
aceptación sigue pendiente.

## Requisitos funcionales

- Tras un fallo en una operación mutable, la recuperación automática no
  elimina, renombra, restaura, escribe ni cambia el modo de las rutas públicas
  que puedan haberse creado, sustituido o eliminado, incluidos el estado, la
  migración, los directorios y los resultados inciertos. El proyecto puede
  quedar parcial.
- Antes de la primera mutación de rutas públicas, preparar un respaldo
  recuperable y un manifiesto de todos los elementos preexistentes afectados,
  incluidos los eliminables y el estado; registrar las acciones planificadas,
  las ausencias y los modos disponibles. Un fallo en la preparación impide la
  mutación pública. Conservar los respaldos y la jerarquía en caso de fallo.
- Registrar el inicio antes de la mutación y la finalización solo después de
  todas las etapas. Una operación pendiente, un registro no válido o un
  resultado desconocido bloquean `init`, `update`, `lang`, los cambios de
  `agents` y los `sync` mutables, incluido el sincronizador directo. Las
  consultas y el diagnóstico seguro siguen accesibles con un estado parcial o
  no válido. Si no es posible simular un plan fiable, informar de la limitación
  sin inventar un resultado. La resolución exige revisión y una acción
  explícita del operador, sin sustituir automáticamente el contenido actual.
- Los errores humanos, el JSON y el sync directo informan del fallo original,
  la parcialidad, las rutas afectadas o inciertas, el respaldo y los siguientes
  pasos, con indicación de truncamiento y salida de fallo, sin imprimir
  contenido de archivos ni secretos.
- Indicar al operador que detenga los procesos que escriben, cree una copia o
  un checkpoint, compare el respaldo con el contenido actual, revise las
  creaciones, las eliminaciones, el estado y la migración, y ejecute el
  diagnóstico y un nuevo plan. No recomendar copiar el respaldo a ciegas ni
  hacer un reset del índice Git.

## Requisitos no funcionales

- Preservar los bytes y registrar en el respaldo los modos disponibles, sin
  modificar el índice, la configuración de Git ni los ignores existentes. Los
  respaldos y manifiestos pueden contener datos sensibles; documentar su
  ubicación, visibilidad y ciclo de vida.
- En POSIX, crear los directorios privados con `0700` y los archivos privados
  con `0600`; guardar los modos originales como metadatos. En cada plataforma,
  verificar las ACL efectivas o declarar la limitación: los bits POSIX no
  demuestran confidencialidad.
- Proteger el área de preparación y los temporales, y tratar los fallos de
  limpieza y los residuos sin borrar a ciegas rutas públicas. El área de
  preparación privada usada en la planificación no debe crear una operación
  pendiente que se confunda con la del proyecto consumidor.
- La actualización de un archivo existente debe preservar los metadatos y
  respetar sus protecciones, incluidas una ACL que deniega la escritura y el
  flag de inmutable cuando estén disponibles. Una ACL benigna debe seguir
  admitida y preservada; si la operación protegida no se puede hacer con
  seguridad, rechazarla antes de las mutaciones públicas.
  La causa principal estructurada de ese rechazo, incluso cuando está
  encapsulada, debe identificar el destino en `path` y la protección mediante
  `EACCES`, `EPERM`, `E_PROTECTED_METADATA` o `E_METADATA_UNSUPPORTED`. Un
  error en otra ruta, que solo tenga el destino de un rename u ocurrido
  únicamente en la limpieza, no demuestra ese rechazo antes de la mutación.

## Alcance y fuera del alcance

Incluye el instalador, el sincronizador directo, los respaldos, las operaciones
pendientes, la migración del estado, el diagnóstico y la recuperación guiada.
No garantiza la preservación frente a ediciones concurrentes durante la
aplicación normal, la atomicidad entre archivos ni la recuperación automática
tras una interrupción; no modifica el índice ni ofrece `undo`. Un respaldo
capturado durante una edición puede no ser coherente. Las carreras de
publicación, eliminación, directorios, alias y enlaces durante la aplicación
exigen un trabajo aparte. Las versiones antiguas del kit pueden no respetar los
nuevos registros o bloqueos y no deben presentarse como protegidas por este
cambio.
Las rutas públicas abarcan los archivos, los directorios y el estado del
proyecto que personas u otras herramientas puedan modificar. Los respaldos y
registros privados deben tener ubicación y propietario verificados; su limpieza
no autoriza a borrar rutas sustituidas o de identidad incierta.

## Restricciones técnicas y decisiones pendientes

### Metadatos por plataforma

La orquestación sigue en Node. Antes de modificar un archivo existente, el
instalador y el sync necesitan una forma comprobada de inspeccionar y preservar
sus protecciones y los metadatos pertinentes, también en el respaldo. La
verificación debe distinguir entre éxito comprobado, función no disponible y
error; un resultado desconocido no autoriza a afirmar que no hay metadatos. El
mismo contrato debe cubrir las eliminaciones y los archivos de estado. La
estrategia y la distribución de cualquier componente nativo aún no se han
decidido.

Si hace falta un componente compilado, la distribución debe seguir funcionando
con un único paquete npm ejecutable vía `npx`, sin compilador ni `postinstall`
en el proyecto consumidor. El sync directo también debe poder usarlo después de
la instalación, fuera de la caché temporal de `npx`. Validar origen,
integridad, SO, arquitectura y capacidad de ejecución; la ausencia o el fallo
no confirman la preservación. La elección entre un ejecutable y
[Node-API](https://nodejs.org/api/n-api.html), los destinos admitidos y el
montaje del mismo artefacto para los dos registries siguen en evaluación. El
paquete acepta Node 18 para el bootstrap; la CLI preparada exige Node 24 o
superior.

En macOS, [`fcopyfile`](https://developer.apple.com/library/archive/documentation/System/Conceptual/ManPages_iPhoneOS/man3/copyfile.3.html)
ofrece opciones para las ACL y los atributos extendidos; copiar metadatos no
demuestra que esté permitido modificar el original. En Linux,
[`listxattr`](https://man7.org/linux/man-pages/man2/listxattr.2.html) y las API
relacionadas deben evaluarse por sistema de archivos y namespace; no se puede
dar por supuesto que existan utilidades externas. En Windows, la evaluación
debe incluir los
[descriptores de seguridad](https://learn.microsoft.com/en-us/windows/win32/fileio/file-security-and-access-rights)
y los demás datos que admita el sistema de archivos. La documentación de
[`fs.copyFile`](https://nodejs.org/api/fs.html#fscopyfilesrc-dest-mode-callback)
no establece el contrato completo que se exige aquí. Ninguna de estas
referencias, por sí sola, demuestra autorización, preservación íntegra ni
seguridad ante cambios concurrentes.
Según el
[manual GNU](https://www.gnu.org/software/coreutils/manual/coreutils.html),
`cp -a` y `--preserve=all` pueden no señalar un fallo al preservar xattrs. Que
estos comandos terminen con éxito no demuestra que se copiaran los metadatos.

Una prueba aislada en macOS ARM64 copió metadatos entre dos archivos
sintéticos mediante descriptores: una ACL benigna y un atributo extendido
observado coincidieron, sin cambios en los bytes. El helper se compiló solo en
la carpeta temporal de la prueba y no forma parte del paquete. Ese resultado no
demuestra los permisos efectivos, todos los metadatos, otros sistemas de
archivos ni otras plataformas.
Un segundo prototipo Node-API se cargó con Node 24 y 26 en el mismo macOS y
copió los mismos tipos de metadatos benignos entre archivos sintéticos. También
sigue siendo temporal y no demuestra distribución, autorización ni seguridad
bajo concurrencia.
En otro ensayo en APFS, la copia de la ACL benigna y del xattr precedió a la
sustitución de un archivo sintético por bytes nuevos; ambos permanecieron en el
resultado observado. El modo, el UID y el GID simplemente coincidían en la
fixture. Esa prueba no establece autorización, durabilidad ni preservación de
todos los metadatos.
En Linux ARM64, otro prototipo Node-API copió un atributo `user` sintético en
tmpfs con Node 24. Ese ensayo no cubre ACL, otros namespaces, sistemas de
archivos, arquitecturas ni la integración.
En `overlayfs` de Linux ARM64, una prueba copió una ACL benigna y un xattr
sintético entre archivos, con una comparación independiente durante la copia.
En tmpfs, la ACL devolvió `ENOTSUP`; en musl, la biblioteca o sus símbolos no
estaban disponibles. El respaldo demostrativo no probó la restauración ni
demuestra autorización o confidencialidad.
En otro ensayo aislado en `overlayfs` ARM64, un addon temporal copió una ACL
benigna y tres atributos sintéticos a un respaldo y a un archivo actualizado en
entornos glibc y musl. Un lector en C independiente comprobó los valores y la
ACL; el propio addon comprobó los nombres. La fixture en tmpfs no pudo crear la
ACL, así que no probó el fallback. El addon ignora otros namespaces y la
comprobación para rechazarlos solo se hizo en el ensayo; no está integrado en
el kit. Esto no demuestra autorización, recuperación real ni preservación
íntegra.
Una segunda versión rechazó antes de copiar una lista sintética con un nombre
no admitido. La comprobación de los valores siguió siendo externa y el destino
era nuevo; no se probaron otros namespaces reales ni atributos preexistentes en
el destino.
Otro prototipo consultó solo el tamaño de la lista de atributos accesibles en
48 escenarios de un paquete experimental: 12 modificaciones y 36 rechazos
esperados. Las pruebas usaron ARM64 y x64, este último con traducción, en
imágenes glibc y musl; no demuestran x64 nativo, compatibilidad con ACL
benignas, atributos ocultos ni distribución.
En otra prueba aislada en macOS ARM64, `fcopyfile` con `COPYFILE_CHECK` y
metadatos devolvió cero y modificó el destino sintético: copió la ACL o el
xattr en los casos correspondientes y cambió la fecha en el caso simple. La
variante `copyfile` por rutas indicó los metadatos en esos ejemplos sin que se
observara ese mismo cambio. No usar la variante por descriptores como consulta
de solo lectura basándose en ese flag; confirmar el comportamiento por sistema
operativo y sistema de archivos antes de elegir una API.

`stat`, hash o identidad seguidos de `rm` o `rename` no constituyen una
sustitución o eliminación condicional atómica de un nombre; los hardlinks y los
descriptores no cierran esa ventana. El proyecto debe registrar el inicio y el
recibo de finalización en nombres exclusivos y distintos, sin sobrescribir ni
borrar por nombre después de comprobar, y tratar la publicación ambigua y los
recibos incompletos como operación pendiente.

Antes de implementar, revisar y decidir el protocolo de coordinación
cooperativa, la detección y resolución de un lock abandonado, la publicación y
validación de los registros y la resolución explícita. La coordinación no
bloquea a los editores. Definir la ubicación privada, el comportamiento para
una raíz de proyecto aún inexistente y el área de preparación en el mismo
sistema de archivos, incluidos `EXDEV` y las limitaciones de Windows. No
presuponer que verificar y después eliminar un lock por su nombre sea seguro.

Clasificar por sus efectos todos los comandos y entradas directas, incluido
`tools`, que reenvía argumentos a otro proceso. Una operación pendiente debe
impedir las mutaciones que abarca el protocolo; las consultas seguras deben
funcionar incluso con un estado parcial. Definir cómo tratar `dry-run` cuando
no sea posible construir un plan fiable y cómo impedir que un comando nuevo
eluda la clasificación.
El módulo aislado `recovery-effects.mjs` clasifica las opciones de la CLI como
consulta, planificación, mutación, opaco o no admitido; `tools` es siempre
opaco. No consulta el diario ni bloquea acciones. Antes de integrarlo, falta
asegurar que la clasificación corresponda a las opciones ejecutadas, cubrir el
sync directo y definir el tratamiento de las consultas con estado parcial. Una
clasificación de planificación no demuestra que no haya efectos en archivos
temporales.
Probar la interrupción del proceso por separado del corte de energía y no
atribuir durabilidad a una plataforma solo porque Node tenga `fsync`.

Examinar el modo en el instante en que se crean los temporales: en la
implementación anterior del sync, la escritura ocurría antes de `chmod` y una
máscara permisiva podía exponer temporalmente el contenido. Revisar también los
mensajes que propagan `error.message` para impedir que aparezca contenido
sensible en los diagnósticos.
Comprobar ambas cosas con fixtures sintéticas; el análisis estático, por sí
solo, no demuestra la exposición en todas las máquinas.
Una fixture con `umask 000` observó el modo `666` en la implementación anterior
para un destino `600` en macOS y Linux; no hay prueba de acceso a datos reales.
La corrección y la prueba de `tests/sync-temporary-privacy.test.mjs` tratan ese
caso para archivos existentes en POSIX; la creación de archivos nuevos, Windows
y las ACL exigen su propio análisis. Esto no completa el requisito más amplio
de AC-007.

No seguir enlaces simbólicos hacia fuera del destino. Definir cómo representar
en el respaldo los enlaces, los hardlinks, los tipos especiales y los ancestros
inseguros; rechazar antes de la mutación, con un diagnóstico, lo que no se
pueda tratar con seguridad. Un intercambio concurrente durante la captura queda
fuera de la garantía.

Una investigación en `tests/recovery-plan-coverage.test.mjs` comparó un
candidato de captura con las llamadas de Node observadas en fixtures de init,
migración y eliminación de obsoletos. `plan.changes` por sí solo no cubre los
directorios; el candidato es una aproximación de prueba, no una implementación
de producción. Una raíz ausente y el plan completo previo a la escritura del
sync directo aún necesitan solución.
Las pruebas cubren solo el camino de éxito, los clientes Claude y Codex y las
llamadas síncronas instrumentadas en macOS y Linux. No verifican acciones y
tipos contra cada entrada, llamadas internas del sistema ni subprocesos. Las
llamadas que crean la propia raíz se identifican, pero quedan fuera del
candidato: su estado anterior debe representarse por separado.
El instalador deriva antes de aplicar las rutas candidatas a la poda y usa esas
cadenas en la ejecución, verificando cada directorio cuando llega a él. Esa
lista es condicional y no captura el estado anterior, las creaciones, la
migración, los temporales ni los demás efectos; no autoriza eliminaciones ni
constituye un respaldo.
Compara los candidatos antes de las escrituras, antes de la poda y antes de las
raíces retiradas. Esas verificaciones no hacen inmutable el plan entero ni
eliminan los cambios entre la verificación y la operación; un fallo tardío
sigue usando el rollback existente. Los planes normales usan arrays; los planes
externos aceptan arrays o Set para las raíces retiradas. Otros iterables se
rechazan antes del respaldo porque podrían no permitir comparaciones repetidas.
El sync comparte una secuencia interna de acciones lógicas entre la
verificación de rutas y la ejecución. Cada escritura contiene una cadena léxica
de padres candidatos, que se vuelve a consultar en el momento de la creación;
no captura el estado ni la identidad de los directorios. Los temporales, los
respaldos y los efectos del rollback quedan fuera de esa secuencia, que no es
un plan completo de recuperación.
Una inspección interna en modo de consulta presenta esa secuencia sin contenido
de archivos. Unas fixtures con callbacks inertes compararon las acciones de
creación, actualización y eliminación con las llamadas observadas; los
callbacks, subprocesos, temporales y fallos quedan fuera de esa cobertura. La
inspección incluye las rutas y los hashes de los archivos observados, o `null`
para las ausencias. Esos valores sirven para el diagnóstico y pueden quedar
desactualizados; los demás tipos se señalan como no admitidos. La inspección no
autoriza la operación ni sustituye un respaldo.
El prototipo `tests/fixtures/recovery-capture.mjs` captura las rutas y sus
ancestros en una raíz real existente, compara los hashes esperados y rechaza
enlaces, hardlinks compartidos y archivos modificados durante la lectura. Las
pruebas lo comparan con el candidato de init, migración y eliminación y con el
plan lógico del sync.
Las pruebas de captura de instalación pasaron en macOS y en un contenedor Linux
ARM64; Windows aún no se ha verificado. No determina los efectos completos, no
captura ACL ni atributos extendidos y no vuelve atómica la consulta; no se
distribuye y ni la instalación ni el sync lo usan.
Ante la sustitución de un directorio por un enlace antes de la apertura, la
fixture rechazó la identidad distinta antes de leer los bytes. La apertura por
ruta todavía puede alcanzar el destino externo. Una sustitución anterior al
`lstat` del archivo también puede permitir una lectura externa antes de la
detección; la prueba estricta cubre esa laguna.
Estos resultados no autorizan a integrar el componente.
Una inspección experimental aparte describe la raíz ausente, los componentes
que faltan y la identidad del ancestro existente, sin crear directorios. Unas
fixtures en macOS y Linux detectaron una creación concurrente observada; la
inspección no reserva nombres, no es atómica y aún no está vinculada al
manifiesto del respaldo.
Otra prueba aislada usó `openat` por descriptor en macOS y en Linux ARM64:
rechazó enlaces estáticos y en el archivo final y leyó el directorio abierto
originalmente después de sustituir el ancestro. La prueba no demuestra
contención tras renombrados, protección de metadatos, distribución ni
compatibilidad con Windows; ningún binario experimental forma parte del
paquete.

Una variante aislada interrumpe la restauración después de publicar y superó
diez escenarios de preservación en macOS. La suite estricta completa todavía
tuvo tres fallos: dos en la limpieza de temporales y una fixture que exigía
restauración.
Sin diario, una segunda instalación continuó sobre el proyecto parcial. Con un
diario experimental y un manifiesto sintético, la segunda instalación quedó
bloqueada, pero el sync directo aún se ejecutó. La variante no prepara un
respaldo verificado, no integra las dos entradas y no autoriza una release.
Una segunda prueba aislada vinculó un respaldo real de 781 entradas al inicio
del diario y verificó los bytes anteriores de `AGENTS.md`; el intento siguiente
quedó bloqueado. Reservar después del respaldo antiguo había creado un respaldo
extra en el intento bloqueado; al adelantar la reserva, eso no ocurrió en la
fixture.
La prueba cubre un init en macOS y no demuestra la captura completa, los
directorios seguros, el sync, las interrupciones ni Windows. La variante sigue
fuera del producto.
En la misma fixture, dos actualizaciones sin acciones produjeron inicialmente
registros nuevos; una selección experimental dejó intacta la generación y
siguió rechazando una actualización sin acciones cuando ya había una operación
pendiente. La selección no cubre todos los efectos posibles y exige revisión
antes de integrarse.

Especificar el orden y la persistencia del respaldo y el manifiesto, el inicio,
las mutaciones y el recibo, usando `fsync` cuando esté disponible y registrando
la compatibilidad y los fallos de archivos y directorios. Diferenciar entre la
interrupción del proceso y el corte de energía; no prometer una durabilidad no
comprobada. Estos detalles, así como la forma de resolución y la conciliación
del contrato histórico, todavía deben definirse y verificarse.

## Criterios de aceptación

- **AC-001:** Tras un fallo en create, update o remove, incluida una
  publicación ambigua, ni el instalador ni el sync hacen mutaciones automáticas
  de las rutas públicas.
- **AC-002:** Los sustitutos humanos de bytes iguales o distintos sobreviven en
  los límites de la recuperación antigua; los bytes, el modo y la identidad se
  preservan cuando son verificables, y se informa de las rutas afectadas o
  inciertas.
- **AC-003:** El respaldo y el manifiesto abarcan los elementos preexistentes,
  los eliminables, el estado, los modos y las ausencias antes de la primera
  mutación pública; un fallo de preparación la impide.
- **AC-004:** Una vez registrado el inicio, un fallo, una interrupción o un
  recibo no válido dejan una operación pendiente detectable que bloquea las
  mutaciones en las dos entradas hasta una resolución explícita; las consultas
  y el diagnóstico siguen disponibles.
- **AC-005:** La salida humana, el JSON y el sync directo informan de la causa,
  la parcialidad, las rutas, el respaldo y la recuperación, sin contenido ni
  secretos, con truncamiento y salida de fallo.
- **AC-006:** La recuperación no modifica un estado o una migración parciales,
  los directorios, el índice ni la configuración de Git, ni usa el estado
  parcial como prueba de finalización.
- **AC-007:** Los respaldos y temporales cumplen la privacidad verificable de
  la plataforma; se informa de los fallos de limpieza sin destruir sustitutos
  públicos.
- **AC-008:** La documentación describe la revisión manual, el proyecto
  parcial, la privacidad y los límites reales de concurrencia y durabilidad.
- **AC-009:** Pasan las regresiones relevantes y las pruebas en las plataformas
  admitidas; las pruebas históricas se adaptan sin quitar protección al
  contenido humano.

## Plan de verificación

Los métodos adicionales siguientes son propuestas que hay que confirmar antes
de la aprobación. Usar fixtures sintéticas y código de prueba versionado;
guardar logs sin secretos en
`.agent-tests/conservative-recovery/<ejecución>/`, sin versionarlos. Cada
criterio de aceptación exige una prueba aprobada; todos están pendientes.

- **AC-001 — pending:** Las pruebas rastrean las llamadas mutadoras tras un
  fallo al actualizar en el instalador y en el sync. En macOS y Linux, el caso
  del sync registró llamadas de eliminación, escritura y cambio de modo de la
  referencia; falla con el código actual.
  Ampliar a create, remove y publicación ambigua en las dos entradas; el
  rastreo cubre solo las API instrumentadas y no demuestra que no haya otras
  mutaciones. Evidencia propuesta: `operacoes.log`.
- **AC-002 — pending:** Con Node 24+, ejecutar el comando siguiente. Seis casos
  adicionales cambian contenido después de publicar y antes de recuperar, sin
  depender de una eliminación, y comprueban bytes, modo e identidad. Ampliar la
  prueba a otros tipos de cambio y puntos de fallo. Evidencia propuesta:
  `concorrencia.log`.

  ```sh
  ADK_STRICT_RECOVERY_TEST=1 node --test tests/concurrent-recovery.test.mjs
  ```

- **AC-003 — pending:** Pruebas propuestas de respaldo y manifiesto, con fallos
  en cada etapa. Usar fixtures con archivos, directorios, estado, ausencias,
  enlaces y tipos especiales; exigir un respaldo seguro o un rechazo antes de
  una escritura pública.
  Evidencia: `backup.log`.
- **AC-004 — pending:** Pruebas propuestas de un subproceso interrumpido y dos
  procesos cooperativos, usando la CLI y el sync directo. El inicio, la
  migración, un recibo parcial o ambiguo y un lock abandonado mantienen el
  bloqueo; la consulta y la resolución explícita funcionan. Incluir los
  comandos reenviados a subprocesos y garantizar que los comandos nuevos no
  escapen a la clasificación. Evidencia: `pendencia.log`.
- **AC-005 — pending:** Pruebas propuestas de la CLI en PT/EN/ES, con salida
  humana y `--json`, y del sync directo. Verificar el error original y la
  orientación, sin bytes ni secretos sintéticos, y los límites y códigos
  correctos. Evidencia: `diagnostico.log`.
  Un incremento local informa como inciertas las rutas de respaldo conocidas e
  indica revisar las copias posiblemente incompletas. Las fixtures ejercitan un
  error inmutable, una causa agrupada, la salida JSON y el sync directo,
  incluido un fallo en el área de preparación privada. Esto no demuestra todos
  los idiomas, salidas y fallos ni la ausencia general de contenido sensible;
  el criterio sigue pendiente.
- **AC-006 — pending:** Pruebas de migración y de fallo con un repositorio Git
  e índice staged. Comparar los bytes, modos, directorios, índice y
  configuración observados tras el fallo; ninguna restauración automática.
  Evidencia: `estado-git.log`.
- **AC-007 — pending:** Pruebas de modo, ACL o limitación declarada en cada
  plataforma, con fallos de limpieza. Verificar los permisos desde la creación,
  incluso con un `umask` permisivo, los residuos informados, los datos y
  sustitutos preservados y los límites de ACL y durabilidad registrados.
  Evidencia: `privacidade.log`.
- **AC-008 — pending:** Revisión de las guías y los mensajes en PT/EN/ES frente
  a los escenarios ejecutados. La recuperación manual y los límites
  corresponden al comportamiento comprobado. Evidencia: `documentacao.log`.
- **AC-009 — pending:** Pruebas relevantes, suite del proyecto y CI en Linux,
  macOS y Windows, con revisión independiente. Las regresiones y los casos de
  plataforma pasan, sin ocultar fallos ni eliminar la protección humana.
  Evidencia: `regressoes.log`.

### Reproducción antes de la integración

En la ronda anterior, fallaron once pruebas estrictas portables: ocho
reproducen sustituciones de creación y actualización en el instalador y en el
sync durante el rollback, dos prueban la limpieza del temporal tras una
publicación correcta y una rastrea las llamadas del instalador después del
fallo. Una prueba posterior también observó llamadas del sync después de un
fallo, en macOS y Linux. Las pérdidas se reprodujeron en esos sistemas.
La prueba estricta incluye además una creación fuera del proyecto mediante el
intercambio concurrente de un ancestro de la carpeta de respaldo. También falla
en macOS y Linux y exige un tratamiento separado del de la recuperación. En el
helper de respaldo aislado, otra fixture cambió el directorio de blobs por un
enlace y observó una creación fuera de la raíz antes del error. El helper
presupone ancestros fiables y estables y no está conectado al instalador ni al
sync; esa suposición debe tratarse en la integración.
Cuatro pruebas de metadatos nativos fallan en macOS: ACL y atributo extendido
en el instalador y en el sincronizador. En Linux se omiten. Pruebas aparte
también detectaron la pérdida de xattr al actualizar `AGENTS.md` con el
instalador y el catálogo con el sync en un contenedor Linux con Node 24 y
tmpfs. El respaldo de `AGENTS.md` también perdió el atributo; las pruebas no
demuestran nada sobre ACL u otros sistemas de archivos.
Otra prueba estricta reescribe el respaldo después de comprobarlo por hash y
también falla en macOS y Linux; la verificación no es atómica frente a un
escritor concurrente.
La reproducción en macOS mostró que una ACL que deniega la escritura se puede
eludir con `rename`: el instalador y el sync modificaron el archivo y perdieron
la ACL, aunque una apertura para escritura había fallado. El flag `uchg`
bloqueó la sustitución del destino en las fixtures, pero no garantiza que no
haya otros cambios parciales.
Un intento experimental de copiar mediante descriptores preservó algunos
metadatos, pero permitió eludir la ACL y no protegió la publicación frente al
intercambio de un ancestro; no es una corrección integrada ni validada.
Seis regresiones adicionales, en `init`, `update` con datos heredados
sintéticos y `sync`, exigen un rechazo relacionado con el destino protegido por
ACL o `uchg` y comparan el estado observado al final. En el diagnóstico
inicial, fallaban en modo estricto y eran TODO en el modo predeterminado. Las
fixtures actuales se ejecutan en macOS. El snapshot excluye `.agent-tests` y no
detecta cambios transitorios revertidos.
Una copia experimental abrió, sin escribir, los archivos existentes que se iban
a actualizar antes de las mutaciones. Las seis fixtures de ACL y `uchg` pasaron
en macOS, pero tres pruebas históricas dejaron de llegar al rollback de
archivos `0444`, tanto en macOS como en Linux sin privilegios. El experimento
no verifica eliminaciones, no preserva ACL ni atributos y no cierra carreras;
no se integró. La política para archivos de solo lectura y la cobertura de las
pruebas de rollback deben conciliarse sin eliminar las pruebas existentes.
En otra fixture de macOS, una ACL que denegaba solo append permitió el sondeo y
la actualización experimental, pero dejó de existir en el archivo resultante.
Esto no demuestra el comportamiento de otras ACL ni de otros sistemas de
archivos. Dos regresiones en el producto actual también reprodujeron esa
pérdida en el instalador y en el sync; el gate nativo exige preservación o
rechazo seguro antes de aceptar una release.
Los logs del diagnóstico inicial registran la reproducción. El gate actual
ejecuta las fixtures aplicables y exige las pruebas nativas antes de la
release.
Una revisión estática independiente de fragmentos y de las dos specs recomendó
añadir un control negativo al oráculo, probar respaldos y registros incompletos
y conciliar explícitamente el contrato histórico. Esas recomendaciones exigen
implementación y pruebas; la revisión no ejecutó el código ni aprobó la
entrega.

## Impacto en la documentación

Revisar la [instalación](../../guides/installation.md), la
[solución de problemas](../../guides/troubleshooting.md), la
[CLI](../../guides/cli.md), el
[sync directo](../../../../.pbai4devs/scripts/sync-agents/README.md), los
mensajes traducidos y los demás documentos afectados por el contrato final.
Registrar las decisiones por archivo en la revisión de la entrega; actualizar
los índices y el roadmap según el flujo del proyecto.

## Dependencias de otras specs

- [v0.0.8](../v0.0.8/SPEC.md): el contrato histórico aprobado exige la
  restauración automática y el AC-002 sin escrituras parciales, incompatibles
  con esta propuesta.
- [Carpeta de estado](../state-directory/SPEC.md),
  [sincronización segura](../safe-synchronization/SPEC.md) y
  [descubrimiento y preservación](../discovery-preservation/SPEC.md): la
  preservación, la migración y la conciliación también deben verificarse en
  este cambio.

### Conciliación propuesta

En la futura versión que implemente y demuestre esta spec, su contrato de fallo
sustituirá únicamente la restauración automática y la ausencia de escrituras
propias parciales que exige la v0.0.8. La spec histórica queda como registro
del contrato de aquella versión; esta propuesta todavía no cambia el
comportamiento entregado.

Las demás garantías se mantienen: preservar el contenido humano, el índice y la
configuración de Git, `.gitignore` y la protección frente a colisiones, incluso
con `--force`; preservar modos y metadatos en las operaciones realmente
admitidas. Las pruebas históricas que exigen rollback necesitan nuevos
resultados esperados y pruebas de preservación y diagnóstico, sin quitar la
cobertura del contenido humano.

Tras un fallo, el contenido humano observado sigue protegido, pero los archivos
propios de estado y migración pueden estar parciales. No interpretarlos como
finalización.
En las operaciones correctas, la poda sigue limitada a las salidas de propiedad
comprobada y la conciliación del estado sigue siendo obligatoria. Tras un
fallo, no ejecutar la poda ni la restauración automática de rutas públicas; la
conciliación queda pendiente de revisión y resolución explícita.

Antes de una transición, indicar que se detengan los demás procesos que
escriben, incluidas versiones antiguas y procesos suspendidos, y que se revise
el estado. La implementación debe bloquear la mutación cuando no pueda
comprobar las condiciones que exige para una transición segura; no debe afirmar
que detecta todos los procesos antiguos que escriben ni que un registro, por sí
solo, impide que se reanude un proceso suspendido.
El protocolo y la forma de resolución aún deben definirse y probarse.

## Referencias y aprobación

El [PRD](../../product/prd.md), la [UX/UI](../../product/ux-ui.md) y el
[diseño](../../product/design.md) constan como aprobados; el
[roadmap](../../product/roadmap.md) registra la recuperación como pendiente y
separa la concurrencia durante la aplicación. El estado local en
`.pbai4devs/state/configuration/STATE.md` registra la preparación y la
configuración técnica local como concluidas, con fallos de producto todavía
abiertos. Tras corregir la ruta de las specs, la inspección documental local
terminó sin avisos y con `scan.complete: true`; el inventario no sustituye la
lectura ni la aprobación.

Esta spec está en borrador: la revisión técnica y las decisiones siguen
pendientes. La autorización general ya concedida por el usuario no sustituye la
prueba de las decisiones ni modifica por sí sola el contrato histórico.

[reading-en]: ../../../specs/conservative-recovery/SPEC.md
[reading-pt]: ../../../pt-BR/specs/conservative-recovery/SPEC.md
[reading-es]: SPEC.md
