---
description: Plantillas para cada fase y mantenimiento de los documentos del proyecto.
language: es
---

# Plantillas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Orden: preparación → PRD → UX/UI → diseño → roadmap → spec y plan aprobados →
configuración técnica → implementación y revisión → release.
Usa las skills correspondientes para reunir respuestas y completar las
plantillas.
Los archivos de esta carpeta son puntos de partida, no documentos aprobados. No
crees `docs/` mientras el usuario solo esté preparando la estructura de agentes.

| Plantilla | Empezar en | Actualizar cuando |
| --- | --- | --- |
| [README raíz][readme] | Preparación | Cambien la fase, el uso o las capacidades. |
| [README de carpeta][folder] | Creación de la carpeta | Cambien la finalidad o los puntos de entrada. |
| [AGENTS][agents], [CLAUDE][claude] cuando esté seleccionado | Preparación | Cambien la estructura o el cliente. |
| [Archivos de entrada raíz][entrypoints] | Instalación | Cambie el cliente. |
| [Configuración][config] | Preparación | Se definan el producto y el stack. |
| [Archivos raíz][root] | Configuración | Cambien los contratos. |
| [Gitignore][ignore] | Preparación | Cambien los artefactos ignorados. |
| [PRD][prd] | Producto | Cambien el alcance o los criterios de éxito. |
| [UX/UI][ux], [diseño][design] | Después del PRD, en orden de trabajo | Cambien la arquitectura o los recorridos. |
| [Roadmap][roadmap] | Después del diseño | Cambien los incrementos o las prioridades. |
| [ADR][adr] | Diseño | Se acepte o se sustituya una decisión estructural. |
| [Entorno local][environment] | Configuración | Cambien el stack o la preparación. |
| [Levantamiento del sistema heredado][survey] | Al documentar un sistema en uso | Aparezcan nuevas evidencias o preguntas. |
| [Contribución][contributing] | Configuración | Cambie el flujo de desarrollo. |
| [Spec][spec], [plan][plan] | Planificación de la entrega | Cambien el alcance, la ejecución o los criterios. |
| [Tareas][tasks] | Implementación aprobada | Cambien la ejecución o las pruebas. |
| [Revisión de entrega][review] | Implementación | Antes de commit/merge. |
| [Release][release], [CHANGELOG][changelog] | Primera entrega | Se publique. |
| [SECURITY][security] | Soporte público | Cambien la política o el soporte. |
| [Revisión de seguridad][security-review] | Análisis autorizado | Cambien las amenazas y las pruebas. |
| [Comando][command] | Recurso de agente | Cambien la entrada o el flujo. |

Primero, inventaría y lee los documentos existentes con `update-documentation`.
Usa las plantillas como una lista de vacíos. Copia solo los artefactos
aplicables que aún falten; nunca reemplaces documentos existentes. Quita los
placeholders y confirma los datos en los archivos nuevos; conserva nombres,
formatos, secciones y decisiones anteriores.
El README acompaña el proyecto desde la preparación; los documentos de producto
aparecen después del descubrimiento. La seguridad depende de que el soporte y un
canal estén realmente definidos.

Los criterios de las specs usan ID AC-001. El código de las pruebas se
versiona; los resultados quedan en `.agent-tests/<referencia>/<ejecucion>/`. El
único informe de revisión es el JSON que genera el script; la plantilla explica
el contrato sin duplicarlo en Markdown. La línea base y el sello son metadatos
generados que detectan cambios posteriores. Las plantillas, los archivos de
configuración y los informes no se reflejan en las carpetas de los agentes.

[readme]: project-readme/TEMPLATE.md
[folder]: folder-readme/TEMPLATE.md
[agents]: agent-instructions/TEMPLATE.md
[claude]: claude/TEMPLATE.md
[entrypoints]: entrypoints/
[config]: configuration/TEMPLATE.md
[root]: root-config/TEMPLATE.md
[ignore]: gitignore/TEMPLATE.md
[prd]: prd/TEMPLATE.md
[roadmap]: roadmap/TEMPLATE.md
[ux]: ux-ui/TEMPLATE.md
[design]: design/TEMPLATE.md
[adr]: adr/TEMPLATE.md
[environment]: local-environment/TEMPLATE.md
[survey]: legacy-survey/TEMPLATE.md
[contributing]: contributing/TEMPLATE.md
[spec]: spec/TEMPLATE.md
[plan]: implementation-plan/TEMPLATE.md
[tasks]: tasks/TEMPLATE.md
[review]: delivery-review/TEMPLATE.md
[release]: release/TEMPLATE.md
[changelog]: changelog/TEMPLATE.md
[security]: security/TEMPLATE.md
[security-review]: security-review/TEMPLATE.md
[command]: command/TEMPLATE.md

[reading-en]: ../../../../.pbai4devs/templates/README.md
[reading-pt]: ../../../pt-BR/kit/templates/README.md
[reading-es]: README.md
