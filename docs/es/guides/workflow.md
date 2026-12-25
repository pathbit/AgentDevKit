---
description: "De la preparación del kit a la implementación y revisión de una entrega."
language: es
---

# Flujo de trabajo

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Instalar AgentDevKit prepara las instrucciones y modelos. El flujo de trabajo
parte de su objetivo y de las decisiones que el proyecto ya ha registrado.

## 1. Identificar la situación

Elija los clientes que utiliza durante la [instalación](installation.md). En el
chat de un agente desktop, informe qué clientes desea preparar. En la raíz del
proyecto instalado con Git, consulte el kit y consulte la siguiente etapa:

```console
npx @pathbit/agentdevkit doctor
npx @pathbit/agentdevkit sync --check
npx @pathbit/agentdevkit next
```

`next` usa el estado encontrado para sugerir una acción. En el cliente de IA,
pida que el agente lea `AGENTS.md` y siga la skill indicada para su objetivo. El
inventario muestra los archivos y estados declarados. La aprobación depende de
las decisiones y las evidencias correspondientes. [Referencia de CLI](cli.md)

Sin `--intent`, `next` consulta el estado para elegir el flujo; para una nueva
funcionalidad, usa `next --intent product`. Después de producto y diseño, usa
las rutas de roadmap y specs registradas en el estado y solo orienta una spec
cuando hay una única referencia abierta `[ ]` o en curso `[-]` en el roadmap.
Con más de una spec, entrega cerrada, vínculo ausente o lectura ambigua, orienta
la revisión del roadmap. Un estado declarado no prueba la aprobación: la skill
comprueba decisiones y evidencias, e `implementar-spec` verifica el plan antes
de pasar a la configuración técnica. Con inventario truncado o avisos en el
inventario documental (rutas no válidas, errores de lectura, enlaces simbólicos
no seguidos), `next` orienta una inspección manual, sin elegir una fase ni
suponer que el proyecto está vacío. Las carpetas más allá del sexto nivel no
truncan el inventario: `next` elige la etapa y cita la primera carpeta que quedó
sin leer.

| Situación | Orden o recurso inicial |
| --- | --- |
| Sólo preparar a los agentes | `init --purpose agents`. |
| Proyecto nuevo, aún sin decisiones | `next --intent product` · [configurar proyecto][configurar]. |
| Aplicación existente que necesita girar | `next --intent run` · [preparar dev][preparar]. |
| Sistema en uso que necesita ser documentado | `next --intent document` · [documentarlegado][legado]. |
| Evoluir un proyecto | `next --intent product` con los documentos ya adoptados. |
| Inventariar entorno y proyecto antes de ejecutar | Comando [diagnosticar][diagnose]. |
| Entregar un incremento con comandos | [planejar-entrega][plan] → [implementar-entrega][implement] → [validar-entrega][validar] → [revisar-entrega][revisao]. |
| Auditar seguridad | [auditar-seguranca][audit] recoge el informe local; el auditor lo interpreta con [revisar-seguranca][security]. |
| Evolucionar el propio kit | [Guía de recursos](resources.md), luego [sincronizar][sync-command] y [verificar-agentes][verify-agents]. |

Las órdenes de la tabla utilizan el prefijo `npx @pathbit/agentdevkit`. Para
inventariar antes de instalar, use `npx @pathbit/agentdevkit document`. O [guía
de documentación][inventario] muestra cómo comprobar comportamientos en el
código y en las pruebas y completar los documentos existentes.

## 2. Combinar las preguntas al principio

Antes de crear documentos, [inventarie y lea lo que existe](documentation.md).
Reutilice los caminos y complemente vacíos, sin reemplazar por la plantilla.
Reúna las dudas que alteran objetivo, alcance, dependencias o criterios. Use las
respuestas ya registradas por el usuario o por el proyecto. Elija los documentos
y las herramientas conforme el objetivo de la solicitud.

```text
Use configurar-projeto. Primeiro leia o repositório e reúna as dúvidas.
Neste momento quero apenas preparar os agentes; não crie produto ou aplicação.
```

Cuando el producto empiece, combine los caminos de los documentos en el estado
de configuración. No presuma que todo proyecto utiliza las mismas carpetas de
documentos. El registro es `.pbai4devs/state/configuracao/ESTADO.md`.

## 3. Definir producto y experiencia

[crear-prd][prd] define problema, público, alcance, límites y éxito esperado.
[crear-ux-ui][ux] define jornadas y interfaz. Cuando UX/UI no se aplicará,
registre la justificación y su aprobación; ausencia de archivo no significa
aprobación. Los modelos se rellenarán con respuestas reales.

Cada documento comienza como borrador. Una modificación material exige revisar
su aprobación y el impacto en los documentos dependientes.

## 4. Aprobando el diseño técnico

[crear diseñodoc][design] Utiliza el producto aprobado para definir
arquitectura, tecnología, integraciones, riesgos y alternativas. Esta etapa
registra decisiones; no debe iniciar la aplicación antes de la aprobación del
trabajo necesario.

[administrar-roadmap][roadmap] organiza incrementos, dependencias y releases. No
invente fechas o funcionalidades futuras para llenar la planificación.

## 5. Crear unaspec ejecutable

[crearspec][spec] exige PRD/design aprobados y UX/UI aprobado o justificado.
spec delimita un incremento y vincula sus criterios, como `AC-001`, a las
pruebas planificadas: método, prerrequisito, asertiva y evidencia local.

```text
Use criar-spec para este incremento. Reúna as dúvidas antes de escrever.
Vincule os documentos existentes e defina como provar cada critério de aceite.
```

## 6. Aprobando el plan antes de aplicar

[implementar-spec][implementar] comienza en lectura y planificación: examina la
spec, el código, las dependencias y las dudas restantes. Presenta tareas,
decisiones, riesgos y verificación, aguardando la aprobación necesaria del plan.

Después del plan aprobado, complete la configuración técnica que falta
utilizando las decisiones ya aprobadas. Sólo marque la configuración como
terminada con prueba. Implemente el alcance de la spec; no antecipe recursos de
ciclos futuros.

## 7. Prueba y revisión de la entrega

Use [verificar trabajo][verificar] para ejecutar las pruebas pertinentes. Código
y fixtures de prueba se versionan; informes y capturas se encuentran en
`.agent-tests/<referencia>/<execucao>/`. El kit no cambia el `.gitignore` del
proyecto: añade `/.agent-tests/` a las reglas de ignore antes del primer
commit y confirma con `git check-ignore -v .agent-tests/x`. El aviso
`artifact-unprotected` de `doctor` no bloquea y sigue en la lista mientras
otro artefacto, o una subcarpeta, no tenga regla.

[actualizar-documentacao][documentacao] mantiene los documentos afectados
coherentes. [orden revisar entrega][revisao] reúne criterios, evidencias y
revisión independiente. Su flujo es `prepare` → revisión → `seal` → `check`.
Criterio sin prueba, fallo o revisión pendiente impide concluir la entrega.

## En un proyecto existente

En la carpeta donde está instalado el kit, pregunte por dónde empezar.

```console
npx @pathbit/agentdevkit next --intent run
```

En un monorepo con instalación compartida, empieza por la raíz e indica el
módulo al agente; si el módulo tiene su propio kit, indica su carpeta con
`--target`. La consulta solo lee archivos y muestra hasta seis rutas para
revisar, como READMEs, manifiestos, Compose, Dockerfiles y Makefiles. Un
proyecto con solo Compose o tareas declaradas ya puede recibir la skill
`preparar-dev`. Tú eliges y ejecutas el comando del proyecto.

Lea el README y los archivos indicados, como Compose o Makefile. Si el proyecto
usa un convenio propio, confirme la orden de inicio con el equipo. Pase el
módulo y estos archivos al agente junto con la petición.

```text
Quero rodar o módulo de relatórios. Leia o AGENTS.md e o README.
Mostre o comando de inicialização e como verificar se subiu.
```

Preserve datos, lockfiles, configuraciones y órdenes reales. Para un cambio
funcional, defina el alcance y los criterios de aceptación antes de implementar.

**[ Siguiente paso ]** Consulte `next` y use la skill indicada, preservando las
decisiones existentes. Consulte [recursos](resources.md) Si falta un flujo.

[configurar]: ../../../.pbai4devs/skills/projeto/configurar-projeto/SKILL.md
[preparar]: ../../../.pbai4devs/skills/projeto/preparar-dev/SKILL.md
[prd]: ../../../.pbai4devs/skills/produto/criar-prd/SKILL.md
[ux]: ../../../.pbai4devs/skills/produto/criar-ux-ui/SKILL.md
[design]: ../../../.pbai4devs/skills/produto/criar-design-doc/SKILL.md
[roadmap]: ../../../.pbai4devs/skills/specs/gerenciar-roadmap/SKILL.md
[spec]: ../../../.pbai4devs/skills/specs/criar-spec/SKILL.md
[implementar]: ../../../.pbai4devs/skills/specs/implementar-spec/SKILL.md
[verificar]: ../../../.pbai4devs/skills/projeto/verificar-trabalho/SKILL.md
[documentacao]: ../../../.pbai4devs/skills/projeto/atualizar-documentacao/SKILL.md
[inventario]: documentation.md#documentar-un-sistema-en-uso
[legado]: ../../../.pbai4devs/commands/documentar-legado/COMMAND.md
[revisao]: ../../../.pbai4devs/commands/revisar-entrega/COMMAND.md

[diagnose]: ../../../.pbai4devs/commands/diagnosticar/COMMAND.md
[plan]: ../../../.pbai4devs/commands/planejar-entrega/COMMAND.md
[implement]: ../../../.pbai4devs/commands/implementar-entrega/COMMAND.md
[validar]: ../../../.pbai4devs/commands/validar-entrega/COMMAND.md
[audit]: ../../../.pbai4devs/commands/auditar-seguranca/COMMAND.md
[security]: ../../../.pbai4devs/skills/seguranca/revisar-seguranca/SKILL.md
[sync-command]: ../../../.pbai4devs/commands/sincronizar/COMMAND.md
[verify-agents]: ../../../.pbai4devs/commands/verificar-agentes/COMMAND.md

[reading-pt]: ../../guides/workflow.md
[reading-en]: ../../en/guides/workflow.md
[reading-es]: workflow.md
