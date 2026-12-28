---
description: Validación conservadora de registros de recuperación inmutables.
status: approved
---

# Registro de recuperación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Primer componente de la
[recuperación conservadora](../conservative-recovery/SPEC.md).
Este incremento es una función pura: no lee ni escribe archivos, no modifica la
instalación ni el sync y todavía no protege proyectos. La autorización general
del usuario cubre el incremento; el contrato histórico de rollback no cambia.
El [PRD](../../product/prd.md), la [UX](../../product/ux-ui.md), el
[diseño](../../product/design.md) y el [roadmap](../../product/roadmap.md)
siguen siendo válidos.

## Contrato

Recibir los registros como pares de nombre y bytes, ya obtenidos por quien
llama. Aceptar solo nombres canónicos
`<generación de 12 dígitos>.<tipo>.json`, a partir de la generación 1, y los
tipos `claim`, `begin`, `done` y `resolved`. Cada registro es JSON canónico
UTF-8, sin espacios y terminado en un salto de línea. Las claves aparecen en el
orden `version`, `generation`, `id`, `kind`, seguidas de las claves siguientes;
no se aceptan campos adicionales. La versión es `1` y el ID es un UUID v4 en
minúsculas.

| Tipo | Claves adicionales, en orden |
| --- | --- |
| `claim` | `previous`: `null` o hash del terminal anterior. |
| `begin` | `claim` y `manifest`: hashes hexadecimales en minúsculas. |
| `done` | `begin`: SHA-256 de los bytes de `begin`. |
| `resolved` | `claim`: hash; `begin`: hash o `null`. |

`claim.previous` es `null` en la primera generación. `begin` apunta a los
hashes del `claim` y del manifiesto; `done`, al hash de los bytes de `begin`;
`resolved`, a los hashes de `claim` y de `begin`, o `null` cuando este no
existe.
Cada generación debe tener su propio ID y su `claim`; `done` exige `begin`;
`done` y `resolved` son mutuamente exclusivos. Las generaciones anteriores
deben estar concluidas o resueltas.
Sin terminal, la última generación está pendiente. Sin registros, está lista.
Cualquier error, nombre desconocido, duplicado, truncamiento, JSON no canónico,
hash incoherente, secuencia incompleta o límite superado devuelve `invalid`.
No imprimir datos de los registros. Limitar el tamaño por registro y el total
de entradas (4.000), 4.096 bytes por registro y 1 MiB en total; aceptar solo
bytes y nombres explícitos, sin memoria compartida. `ready` devuelve
`generation` y `head` (hash del terminal o `null` para una lista vacía); cuando
hay registros, devuelve además `terminal` y `resolvedCount`. `pending` devuelve
`generation`, `id` y `phase`; `invalid` devuelve `reason` con un código fijo.
La salida no reproduce bytes ni campos arbitrarios del contenido recibido.

La entrada debe ser un array común del mismo contexto JavaScript, sin iterador
propio ni huecos. Cada entrada debe tener las propiedades de datos propias
`name` y `bytes`, sin getters ni proxies; los bytes deben ser `Uint8Array` o
`Buffer`, incluidas las subclases, con un `ArrayBuffer` no compartido. Las
entradas rechazadas no ejecutan getters ni iteradores proporcionados por quien
llama.

`ready` solo significa que la lista recibida es coherente y no contiene ninguna
operación pendiente. Una lista vacía o con la cola omitida no demuestra que el
diario en disco esté vacío o completo; el encadenamiento no impide la
manipulación.
Quien llame en el futuro deberá demostrar su lectura y tratar como bloqueo
cualquier estado distinto de `ready`. El formato no distingue el motivo humano
de una resolución ni autoriza a ignorar el plan o el contenido actual del
proyecto.

SHA-256 detecta divergencias, pero no impide la manipulación por parte de quien
escribe el diario. Esta función no valida archivos, enlaces, permisos, respaldo
ni durabilidad.
El protocolo futuro necesita lectura segura, publicación exclusiva, tratamiento
de fallos e integración antes de ofrecer cualquier garantía. La
[documentación de Node](https://nodejs.org/api/fs.html#file-system-flags)
indica que la exclusividad puede no funcionar en sistemas de archivos de red.
Antes de la integración, definir el vínculo con el proyecto y una retención
segura: un diario legítimo puede alcanzar los límites y, hoy, pasaría a ser
rechazado. Este componente no tiene compactación ni limpieza automática.

## Criterios de aceptación

- **AC-001:** Las pruebas de vacío, pendiente, concluido, resuelto y varias
  generaciones validan los estados y no modifican los bytes proporcionados.
- **AC-002:** Las pruebas rechazan duplicados, huecos, transiciones no válidas,
  versiones y nombres desconocidos, datos truncados y hashes divergentes.
- **AC-003:** Los límites, el UTF-8 no válido, el JSON con campos duplicados o
  adicionales y los formatos no canónicos fallan de forma conservadora sin
  imprimir contenido.
- **AC-004:** Las mismas pruebas pasan en macOS y Linux; Windows se registra
  como no verificado hasta una ejecución real. No se alega ninguna integración.
- **AC-005:** En tres rondas, 16 procesos disputan una creación exclusiva; solo
  uno gana en cada ronda en el sistema probado. Esto no demuestra exclusividad
  en sistemas de archivos de red ni garantiza la integración futura.

Ejecuta
`node --test tests/recovery-records.test.mjs tests/recovery-exclusive.test.mjs`
con Node 24+. Guarda los logs
en `.agent-tests/recovery-records/`. Las pruebas, la spec y el código son
versionables; los resultados y las fixtures quedan fuera de Git. La release
depende de la integración, la revisión y las pruebas completas, incluidas las
pruebas estrictas de rollback.

[reading-en]: ../../../specs/recovery-records/SPEC.md
[reading-pt]: ../../../pt-BR/specs/recovery-records/SPEC.md
[reading-es]: SPEC.md
