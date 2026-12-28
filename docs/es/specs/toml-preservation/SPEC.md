---
description: Preservación de los prompts TOML humanos en comandos Gemini.
status: draft
---

# Preservación de prompts TOML

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> Borrador histórico. Desde `0.0.36`, el kit deja de crear o renovar
> referencias en `.gemini/`. Las pruebas siguientes registran el comportamiento
> de versiones y prototipos anteriores. En la [migración][migration], el kit
> preserva el contenido propio y solo puede retirar la contribución comprobada
> del kit.

La edición de un comando Gemini debe añadir, actualizar o retirar el bloque de
AgentDevKit sin reserializar el contenido humano del `prompt`. Este documento
propone un contrato; todavía no aprueba una implementación ni demuestra
compatibilidad.

## Contrato

- Preserva los bytes humanos fuera de los tramos cuya propiedad y cambio estén
  comprobados, incluidos los comentarios, las claves, el BOM, los espacios y
  los finales LF/CRLF.
  Preserva también el valor semántico del contenido humano dentro de `prompt`.
- Acepta las cuatro formas TOML: básica simple, literal simple, básica
  multilínea y literal multilínea. Modifica solo los tramos en bruto cuya
  relación con el valor decodificado sea demostrable; vuelve a validar el TOML
  producido.
  Preserva los escapes y las continuaciones existentes, sin normalizarlos.
- Una cadena literal simple no representa un bloque multilínea con los mismos
  delimitadores. Admite su promoción a literal multilínea solo cuando se
  preserven los bytes del contenido humano y haya una procedencia verificable
  para revertirla. En caso contrario, preserva el archivo e informa del
  impedimento.
  Rechaza también cualquier texto administrado que no pueda representarse con
  la sintaxis elegida sin reescribir contenido humano.
- Identifica como propiedad del kit solo el bloque reconocido y los cambios
  auxiliares comprobados, como los separadores y delimitadores insertados.
  La procedencia debe estar versionada, ser limitada, estar vinculada al bloque
  y no contener una copia del texto humano. La candidata usa un comentario TOML
  fuera del `prompt`; un hash demuestra coherencia, no autenticación. La
  compatibilidad con versiones antiguas y con el cliente real sigue exigiendo
  pruebas.
  Consulta el [formato de comandos de Gemini][gemini-command].
- Cuando `prompt` no existía, retira la asignación entera solo si está
  comprobado que la creó el kit y sigue estando exclusivamente administrada. En
  caso contrario, preserva la asignación e informa de la ambigüedad.
- Preserva las ediciones humanas hechas antes o después de la instalación. Si
  una edición toca el bloque, los delimitadores, los separadores o las
  fronteras de modo que no se pueda demostrar su propiedad, interrumpe el
  cambio de ese archivo e informa del conflicto; no elijas una interpretación
  destructiva.
- Mantén el sync instalado ejecutable con Node, sin depender del `node_modules`
  del proyecto consumidor ni de la caché temporal del paquete. Cualquier parser
  de producción debe acompañar al kit con versión y licencia verificadas; el
  parser independiente de las pruebas no demuestra esa distribución.
- La CLI actual extrae el `prompt` de las referencias generadas suponiendo una
  cadena JSON en una línea. Preserva esa forma de generación o sustituye la
  extracción por una lectura semántica comprobada antes de cambiar el formato
  generado.
- La CLI y el sync deben producir el mismo bloque para el mismo comando, sin
  alternar su referencia ni los argumentos. Antes del ajuste local, la CLI
  incluía `{{args}}` en el bloque combinado y el sync lo quitaba; con
  `{{args}}` en el prompt humano, la CLI añadía otra aparición. En una prueba
  sin modelo, el cargador de Gemini sustituyó las dos y duplicó el argumento en
  el texto preparado para el modelo.
  Preserva los placeholders humanos y evita la duplicación antes de definir la
  corrección. Considera también los placeholders en archivos incluidos con
  `@{...}`: contar solo el texto del TOML no demuestra el resultado tras la
  expansión.
  En una prueba con el cargador de Gemini 0.67.0, una referencia que contiene
  `{{args}}` duplicó el argumento cuando el TOML también contenía el marcador.
  Cuando solo el archivo incluido tenía el marcador, este permaneció literal y
  la invocación se añadió al final. La prueba usó un filtrado de archivos
  permisivo y no ejecutó un modelo ni una sesión completa.
- Mantén intactos los bytes del índice Git y los cambios humanos staged y
  unstaged. Para un TOML staged, permite cambios solo si está comprobado que se
  preservan los tramos humanos; en caso contrario, rechaza sin descartar
  contenido.
- En las instalaciones heredadas sin procedencia, preserva la representación
  actual.
  No inventes la sintaxis anterior a la reserialización; mantén los separadores
  de origen desconocido o rechaza cuando no sea posible aislar el bloque.
- Ten en cuenta las versiones antiguas de la CLI y del sync: pueden ignorar la
  procedencia, eliminarla o reserializar el prompt. Define y prueba una
  política de coexistencia y downgrade antes de la entrega; no prometas que un
  lock nuevo detenga a un binario antiguo que no lo reconoce. Una prueba
  aislada confirmó que el helper público `0.0.21` elimina los metadatos del
  prototipo y normaliza la representación; la implementación experimental se
  niega entonces a quitarlo sin una nueva evidencia. Esa prueba no ejecuta el
  flujo completo de la CLI ni del sync.

Como cobertura mínima, la adición, la actualización y la retirada deben
funcionar con prompts simples en cada una de las cuatro formas de cadena,
además de sin `prompt`, con LF, CRLF y BOM. Rechazar los casos ambiguos o no
representables no sustituye esa cobertura; el archivo preservado es el estado
inmediatamente anterior a la operación rechazada. El
[mapa de integración](INTEGRATION.md) detalla los puntos de estado y las
pruebas todavía pendientes.

## Criterios de aceptación

1. **AC-001:** En las cuatro formas admitidas, añadir y retirar un bloque sin
   una edición humana intermedia restaura el archivo original byte a byte,
   incluidos los delimitadores, el BOM, CRLF/LF, los espacios y los
   comentarios. Donde no sea posible, la operación se rechaza y el archivo
   original queda intacto.
2. **AC-002:** Añadir y actualizar mantienen el valor humano del prompt; un
   segundo update es idempotente. La retirada quita solo los bytes de propiedad
   comprobada y preserva las ediciones humanas no ambiguas. Las ediciones
   ambiguas se rechazan.
3. **AC-003:** Las fixtures cubren `prompt` ausente y presente, texto vacío,
   escapes Unicode, barras, continuaciones multilínea, comillas en el contenido
   y cierres con tres a cinco comillas; cubren también marcadores duplicados,
   no válidos o modificados y UTF-8 no válido. Cada caso tiene un resultado y
   un límite explícitos.
4. **AC-004:** La CLI y el sync directo aplican el mismo contrato. Las pruebas
   con índice staged y cambios unstaged comprueban los bytes humanos y el
   índice antes y después, también en la retirada y en el cambio de agentes.
   Prueba además `init` → `sync` → `update` y el orden inverso, con y sin
   `{{args}}` humano y con bloques heredados.
   Un conflicto TOML identificado en la planificación bloquea toda la
   aplicación antes de cualquier escritura pública, incluidos el estado y los
   derivados. Los fallos posteriores siguen los límites de recuperación
   vigentes.
5. **AC-005:** Lo heredado sin procedencia preserva la representación vigente o
   se rechaza; el downgrade y la coexistencia se prueban sin atribuir garantías
   a versiones que ignoran la política nueva. Las rutas y el estado no se
   migran en silencio.
6. **AC-006:** La validez y el valor semántico del TOML producido se verifican
   también con un parser TOML independiente disponible en el entorno de prueba;
   si no está disponible, esa verificación queda como no verificada. Las
   pruebas de código se versionan; los resultados y las fixtures quedan en un
   área ignorada o temporal. Prueba el paquete real y el sync instalado en un
   proyecto sin `node_modules` ni `package.json`.

## Fases propuestas

1. Definir los tramos en bruto y la procedencia, la representación para las
   cuatro formas, la transición de estado y una política conservadora para lo
   heredado y las versiones mezcladas.
2. Implementar la edición y la retirada con rechazo seguro, integrando la CLI y
   el sync y preservando el contrato de staged. Mantener legibles los formatos
   heredados.
3. Ejecutar la matriz de pruebas en las plataformas disponibles, la validación
   independiente y una revisión del diff; registrar por separado los fallos y
   los casos no verificados antes de cualquier publicación.

La prueba versionada `node tests/toml-preservation-proof.mjs` registró 40
diferencias en la implementación anterior. Tras la integración local, los
mismos 40 casos pasaron en macOS con restauración de los bytes; esa prueba
sintética no usa un parser independiente ni un cliente real. Un paquete
experimental anterior y aparte, con un parser autocontenido y licencia
BSD-3-Clause, superó init, update y sync en un proyecto sin `node_modules`, en
macOS y Linux; en otra fixture, el sync preservó el TOML staged y devolvió un
conflicto en los dos sistemas. Un ajuste aislado que alinea el bloque del sync
con el de la CLI eliminó ese conflicto en una fixture de macOS sin modificar el
índice. No resuelve la duplicación de `{{args}}` ni demuestra actualizaciones
reales de archivos staged. No es una release ni demuestra los demás casos.
Esas observaciones no cierran los criterios de aceptación.

En cuatro proyectos sintéticos, la CLI publicada `0.0.21` añadió y retiró el
bloque al cambiar la selección de clientes, pero dejó tres saltos de línea de
más en el valor de cada prompt. El cargador de Gemini aceptó los pasos y un
parser independiente confirmó la diferencia; no hubo inferencia. Se preservaron
el índice, el `.gitignore`, el README y las notas humanas, mientras que el TOML
cambió y `info/exclude` recibió un añadido. La prueba no cubre todos los tipos
de TOML.
El mismo ciclo se repitió en Linux ARM64, sin red, con cuatro fixtures y un
parser independiente: los tres saltos de más y el añadido a `info/exclude`
volvieron a producirse. Esa repetición no ejecutó el cargador de Gemini ni un
modelo.

## Límites

La comparación y la edición no vuelven atómica una secuencia de operaciones ni
impiden el intercambio concurrente de un archivo o un ancestro. La sintaxis que
las versiones antiguas ya reescribieron no puede reconstruirse sin evidencia.
La seguridad del rollback, los permisos, las ACL y la recuperación tras una
interrupción pertenecen a la spec de recuperación conservadora y este contrato
de TOML no las demuestra.

[gemini-command]: https://geminicli.com/docs/cli/custom-commands/
[migration]: ../../guides/installation.md#actualizar-y-elegir-agentes

[reading-en]: ../../../specs/toml-preservation/SPEC.md
[reading-pt]: ../../../pt-BR/specs/toml-preservation/SPEC.md
[reading-es]: SPEC.md
