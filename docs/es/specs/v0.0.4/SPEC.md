---
description: Estructura estándar del repositorio, ejemplos y automatizaciones simples.
status: approved
version: 0.0.4
---

# Estructura estándar y ejemplos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Organizar el repositorio para que una persona pueda localizar el código, probar
los agentes y verificar un cambio con los comandos npm.
Alcance solicitado por el usuario: código y pruebas en la raíz, ejemplos en su
propia carpeta y automatizaciones claras. Aprobación general y ejecución ya
autorizadas.

Dependencias: [v0.0.3](../v0.0.3/SPEC.md) y
[GitHub Packages](../github-packages/SPEC.md). El [PRD](../../product/prd.md),
el [diseño](../../product/design.md) y la [UX](../../product/ux-ui.md) siguen
siendo aplicables.

## Contrato

- El código en `src/`, el launcher en `bin/`, las pruebas en `tests/` y la
  publicación en `scripts/release/`. `.pbai4devs` conserva los recursos
  portables de los agentes.
- `examples/` contiene la guía versionada. El generador produce ocho escenarios
  en `examples/generated/`, con los directorios de los clientes y el informe
  actual.
- La preparación debe funcionar sin carpetas de agentes generadas antes en la
  raíz. Volver a preparar invalida los resultados antiguos con propiedad
  válida.
- No eliminar archivos humanos. Solo las demostraciones generadas identificadas
  pueden salir de la raíz, con respaldo local. Los workflows reales están en
  `.github`.
- Mantener npm/npx, la instalación, la actualización, la elección de clientes y
  la preservación del proyecto consumidor. No copiar el código del kit a la
  aplicación atendida.
- Adaptar el build, las pruebas, el CI y la publicación sin duplicar la matriz.
  Las releases y GitHub Packages usan los mismos bytes aprobados.
- Mantener guías cortas por tarea, sin nuevos frameworks, dependencias ni
  servicios que la CLI no use.

## Criterios de aceptación

| ID | Resultado | Prueba |
| --- | --- | --- |
| AC-001 | Código y pruebas en las carpetas de la raíz. | Inventario e imports. |
| AC-002 | Los comandos npm y el paquete siguen funcionando. | CLI y TGZ real. |
| AC-003 | Ejemplos completos generados desde un origen limpio. | Ocho escenarios. |
| AC-004 | Informes actuales y contenido humano preservado. | Pruebas negativas. |
| AC-005 | La actualización mantiene los proyectos y las versiones anteriores. | Migración real. |
| AC-006 | Las salidas no entran en Git ni en el paquete. | Git e inventario. |
| AC-007 | La publicación preserva la distribución. | Pruebas y Actions. |
| AC-008 | Guías y referencias acompañan la nueva estructura. | Lint y revisión. |

Evidencias en `.agent-tests/standard-layout/`, fuera del versionado. Las
pruebas web/de escritorio no se aplican: esta entrega modifica la CLI, archivos
y automatizaciones.

[Desarrollo](../../maintainers/development.md) · [Specs](../README.md)

[reading-en]: ../../../specs/v0.0.4/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.4/SPEC.md
[reading-es]: SPEC.md
