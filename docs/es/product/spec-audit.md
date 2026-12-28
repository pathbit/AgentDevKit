---
description: Control de la revisión de las especificaciones y de sus evidencias.
status: in progress
---

# Control de las especificaciones

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Este índice registra el trabajo necesario para conocer el estado de cada
criterio.
**Pendiente** significa que la auditoría individual aún no se ha completado; no
significa que la funcionalidad falte. Las releases, las pruebas antiguas y las
specs aprobadas ayudan a localizar evidencias, pero no sustituyen esa
comprobación.

Para cada spec, revisar sus criterios, asociar pruebas y evidencias a la
versión y al entorno, registrar pendientes o bloqueos y distinguir las
decisiones posteriores que sustituyeron criterios históricos. Los archivos
privados y los resultados locales permanecen fuera de Git; registra una
referencia segura o explica el bloqueo.

| Spec | Tema | Auditoría de los criterios |
| --- | --- | --- |
| [v0.0.1](../specs/v0.0.1/SPEC.md) | Distribución | Pendiente |
| [v0.0.2](../specs/v0.0.2/SPEC.md) | Selección de agentes | Pendiente |
| [v0.0.3](../specs/v0.0.3/SPEC.md) | Fuentes y generación local | Pendiente; revisar la política Git |
| [GitHub Packages](../specs/github-packages/SPEC.md) | Paquete en GitHub | Pendiente |
| [v0.0.4](../specs/v0.0.4/SPEC.md) | Estructura y ejemplos | Pendiente |
| [v0.0.5](../specs/v0.0.5/SPEC.md) | Instalación desde el registry | Pendiente |
| [v0.0.6](../specs/v0.0.6/SPEC.md) | Presentación y licencia | Pendiente |
| [v0.0.7](../specs/v0.0.7/SPEC.md) | Proyectos existentes | Pendiente; revisar la política Git |
| [v0.0.8](../specs/v0.0.8/SPEC.md) | Preservación y validación | Pendiente; revisar la política Git y conciliar rollback y concurrencia |
| [v0.0.9](../specs/v0.0.9/SPEC.md) | Agentes y documentos existentes | Pendiente |
| [Dos registries](../specs/dual-registry/SPEC.md) | Publicación sincronizada | Pendiente |
| [v0.0.10](../specs/v0.0.10/SPEC.md) | Instalación desde los dos registries | Pendiente |
| [Seguridad](../specs/security-ecosystem/SPEC.md) | Ecosistema de seguridad local | Pendiente |
| [Integración aditiva](../specs/additive-integration/SPEC.md) | Integración sin sustitución | Pendiente; revisar la política Git |
| [Proyectos reales](../specs/real-projects/SPEC.md) | Proyectos reales y ejemplos | Pendiente; revisar la política Git |
| [Ignore del proyecto](../specs/project-ignore/SPEC.md) | Ignore de la raíz | Pendiente; revisar la política Git |
| [Desarrollo](../specs/development-ecosystem/SPEC.md) | Ecosistema de desarrollo | Pendiente |
| [CI](../specs/ci-resilience/SPEC.md) | Fiabilidad de la pipeline | Pendiente |
| [Estado](../specs/state-directory/SPEC.md) | Carpeta de estado | Pendiente; revisar la política Git |
| [Sincronización](../specs/safe-synchronization/SPEC.md) | Sincronización segura | Pendiente |
| [Ignore de clientes](../specs/client-ignore/SPEC.md) | Ignores locales | Pendiente; revisar la política Git |
| [Herramienta](../specs/tool-release/SPEC.md) | Herramienta y versiones | Pendiente |
| [Tags](../specs/automatic-release-tags/SPEC.md) | Tags automáticos | Pendiente |
| [Descubrimiento](../specs/discovery-preservation/SPEC.md) | Descubrimiento y preservación | Pendiente |
| [Destinos](../specs/target-paths/SPEC.md) | Destinos de instalación | Pendiente |
| [Orden](../specs/preimplementation-order/SPEC.md) | Orden antes de la implementación | Pendiente |
| [Recuperación conservadora](../specs/conservative-recovery/SPEC.md) | Recuperación tras un fallo | Borrador; decisiones y pruebas pendientes |
| [Registro de recuperación](../specs/recovery-records/SPEC.md) | Registros y transiciones | Revisión por criterio pendiente |
| [Diario en disco](../specs/disk-journal/SPEC.md) | Persistencia y publicación de registros | Revisión por criterio pendiente |
| [Manifiesto de recuperación](../specs/recovery-manifest/SPEC.md) | Integridad del snapshot | Revisión por criterio pendiente |
| [Respaldo privado](../specs/private-backup/SPEC.md) | Protección de las copias locales | Revisión por criterio pendiente |
| [Permisos de temporales](../specs/sync-permissions/SPEC.md) | Metadatos de archivos | Revisión por criterio pendiente |
| [Alcance de reglas Claude](../specs/claude-rule-scope/SPEC.md) | Descubrimiento y reglas heredadas | Revisión por criterio pendiente |
| [Preservación TOML](../specs/toml-preservation/SPEC.md) | Comandos heredados | Revisión por criterio pendiente |
| [Experiencia guiada](../specs/guided-experience/SPEC.md) | Primeros pasos | Publicada en la 0.0.34; revisión por criterio pendiente |
| [Documentación de sistemas heredados](../specs/legacy-documentation/SPEC.md) | Inventario y evidencias | Publicada en la 0.0.35; revisión por criterio pendiente |

Al completar una auditoría, añade una referencia rastreable por criterio, con
estado y evidencia, y actualiza la fila correspondiente. Consulta el
[roadmap](roadmap.md) para ver las prioridades y dependencias.

[reading-en]: ../../product/spec-audit.md
[reading-pt]: ../../pt-BR/product/spec-audit.md
[reading-es]: spec-audit.md
