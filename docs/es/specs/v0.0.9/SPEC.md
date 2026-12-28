---
description: Convivencia con agentes y evolución de la documentación existente.
status: approved
version: 0.0.9
---

# Preservar los agentes y la documentación existentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Instalar y actualizar AgentDevKit en Zod y en proyectos con agentes propios,
preservando configuraciones, archivos, permisos, enlaces y el estado de Git.
Orientar también la evolución de la documentación a partir del inventario y de
la lectura de los materiales existentes, sin reiniciar el proyecto. La petición
actual sustituye el bloqueo conservador documentado en la
[versión anterior](../v0.0.8/SPEC.md).

## Contrato

- Tratar los enlaces simbólicos humanos en las entradas y en los clientes como
  rutas preservadas: no abrirlos, atravesarlos, convertirlos, sobrescribirlos
  ni adoptarlos.
- Preservar los agentes y las skills humanos, incluso con nombres iguales a los
  del kit y durante una ejecución con `--force`. Informar de las rutas
  preservadas.
- Generar las referencias disponibles sin atribuir al kit los archivos
  preservados.
  En Zod, mantener `.codex/skills` y usar además `.agents/skills` para Codex.
- Mantener la validación estricta en las fuentes, el estado, las herramientas,
  Git y las rutas que antes pertenecían al kit. Un enlace no puede ocultar un
  cambio administrado.
- Mantener los mismos contratos en la CLI y en el sincronizador instalado.
- Antes de editar documentos, inventariar y leer los existentes. Reaprovechar
  rutas, secciones y decisiones; las plantillas solo orientan las lagunas.
- Organizar con índices y enlaces, sin borrar, mover ni sustituir documentos.
  En proyectos nuevos, no inventar producto ni aprobación sin respuestas.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | Los enlaces humanos internos, externos y rotos quedan intactos. |
| AC-002 | Las skills, los agentes y las configuraciones preexistentes se preservan. |
| AC-003 | Las rutas administradas rechazan enlaces sin escritura externa. |
| AC-004 | Init, update, doctor y sync son coherentes e idempotentes. |
| AC-005 | Zod, Express y Chi pasan la matriz del paquete, preservando Git. |
| AC-006 | Se verifican las regresiones, la documentación, el CI y el paquete público. |
| AC-007 | El inventario detecta documentación real sin modificar archivos. |
| AC-008 | Las skills exigen lectura y un plan aditivo antes de las plantillas. |
| AC-009 | Los ejercicios documentales preservan el contenido y los archivos ajenos al plan. |
| AC-010 | Un proyecto vacío recibe el kit sin documentos de producto inventados. |

## Validación

Ejecutar las pruebas de regresión de enlaces y colisiones, incluido `--force`,
la sustitución de rutas después del plan y el cambio de selección de los
clientes.
Ejecutar la pipeline completa, la madurez y la matriz OSS con el TGZ candidato;
repetir la matriz con el paquete publicado. Comparar bytes, tipos, modos,
destinos de enlaces, staging y configuración de Git en los clones.
Ejecuta también el inventario instalado y el flujo de documentación en clones
reales: plan por archivo, complemento basado en hechos, índice nuevo y
revisión.
Separa esa prueba de la simple instalación y de las fixtures del harness; no
atribuyas al paquete la generación automática de contenido ni aprobaciones de
producto.

Los clones y las evidencias quedan ignorados en `tmp/` y `.agent-tests/`.
El alcance es el kit y su flujo documental; no afirmar que se ejecutaron las
aplicaciones clonadas.

## Documentación afectada

Actualizar la instalación, la CLI, la recuperación, los recursos, la
sincronización, las pruebas, el changelog y los índices. Preservar las specs
antiguas como historial.

[reading-en]: ../../../specs/v0.0.9/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.9/SPEC.md
[reading-es]: SPEC.md
