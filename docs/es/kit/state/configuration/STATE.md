---
description: Inventario inicial de la configuración de AgentDevKit.
language: es
preparation: done
technical_setup: done
local_environment:
  compose: infra/compose/compose.local.yml
  port: null
  host: null
  tools: .pbai4devs/tools/
documents:
  readme: README.md
  contributing: CONTRIBUTING.md
  changelog: CHANGELOG.md
  security: docs/guides/security.md
  adrs: null
  prd: docs/product/prd.md
  ux_ui: docs/product/ux-ui.md
  design: docs/product/design.md
  roadmap: docs/product/roadmap.md
  releases: null
  specs: docs/specs
  tasks: docs/tasks
---

# Configuración del proyecto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Inventario

El PRD, la experiencia de la CLI y el diseño existente constan como aprobados.
El roadmap y el índice de specs registran el trabajo y sus auditorías. Este
inventario no prueba que cada criterio esté implementado. Una inspección local
con `inspect-project` identificó los documentos existentes; sus resultados deben
registrarse de nuevo como evidencia compartible.

## Preparación y configuración técnica

- La preparación y la configuración técnica se comprobaron en el entorno local
  que se describe abajo. Haberlas completado no certifica que el producto no
  tenga defectos.
- El proyecto es una CLI de Node.js; no se encontró ningún servidor, puerto ni
  servicio persistente. El archivo Compose registrado ejecuta la CLI y termina.
- Los requisitos previos, las herramientas, el build y el flujo básico se
  verificaron en el entorno usado; los límites de plataforma y las pruebas
  pendientes son reales.
- Conciliar los criterios históricos de rollback con la evolución de la
  recuperación antes de considerarla lista para implementar.

## Evidencias locales de preparación

El 15 de noviembre de 2026 el diagnóstico identificó macOS ARM64, Node
`26.13.0`, npm `11.20.0`, Git disponible y Docker/Compose con un daemon
accesible. `setup all` instaló o reutilizó las 11 herramientas compatibles y
confirmó sus versiones; el diagnóstico posterior no informó de herramientas
ausentes. La evidencia local está en
`.agent-tests/preparacao-recuperacao-o83wpC/`.

La prueba del gestor de herramientas superó 115 casos. Las siete pruebas
funcionales de las herramientas de Vercel pasaron con fixtures; no ejecutan
navegador, producto, proxy, TLS ni grabación de vídeo. El informe local está en
`.agent-tests/vercel-labs/smoke-vKkYOM/REPORT.json`.

Seis pruebas estrictas de recuperación fallaron al reproducir la pérdida de los
reemplazos hechos por personas en el instalador y en sync, también después de
una actualización en el instalador. Una séptima encontró llamadas que modifican
datos después del fallo. Estas pruebas reproducen defectos del producto, no la
indisponibilidad de Docker o del runtime. Impiden declarar segura la
recuperación o aprobar un release. El contrato histórico de rollback aún está
por conciliar.

Una fixture con contenido humano sintético confirmó que una copia de seguridad
puede ser visible para Git cuando el proyecto no la ignora; el índice y las
reglas ignore quedaron intactos. Las guías indican ahora que se compruebe la
visibilidad antes de añadir archivos a Git.

Una prueba temporal con Compose ejecutó el paquete candidato local `0.0.30` en
Node 24, sin red, sobre un proyecto sintético ya existente. Las seis operaciones
conservaron los archivos humanos y los archivos de Git vigilados. Esto no prueba
la recuperación concurrente, Windows ni una configuración permanente del
proyecto.

El 15 de noviembre de 2026, antes de la configuración permanente,
`inspect-project --check` informó de que faltaban
`infra/compose/compose.local.yml`, `.dockerignore` y `Makefile`, y devolvió un
contrato incompleto. El inventario de documentos terminó sin avisos ni
truncamiento. El informe local está en
`.agent-tests/revisao-recuperacao-2a5Fou/inventario.json`. La aplicación es una
CLI de ejecución breve, sin servidor ni puerto.

Se añadieron Compose, `.dockerignore` y `Makefile`. El diagnóstico,
`make setup`, `make up` y `make lint` pasaron en macOS; la CLI se ejecutó en el
contenedor Linux Node 24, sin red. El build pasó sobre una copia temporal; se
conservó el artefacto `0.0.30` anterior. La prueba del contexto de Docker
confirmó siete archivos conservados y 37 excluidos en una fixture sintética.
Después de estos ajustes, `inspect-project --check` registró un contrato
estructural completo. Las revisiones encontraron riesgos en el build directo y
en la recuperación; los hallazgos siguen abiertos e impiden declarar completa la
entrega.

Antes de la corrección específica de permisos, `make test` terminó con 658
pruebas superadas, una prueba NTFS omitida y ocho TODOs. La reproducción de los
permisos pasó después de la corrección en macOS y Linux; en aquel momento, siete
TODOs de recuperación no ejecutaban sus fixtures en la suite predeterminada y
fallaban en modo estricto. Hoy hay once casos portables pendientes, tras añadir
la actualización concurrente en sync y la limpieza posterior a la publicación,
además de dos casos de copia de seguridad concurrente, cuatro de metadatos y
seis de protección de archivos en macOS, y tres de xattr en Linux. Las seis
pruebas nuevas verifican el rechazo ante una ACL o un flag de inmutabilidad en
el estado observado; la actualización usa contenido heredado sintético. La suite
predeterminada anterior no prueba la corrección. Los logs están en
`.agent-tests/configuracao-cli-8AkUjb/`.

[reading-en]: ../../../../../.pbai4devs/state/configuration/STATE.md
[reading-pt]: ../../../../pt-BR/kit/state/configuration/STATE.md
[reading-es]: STATE.md
