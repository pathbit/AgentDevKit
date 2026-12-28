---
description: Integración en evaluación y pruebas pendientes de la preservación TOML.
status: draft
---

# Integración de la preservación TOML

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> Registro histórico de una candidata. Desde `0.0.36`, el kit deja de crear o
> renovar referencias en `.gemini/`. Para actualizar versiones anteriores,
> sigue la [migración de clientes][migration].

Este mapa complementa la [spec](SPEC.md). Una candidata local integra la
edición en el instalador y en el sync; todavía tiene que cumplir los criterios
de aceptación y no representa una release publicada.

La candidata mantiene el formato actual de `blocks`: el digest del nuevo
formato TOML vincula versión, bloque y comentario de procedencia; en el
heredado sigue siendo el hash del bloque. El comentario registra solo los datos
necesarios para la edición y no copia el texto humano. Los pasos siguientes
siguen siendo requisitos en evaluación.
En fixtures, los ciclos completos y las transiciones de estado preservaron el
Git y el TOML observados; un archivo staged divergente fue rechazado. Una
prueba de downgrade con la CLI `0.0.21` también fue rechazada preservando los
archivos observados; esto no garantiza el comportamiento de otras versiones
antiguas ni de otras situaciones.
En Linux, nueve fixtures pasaron por `init`, `update`, sync directo y retirada,
restaurando el TOML y preservando los archivos Git observados. La prueba usó
LF, archivos TOML no rastreados y el parser del kit; no cubre Windows ni el
Gemini real. En macOS, un prototipo también superó 40 casos con un parser
independiente.
El cargador local de Gemini CLI 0.67.0 aceptó comandos V3 en las cuatro formas
generadas por el helper y expandió una referencia y un argumento sintéticos. Un
parser independiente también aceptó los archivos; la prueba usó una
configuración simulada, sin red, modelo ni un flujo de instalación completo.
Con un TOML staged y una edición unstaged divergente, las fixtures en macOS y
Linux observaron rechazos en `init`, `update` y en las dos vías de sync; el
cambio de cliente preservó el índice y restauró el texto humano. No se probaron
Windows, las ACL, los atributos extendidos ni todas las combinaciones staged.

## Estado y planificación

1. Definir un registro versionado por ruta Gemini, con el digest del bloque y
   del comentario y los datos mínimos sobre separadores y delimitadores.
   Validar rutas, límites y la relación con `blocks`; no registrar texto
   humano.
2. En `loadState`, `reconcileStateBytes`, `readDerivedState` y
   `derivedContent`, validar y preservar el registro y los campos desconocidos.
   Conciliar el estado instalado, el derivado y sus retiradas sin precedencia
   silenciosa cuando haya un conflicto.
3. Llevar el registro validado al área de preparación privada y al plan de
   `init`, `update` y sync directo. No se debe adoptar un origen preexistente
   sin propiedad comprobada. Los datos ausentes, divergentes o huérfanos deben
   preservar el archivo y producir un diagnóstico antes del cambio público.
4. Al cambiar de clientes, eliminar recursos y consolidar el estado, retirar
   solo el registro asociado a la operación comprobada. `doctor` y
   `sync --check` deben informar de los estados parciales o divergentes.
5. Comprobar de nuevo el estado y los bytes aprobados antes de aplicar. Como el
   TOML y el estado no se publican de forma atómica, una interrupción puede
   dejar el par incompleto: diagnosticar y preservar, sin prometer una
   recuperación automática. El rollback y la concurrencia siguen su propia
   spec.
6. Migrar el registro entre rutas de estado solo con una transición comprobada.
   Las versiones antiguas pueden ignorarlo o reserializar el TOML; probar un
   downgrade real y no presuponer que un binario antiguo respete la política
   nueva.

El digest registra la coherencia; no autentica la autoría ni la identidad del
archivo y no demuestra los permisos ni los metadatos del sistema de archivos.

## Pruebas necesarias

- Añadir, actualizar y retirar en las cuatro formas TOML y sin prompt, con un
  parser independiente, BOM, LF/CRLF y ediciones humanas antes y después del
  bloque.
- Verificar comentarios ausentes, modificados, duplicados o fuera de su sitio;
  un texto parecido dentro de una cadena no es un comentario de metadatos.
- Ejercitar la CLI y el sync directo en los dos órdenes, con índices staged y
  cambios unstaged, incluidos el cambio de clientes, lo heredado, la migración
  y el estado parcial. Comparar los archivos humanos, el índice, la
  configuración Git, los ignores y las refs.
- Probar el paquete instalado sin el `node_modules` del proyecto, con el parser
  y la licencia distribuidos, y probar versiones antiguas y actuales en
  fixtures desechables.
- Verificar `{{args}}` en el prompt y en las inclusiones: una sola aparición en
  el TOML no garantiza una sola aparición después de la expansión de Gemini. La
  política para este caso sigue pendiente.

No considerar aprobados estos puntos basándose solo en un helper o en una
prueba en memoria; los flujos públicos y sus limitaciones necesitan evidencias.

[migration]: ../../guides/installation.md#actualizar-y-elegir-agentes

[reading-en]: ../../../specs/toml-preservation/INTEGRATION.md
[reading-pt]: ../../../pt-BR/specs/toml-preservation/INTEGRATION.md
[reading-es]: INTEGRATION.md
