---
description: Especialistas, colaboración y pruebas para el desarrollo de software.
---

# Ecosistema de desarrollo

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El kit orienta a equipos y agentes en arquitectura, backend, frontend, QA,
seguridad, revisión y rendimiento, sin determinar la tecnología del proyecto.
Los recursos son instrucciones: que existan no ejecuta agentes ni herramientas.

## Criterios de aceptación

- AC-001: Los clientes seleccionados descubren las skills y los perfiles
  especializados, que apuntan a las fuentes compartidas.
- AC-002: El flujo reparte tareas independientes cuando hay subagentes
  permitidos y disponibles, define responsabilidades e integra los resultados.
  Sin delegación o revisión independiente, informa de la limitación.
- AC-003: Las indicaciones seleccionan pruebas reales según el riesgo y el
  criterio, incluidos fallos, accesibilidad y análisis adversarial cuando
  correspondan; distinguen los resultados observados de las verificaciones no
  ejecutadas.
- AC-004: La instalación preserva las configuraciones, el contenido existente,
  el índice Git y el `.gitignore` de la raíz del proyecto.
- AC-005: La documentación y los catálogos explican el uso de los recursos y
  sus límites; se ejecutan las verificaciones de fuentes, integración y
  distribución.
- AC-006: El perfil de revisión de OpenCode V2 deniega edición, shell y
  delegación en el frontmatter generado.

## Verificación

Ejecuta las pruebas de integración y la pipeline local completa. Verifica los
adaptadores generados, la preservación del contenido y el resultado de la
revisión independiente. Registra las pruebas y los pendientes según el gate de
entrega.

[reading-en]: ../../../specs/development-ecosystem/SPEC.md
[reading-pt]: ../../../pt-BR/specs/development-ecosystem/SPEC.md
[reading-es]: SPEC.md
