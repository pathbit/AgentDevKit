---
name: update-documentation
description: Actualiza los documentos afectados y su coherencia con la entrega.
language: es
---

# Actualizar la documentación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Antes de escribir, ejecuta el [inventario del hub][inventory] y consulta
`documentation`. Si el runtime no está disponible, localiza los documentos
leyendo e informa las limitaciones. Abre los archivos relevantes y comprueba las
aprobaciones, el diff y los criterios de la tarea.
Al principio, reúne solo las preguntas que los archivos no respondan.

Para cada ruta, propón conservar, añadir a una sección o crear un archivo que
falte. Reutiliza los nombres, formatos, decisiones, enlaces y estructura
existentes; un documento como `ARCHITECTURE.md` puede hacer de diseño sin
cambiarle el nombre.
Organiza primero mediante índices y enlaces. No borres, muevas ni reemplaces
archivos para estandarizarlos. Añade solo hechos probados y conserva el
contenido anterior. Si hay una contradicción relevante que las instrucciones o
evidencias disponibles no resuelvan, presenta los hechos y pregunta al usuario;
espera la respuesta antes de editar el documento afectado. Continúa las tareas
independientes.
Que haya comandos divergentes no justifica crear un script: confirma la
intención y el comportamiento disponible antes de decidir qué documentar.

Usa el [catálogo](../../../templates/README.md) como lista de lagunas, nunca
como sustituto de un documento existente. Crea solo lo que exijan la fase y la
solicitud; la falta de respuestas no autoriza a inventar un PRD, un diseño ni
una aprobación.

Revisa los README de la raíz y de las carpetas, AGENTS/CLAUDE/GEMINI, las guías
de contribución, las notas de versión, producto/diseño/specs, los ADR, la
configuración y los ejemplos, y los comentarios y docstrings pertinentes.
Actualiza solo lo que el cambio afecte; documenta el comportamiento real, los
requisitos previos, los comandos, la compatibilidad y los límites. Evita repetir
instrucciones.
La información pública de seguridad depende de un soporte y un canal
confirmados, sin datos inventados.

En el README principal, mantén una sección **Requisitos previos** cerca del
principio.
Indica qué instalar para cada forma de usar el proyecto, la versión mínima
verificada y el enlace oficial de descarga. Identifica las herramientas
opcionales o solo de desarrollo. Conserva la sección cuando cambien el stack o
las versiones.

Para cada ruta, registra la decisión `updated`, `no-impact` o `not-applicable`,
con una justificación, en el informe de entrega o en el resultado de la tarea.
Verifica enlaces y ejemplos; compara el contenido anterior y confirma que los
archivos fuera del plan siguen intactos. Repetir la tarea no debe duplicar
secciones.
El código de prueba se versiona; las evidencias quedan ignoradas.

Cuando te deleguen la tarea, devuelve al agente principal el diff, las
decisiones de cada documento y las pruebas. En una entrega o revisión ya
abierta, incluye el resultado en el diff final. Si eres el agente principal y la
documentación es toda la entrega, abre la revisión, si aún no está en curso,
mediante [review-delivery](../../../commands/review-delivery/COMMAND.md) para
involucrar al [revisor](../../../agents/reviewer/AGENT.md) en modo de solo
lectura. Corrige los hallazgos y confirma el estado final antes de registrar la
aprobación en el informe.

[inventory]: ../../../scripts/inspect-project/README.md

[reading-en]: ../../../../../../.pbai4devs/skills/project/update-documentation/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/update-documentation/SKILL.md
[reading-es]: SKILL.md
