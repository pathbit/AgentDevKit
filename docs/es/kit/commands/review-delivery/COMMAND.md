---
description: Revisa la documentación, los criterios y las pruebas antes de un commit o merge.
language: es
---

# Revisar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Obligatorio tras cualquier implementación, con o sin spec. Exige un cambio
terminado, Node.js 24+ y `.agent-tests/` ignorado por Git y fuera del índice;
si falta la regla de exclusión, usa la [plantilla de ignore][ignore]. Sin spec
(documentación o un cambio puntual autorizado), define tus propios criterios,
como AC-001, y registra el motivo. Las funcionalidades nuevas siguen el flujo
de spec aprobada.

1. Reúne el diff, las decisiones de documentación y las pruebas de cada
   criterio. Para cubrir lagunas, usa [update-documentation][documentacion] y
   [verify-work](../../skills/project/verify-work/SKILL.md).
2. Genera el informe con el [script](../../scripts/review-delivery/README.md):
   `prepare --id <referencia>`, con `--spec`, `--scope` y `--output` cuando
   corresponda. Si la recopilación automática rechaza el repositorio, vuelve a
   ejecutarlo con `--scope <rutas>`.
3. Completa el JSON según la
   [plantilla](../../templates/delivery-review/TEMPLATE.md), con pruebas reales y
   decisiones de documentación justificadas.
4. Invoca al [revisor](../../agents/reviewer/AGENT.md), o a otra persona o
   agente independiente, en modo de solo lectura, sobre el mismo snapshot.
   Pídele que cuestione los supuestos y busque regresiones, fallos y lagunas en
   las pruebas. Registra los hallazgos con evidencia y ubicación, y aplica los
   pertinentes. Si cambia algún archivo, genera un snapshot nuevo, repite las
   comprobaciones afectadas y revisa de nuevo.
5. Registra `review.status: approved` solo después de leer la respuesta real del
   revisor: el script no comprueba quién aprobó
   (`reviewVerification: "not-verified"`). Si no hay revisión independiente
   disponible, falla la delegación o no hay respuesta, informa la limitación y
   mantén la revisión pendiente.
6. Ejecuta `seal <informe>` y después `check <informe>`. Un fallo, un criterio
   sin prueba o una revisión pendiente bloquean el commit y el merge.
7. Antes del commit, ejecuta `check-commit <informe> [otros-informes...]` y
   vuelve a ejecutarlo si cambian el índice o los archivos. Antes de un merge
   fast-forward, en la rama de origen, ejecuta `check-merge --target-branch
   refs/heads/<rama> <informe> [otros-informes...]` y confirma los hashes
   devueltos antes de integrar.

Salida: el resultado de cada criterio, los pendientes y la ruta del único
`review.json` en `.agent-tests/<referencia>/<ejecucion>/`. No edites
`baseline.json` ni `seal.json`.

[documentacion]: ../../skills/project/update-documentation/SKILL.md
[ignore]: ../../templates/gitignore/TEMPLATE.md

[reading-en]: ../../../../../.pbai4devs/commands/review-delivery/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/review-delivery/COMMAND.md
[reading-es]: COMMAND.md
