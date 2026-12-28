---
description: Incrementos verificables de AgentDevKit.
---

# Specs

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

- [v0.0.1](v0.0.1/SPEC.md): primera distribución independiente.
- [v0.0.2](v0.0.2/SPEC.md): selección persistente de agentes por proyecto.
- [v0.0.3](v0.0.3/SPEC.md): fuentes, salidas locales y automatizaciones Node.
- [GitHub Packages](github-packages/SPEC.md): paquete npm instalable vía npx.
- [v0.0.4](v0.0.4/SPEC.md): estructura estándar y ejemplos en la raíz.
- [v0.0.5](v0.0.5/SPEC.md): instalación desde el registry en todos los flujos.
- [v0.0.6](v0.0.6/SPEC.md): presentación pública, licencia y actualización
  segura.
- [v0.0.7](v0.0.7/SPEC.md): proyectos reales y protección local de artefactos.
- [v0.0.8](v0.0.8/SPEC.md): preservación, transacciones y validación a fondo.
- [v0.0.9](v0.0.9/SPEC.md): coexistencia y evolución documental sin pérdidas.
- [Dos registries](dual-registry/SPEC.md): versión y bytes iguales en npm y
  GitHub.
- [v0.0.10](v0.0.10/SPEC.md): release con instalación desde los dos registries
  y requisitos previos.
- [Ecosistema de seguridad](security-ecosystem/SPEC.md): flujos y escáneres
  locales.
- [Ecosistema de desarrollo](development-ecosystem/SPEC.md):
  especialistas, colaboración y pruebas.
- [Fiabilidad de la pipeline](ci-resilience/SPEC.md): pruebas y releases.
- [Carpeta de estado](state-directory/SPEC.md): migración segura a `state`.
- [Sincronización segura](safe-synchronization/SPEC.md): preservar los recursos
  propios.
- [Alcance de reglas Claude](claude-rule-scope/SPEC.md): evitar la activación
  global indebida y migrar las referencias con preservación.
- [Integración sin sustitución][additive]: añadidos en archivos existentes.
- [Compatibilidad con proyectos reales][oss]: proyectos públicos y ejemplos
  reproducibles.
- [Ignore del proyecto](project-ignore/SPEC.md): preservar el archivo de la
  raíz.
- [Ignore de clientes](client-ignore/SPEC.md): valor local predeterminado y
  excepciones del proyecto.
- [Sincronización MCP por harness](mcp-harness-sync/SPEC.md): propuesta de
  configuración compartida y proyecciones nativas por cliente.
- [Herramienta y versiones](tool-release/SPEC.md): actualización segura y tags
  de release.
- [Tags automáticos](automatic-release-tags/SPEC.md): publicación tras un CI
  aprobado.
- [Destinos temporales](target-paths/SPEC.md): rutas correctas y enlaces
  seguros.
- [Orden previo a la implementación](preimplementation-order/SPEC.md):
  producto, spec y configuración antes del código.
- [Descubrimiento y preservación](discovery-preservation/SPEC.md): rutas de
  skills, sincronización segura y validación en proyectos reales.
- [Recuperación conservadora](conservative-recovery/SPEC.md): borrador para
  preservar el contenido humano y orientar la recuperación tras fallos.
- [Registro de recuperación](recovery-records/SPEC.md): contrato de los
  registros y pruebas del componente.
- [Diario en disco](disk-journal/SPEC.md): publicación exclusiva de registros.
  La integración en el instalador y en el sync está en el changelog de la
  0.0.31.
- [Manifiesto de recuperación](recovery-manifest/SPEC.md): copias privadas
  verificables del snapshot indicado al mecanismo de recuperación.
- [Permisos de temporales](sync-permissions/SPEC.md): protección del modo de
  los archivos existentes durante la sincronización.
- [Respaldo privado](private-backup/SPEC.md): aislamiento de la carpeta de
  copias del instalador, con límites explícitos por plataforma.
- [Preservación TOML](toml-preservation/SPEC.md): borrador histórico con
  pruebas de edición y retirada selectiva en instalaciones heredadas.
- [Experiencia guiada](guided-experience/SPEC.md): primer uso y siguientes
  pasos según el estado del proyecto.
- [Documentación de sistemas heredados](legacy-documentation/SPEC.md):
  inventario, documentación por módulo y evidencias en el código y en las
  pruebas.

Cada incremento vincula requisitos, criterios, pruebas y evidencias locales.
El [roadmap](../product/roadmap.md) distingue las releases publicadas del
trabajo pendiente. Las specs registran el contrato de su momento, incluidos los
valores predeterminados históricos de selección de clientes y de exclusión en
Git. Las guías de [instalación](../guides/installation.md) y
[CLI](../guides/cli.md) documentan el comportamiento actual. El
[control de specs](../product/spec-audit.md) registra los criterios cuya
revisión y validación están pendientes.

Estos son los incrementos del propio AgentDevKit. Para crear una spec de tu
proyecto, sigue el [flujo](../guides/workflow.md) y usa las
[plantillas compartidas](../../../.pbai4devs/templates/README.md).

[Wiki](../README.md) · [Roadmap](../product/roadmap.md)

[additive]: additive-integration/SPEC.md
[oss]: real-projects/SPEC.md

[reading-en]: ../../specs/README.md
[reading-pt]: ../../pt-BR/specs/README.md
[reading-es]: README.md
