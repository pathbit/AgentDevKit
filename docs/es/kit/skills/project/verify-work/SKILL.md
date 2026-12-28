---
name: verify-work
description: Valida un cambio terminado frente a cada criterio de aceptación, con pruebas, ejecución real y evidencias.
language: es
---

# Verificar el trabajo

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Relaciona los criterios, los riesgos y las pruebas disponibles. Reutiliza las
evidencias del mismo estado y entorno que cubran el criterio. Usa [plan-qa][qa]
para elegir casos y [validate-adversarially][adversarial] para investigar un
fallo concreto.
[run-script][execution] identifica los comandos reales del proyecto.

- **Comportamiento.** Ejecuta las pruebas del proyecto que cubran los criterios
  de aceptación. Comprueba lint, tipos y build cuando corresponda.
- **Recursos de agentes.** Ejecuta [check-resources][resources]. Si hay
  divergencias, [revisa el plan][sync] y aplícalo solo si la corrección está
  dentro del alcance.
- **Automatizaciones del hub.** Con suites de pruebas en
  `scripts/<nombre>/tests/`, ejecuta [test-infrastructure][infra]. Para
  catálogo, sincronización, instalación o copia, ejecuta también
  [`test-maturity run`][maturity].
- **Interfaz web.** [Abre la aplicación real][browser], recorre los flujos
  afectados y comprueba la pantalla, la consola y la red en la matriz del
  proyecto.
- **Escritorio o artefacto.** Abre o renderiza el resultado e inspecciónalo.
  Ejecuta el flujo afectado cuando haya una aplicación.
- **Catálogo Vercel.** Ejecuta la
  [prueba funcional y comprueba sus límites][vercel].

Confirma los resultados y los códigos de salida. Marca cada criterio como
**superado**, **fallido** o **no verificado**. Un criterio de aceptación de
comportamiento exige una ejecución que cubra el criterio entero. Registra el
entorno, el comando, la evidencia y las lagunas. Cuando falte una herramienta o
un acceso, nombra el requisito previo y continúa con las pruebas viables.

Archiva las salidas en `.agent-tests/<referencia>/<ejecucion>/` y vincúlalas a
ID como AC-001. Las pruebas y los fixtures se pueden versionar. Devuelve los
fallos al implementador y envía las pruebas al flujo que solicitó la
verificación. Un criterio pendiente o una revisión independiente abierta impiden
completar la entrega.

[execution]: ../run-script/SKILL.md
[qa]: ../../quality/plan-qa/SKILL.md
[adversarial]: ../../quality/validate-adversarially/SKILL.md
[resources]: ../../../scripts/check-resources/README.md
[sync]: ../../../commands/sync/COMMAND.md
[infra]: ../../../scripts/README.md#script-de-infraestructura
[maturity]: ../../../scripts/test-maturity/README.md
[browser]: ../../../commands/test-browser/COMMAND.md
[vercel]: ../../../scripts/prepare-tools/README.md#operaciones-individuales

[reading-en]: ../../../../../../.pbai4devs/skills/project/verify-work/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/verify-work/SKILL.md
[reading-es]: SKILL.md
