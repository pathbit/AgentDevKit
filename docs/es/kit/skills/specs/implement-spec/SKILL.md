---
name: implement-spec
description: Entrega un incremento con spec y plan aprobados y reúne pruebas de cada criterio de aceptación.
language: es
---

# Implementar una spec

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Usa la spec, el plan aprobado y los documentos configurados en
`.pbai4devs/state/configuration/STATE.md`. Una instalación actualizada desde una
versión anterior sigue usando `.pbai4devs/state/configuracao/ESTADO.md` cuando
ese archivo existe; nunca crees los dos. Comprueba las pruebas afectadas, los
enlaces y las aprobaciones del PRD, el diseño, UX/UI y la spec. UX/UI se puede
dispensar con una justificación aprobada. Usa [gather-spec-context][context] si
puedes ejecutar comandos. Si la recopilación está incompleta, comprueba las
fuentes directamente.
Resuelve el primer pendiente que informe [next-steps][next].

Reutiliza las decisiones probadas. Si falta el plan o cambia sustancialmente,
presenta al usuario las decisiones abiertas, los riesgos, el alcance y la prueba
de cada criterio de aceptación. Aplica el plan tras la aprobación y registra la
aprobación en el roadmap.
Con las aprobaciones al día, completa [configure-project][configure] y ejecuta
[check-configuration][check] antes del primer parche de código.
Continúa solo con código de salida 0, un estado válido y la prueba obligatoria
de infraestructura comprobada.

Implementa dentro del alcance, usando las convenciones y pruebas del proyecto.
Comprueba el diff preparado y sin preparar y conserva el índice y las ediciones
existentes según la [regla de Git][git]. Resuelve las responsabilidades que se
solapen antes de editar.
Usa la [plantilla de tareas][tasks] en
`<documents.tasks>/<slug-de-la-spec>/TASKS.md` y enlaza la spec, la release, las
dependencias, los criterios de aceptación y las pruebas. Consulta las skills de
dominio o `use-external-skills` cuando la decisión lo requiera, y registra las
fuentes usadas.
Cuando la delegación esté autorizada, asigna archivos y pruebas claros y
confirma el diff integrado.

Entrega el diff, las evidencias y los pendientes al agente responsable. Usa
[verify-work][proofs] para demostrar los criterios de aceptación y
`update-documentation` para los hechos afectados. Actualiza las tareas, el
roadmap y la release. Sincroniza si has cambiado recursos de agentes. Si diriges
la entrega, envíala a [validate-delivery][validate] y a revisión independiente.
Los checkpoints, la integración, el push y la publicación siguen la autorización
y los controles del proyecto.

[context]: ../../../scripts/gather-spec-context/README.md
[next]: ../../project/next-steps/SKILL.md
[configure]: ../../project/configure-project/SKILL.md
[check]: ../../../scripts/check-configuration/README.md
[git]: ../../../rules/git/RULE.md
[tasks]: ../../../templates/tasks/TEMPLATE.md
[proofs]: ../../project/verify-work/SKILL.md
[validate]: ../../../commands/validate-delivery/COMMAND.md

[reading-en]: ../../../../../../.pbai4devs/skills/specs/implement-spec/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/specs/implement-spec/SKILL.md
[reading-es]: SKILL.md
