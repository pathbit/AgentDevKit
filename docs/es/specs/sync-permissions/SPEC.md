---
description: Preservar los permisos durante la creación de temporales del sync.
status: approved
---

# Permisos de temporales del sync

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El sincronizador puede crear un temporal con permisos más amplios que los del
archivo existente antes de aplicar su modo. La autorización general de mejoras
que el usuario ya concedió cubre esta corrección. Este incremento complementa
la [spec de preservación](../v0.0.8/SPEC.md), sin sustituir su contrato de
rollback.
El producto y la arquitectura siguen siendo los del
[PRD](../../product/prd.md), la [UX](../../product/ux-ui.md) y el
[diseño](../../product/design.md).

## Alcance

En POSIX, al actualizar un archivo regular existente, crear el temporal con el
modo observado del destino, sujeto a la máscara de creación del sistema, antes
de escribir contenido; después, restaurar el modo existente como hasta ahora.
Los archivos nuevos y Windows mantienen el método de creación anterior; la
nueva comprobación de coherencia también se aplica a Windows y todavía necesita
una prueba real. No consultar ni modificar `process.umask()` en la
implementación: la consulta sin argumento tiene riesgo de condición de carrera
según la
[documentación de Node](https://nodejs.org/api/process.html#processumask).
Si en la comprobación previa a la creación del temporal se observa que el
archivo se eliminó o cambió de modo, rechazar la operación. Esto no cierra la
ventana posterior a esa comprobación.

Esto no garantiza ACL, dueño, grupo, bits especiales, atributos extendidos ni
confidencialidad en Windows, ni resuelve los intercambios concurrentes durante
la aplicación, la limpieza o el rollback. El modo puede volver a cambiar
después de la comprobación. La
[recuperación conservadora](../conservative-recovery/SPEC.md) sigue aparte y
pendiente; no publicar mientras fallen sus pruebas estrictas.

## Criterios de aceptación

- **AC-001:** En macOS y Linux, con un `umask` permisivo, el temporal de un
  destino `600` no concede acceso al grupo ni a otros en el instante de su
  creación.
  La fixture sintética de `tests/sync-temporary-privacy.test.mjs` debe fallar
  antes y pasar después. Guardar la salida en
  `.agent-tests/sync-permissions/`.
- **AC-002:** Los modos existentes `400`, `444`, `600`, `640` y `644` se
  preservan después del sync, con las máscaras `000`, `002`, `022` y `077`. Un
  archivo nuevo mantiene los modos resultantes de las mismas máscaras. Probar
  con fixtures aisladas; verificar los bytes y no depender solo de las opciones
  pasadas a `writeFileSync`.
- **AC-003:** Las pruebas de sync y preservación pasan sin modificar archivos
  humanos, el índice Git ni los ignores de las fixtures. Volver a ejecutar
  `test-infrastructure` y `test-maturity`; registrar comandos, fallos y
  límites.
- **AC-004:** La prueba en Windows no interpreta los bits POSIX como prueba de
  ACL.
  Validar el funcionamiento y la preservación en la matriz de Windows antes de
  publicar; hasta entonces, registrarlo como no verificado.

## Entrega

Actualizar el [roadmap](../../product/roadmap.md), las pruebas y la
documentación de límites; registrar las pruebas y la revisión independiente. La
versión de release aún no se ha elegido. La corrección aislada no completa los
demás requisitos del objetivo ni autoriza una publicación parcial.

[reading-en]: ../../../specs/sync-permissions/SPEC.md
[reading-pt]: ../../../pt-BR/specs/sync-permissions/SPEC.md
[reading-es]: SPEC.md
