---
description: CLI y recursos portables de la primera distribución de AgentDevKit.
status: approved
version: 0.0.1
---

# Distribución v0.0.1

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo y alcance

Distribuir el kit independiente, instalable en proyectos nuevos y existentes,
según el [PRD](../../product/prd.md), la [UX](../../product/ux-ui.md) y el
[diseño](../../product/design.md).
Incluye CLI, recursos, adaptadores, idiomas y pruebas. La publicación depende
de la validación de la entrega; no incluye backend ni interfaz gráfica.

## Criterios de aceptación

| Criterio | Resultado observable |
| --- | --- |
| AC-001 | El tarball contiene CLI/recursos sin resultados, descargas ni secretos. |
| AC-002 | `init` instala en un directorio vacío y ofrece los siguientes pasos. |
| AC-003 | La instalación y la actualización preservan el contenido propio existente. |
| AC-004 | La repetición es idempotente; la simulación no modifica el destino. |
| AC-005 | PT predeterminado, EN/ES y el idioma persistido funcionan con JSON válido. |
| AC-006 | Adaptadores, catálogos y sincronización reflejan el origen único. |
| AC-007 | El proyecto recibe orientación sin que se cree un producto indebidamente. |
| AC-008 | Pasan las pruebas de infraestructura y los escenarios de madurez. |

## Plan de verificación

Evidencias: `.agent-tests/agentdevkit-v0.0.1/<ejecución>/` e informes del CI.
La tabla define las pruebas; los resultados reales quedan en el informe
ignorado de cada ejecución, sin versionar aprobaciones ni salidas de pruebas en
esta spec.

| Criterio | Método | Requiere | Aserción | Evidencia |
| --- | --- | --- | --- | --- |
| AC-001 | pack | Node/npm | Sin extras | pack.json |
| AC-002 | init | Tarball | Recursos/next | empty.json |
| AC-003 | init/update | Centinelas | Hashes iguales | existing.json |
| AC-004 | repetir/simular | Destino | Idempotente | repeat.json |
| AC-005 | PT/EN/ES | Destinos | Idioma/JSON | languages.json |
| AC-006 | sync/check | Fuentes | Índices iguales | sync.log |
| AC-007 | next/doctor | Fases | Acción aplicable | next.json |
| AC-008 | pruebas/matriz | Kit | Casos superados | matrix.json |

Ejecuta `npm test` para la distribución y la CLI; `npm run test:infra` para las
automatizaciones; y el script `test-maturity` para los ocho escenarios. La
distribución usa `npm pack` y npx offline sobre el tarball real. Los centinelas
son archivos del usuario cuyo contenido debe seguir idéntico después de
instalar y actualizar.

## Documentación y autorización

El README en PT/EN/ES, la instalación, el producto y las guías compartidas
acompañan a la CLI.
Alcance autorizado por la solicitud actual de creación de AgentDevKit.
Los criterios que se mantienen exigen una prueba aprobada en la revisión antes
de completar la release.

[Todas las specs](../README.md) · [Wiki](../../README.md)

[reading-en]: ../../../specs/v0.0.1/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.1/SPEC.md
[reading-es]: SPEC.md
