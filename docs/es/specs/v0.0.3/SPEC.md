---
description: Fuente única, salidas locales y automatizaciones JavaScript.
status: approved
version: 0.0.3
---

# Fuentes y generación local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Mantener en `.pbai4devs` las fuentes del kit y generar la estructura específica
de cada agente cuando haga falta. Los derivados y las preferencias son locales;
el código, las plantillas, las pruebas y la documentación siguen versionados.
Alcance autorizado en la solicitud actual y vinculado al
[PRD](../../product/prd.md).

## Contrato

- El producto, el launcher, las pruebas y las automatizaciones están en
  `.pbai4devs`.
  Los metadatos npm, la licencia, la documentación y la integración con GitHub
  están en la raíz.
- Configuraciones declarativas y plantillas describen nombres, directorios,
  metadatos y referencias de los clientes.
- La instalación genera solo los clientes elegidos, las entradas y los índices
  locales.
  Las referencias llevan a la fuente compartida, sin symlinks.
- Git ignora las salidas y el estado personal. `.github/workflows`, las issues
  y las configuraciones humanas no se confunden con derivados de los agentes.
- Un `.gitignore` no controla directorios hermanos. El generador aplica
  exclusiones locales de Git; sin repositorio, usa una protección en el
  `.gitignore` de la raíz.
- Migrar archivos ya rastreados exige quitar del índice solo los derivados
  identificados, preservando el contenido en disco.
- Las entradas humanas se preservan. Los bloques antiguos del kit se migran sin
  borrar el contenido humano fuera del bloque; los cambios en conflicto exigen
  revisión.
- El paquete sigue siendo ejecutable con `npx`. El launcher acepta Node 18+ y
  prepara Node 24+ para el núcleo cuando hace falta. No hay bootstrap `.sh` ni
  `.ps1`.
- Sin Node/npm, el agente usa el instalador nativo del sistema; JavaScript no
  puede ejecutarse antes de que exista un runtime.
- El CI separa la verificación completa de las pruebas de portabilidad. La
  release reutiliza el artifact aprobado del mismo commit, sin repetir el
  empaquetado.

## Criterios de aceptación

| ID | Resultado observable | Verificación |
| --- | --- | --- |
| AC-001 | Fuentes en el hub; ningún derivado rastreado. | Git e inventario |
| AC-002 | Las plantillas generan clientes y entradas correctos. | Generación y npx |
| AC-003 | Derivados ignorados en Git, subcarpeta y worktree. | Git real |
| AC-004 | La migración preserva el contenido humano y el disco. | Hashes e índice |
| AC-005 | Automatizaciones en Node, sin scripts de shell propios. | Inventario/runtime |
| AC-006 | npx instala, actualiza y sincroniza el paquete. | Tarball real |
| AC-007 | El CI no duplica la suite completa en la release. | Workflow/artifact |
| AC-008 | Un runtime antiguo se recupera con integridad. | Bootstrap y fallos |
| AC-009 | Guías, pruebas y release reflejan el contrato. | Lint/revisión/CI |

## Pruebas

Ejecuta las pruebas en directorios nuevos, existentes, con y sin Git, en
subcarpetas y worktrees. Verifica los bytes preservados y las rutas ignoradas,
no solo los mensajes.
Prueba la selección individual y `all`, errores de descarga/checksum, un
paquete adulterado, un origen incorrecto del artifact y archivos locales fuera
del paquete.

Los resultados quedan en `.agent-tests/source-only/`; no se incluyen en ningún
commit. El CI debe validar los sistemas admitidos con grupos adecuados, sin
prometer tiempos fijos.
La aprobación exige revisión independiente y evidencias por criterio.

[Todas las specs](../README.md) · [Wiki](../../README.md)

[reading-en]: ../../../specs/v0.0.3/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.3/SPEC.md
[reading-es]: SPEC.md
