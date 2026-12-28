---
description: Requisitos de la distribución portable AgentDevKit.
status: approved
version: 0.0.12
---

# PRD de AgentDevKit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Problema y público

Los desarrolladores necesitan reutilizar instrucciones de agentes entre
proyectos y clientes sin copiar procedimientos que divergen, sin perder
configuraciones locales y sin empezar a programar antes de definir el producto.

AgentDevKit sirve a personas y equipos que usan agentes de desarrollo en
proyectos nuevos o existentes. La primera entrega distribuye el kit, ya
extraído del proyecto de origen, como producto independiente.

## Requisitos

| ID | Resultado esperado |
| --- | --- |
| FR-001 | Instalar y actualizar una única fuente `.pbai4devs`. |
| FR-002 | Generar las entradas según el descubrimiento nativo de cada cliente. |
| FR-003 | Preservar el código, los documentos, las configuraciones y los datos existentes. |
| FR-004 | Ofrecer una CLI para Node 24+ con idioma persistente: EN predeterminado en instalaciones nuevas, PT y ES. |
| FR-005 | Indicar estado, pendientes y siguientes pasos en cada resultado. |
| FR-006 | Seguir preparación, producto, diseño, configuración, specs y revisión. |
| FR-007 | Distribuir pruebas y plantillas sin resultados, secretos ni descargas. |
| FR-008 | Validar el paquete local y preparar la release versionada v0.0.1. |
| FR-009 | Seleccionar agentes y crear solo las referencias que necesitan. |
| FR-010 | Reutilizar la selección y cambiarla sin perder archivos propios. |
| FR-011 | Versionar las fuentes; mantener locales las derivaciones y preferencias. |
| FR-012 | Generar layouts nativos a partir de configuraciones y plantillas. |
| FR-013 | Usar JavaScript/Node en las automatizaciones y mantener la distribución vía npx. |
| FR-014 | Reutilizar en la release el paquete verificado, sin duplicar el CI. |
| FR-015 | Publicar en el npm público, instalable vía npx sin autenticación. |
| FR-016 | Organizar código y pruebas en `src/` y `tests/`, en la raíz. |
| FR-017 | Generar ejemplos aislados y accesibles mediante comandos documentados. |
| FR-018 | Publicar en npm la autoría de PathBit, las palabras clave y la licencia MIT. |
| FR-019 | Mostrar un README legible en npm sin modificar el Markdown fuente. |
| FR-020 | Llevar la licencia del kit al hub sin modificar la licencia del proyecto. |
| FR-021 | Inventariar los documentos existentes antes de proponer cambios. |
| FR-022 | Complementar la documentación sin sustituir archivos por plantillas. |
| FR-023 | Probar el flujo documental en proyectos reales y en un proyecto vacío. |
| FR-024 | Incluir procedimientos de seguridad en las instalaciones del kit. |
| FR-025 | Componer entregas con agentes, skills, comandos, scripts y reglas. |
| FR-026 | Auditar en local con herramientas OSS e informes sin secretos. |
| FR-027 | Complementar las instrucciones existentes sin sustituir contenido humano. |

Las ejecuciones repetidas deben ser idempotentes; la CLI ofrece simulación y
JSON. Las instrucciones se mantienen concisas, con los detalles opcionales en
referencias.
En la configuración interactiva, el usuario elige sus agentes. En las
automatizaciones, la opción explícita o la elección guardada orientan al
instalador. En la versión de este PRD, la falta de elección seleccionaba todos
los clientes por compatibilidad. La [guía de instalación][install] documenta
los valores predeterminados actuales y los de migración.

## Límites y éxito

El kit no define el stack de los proyectos, no publica automáticamente, no crea
PRD ni specs sin un descubrimiento previo y no demuestra que el cliente cargue
los archivos solo por generarlos. No copia documentos reales de producto al
proyecto de destino.

La entrega exige pruebas en proyectos vacíos y existentes, preservación de
archivos, actualización, idiomas, catálogos y distribución sin artefactos
locales.
Los criterios de aceptación de la distribución están en la
[spec inicial](../specs/v0.0.1/SPEC.md); la
[spec de selección](../specs/v0.0.2/SPEC.md) detalla la instalación por agente.
La [spec v0.0.6](../specs/v0.0.6/SPEC.md) trata la presentación pública, la
licencia distribuida y la actualización verificada del proyecto de origen.

## Autorización

Alcance autorizado por la solicitud explícita de crear AgentDevKit.
Este estado registra requisitos aceptados; las pruebas y la publicación tienen
su propia validación y esta aprobación no las da por concluidas.

[Wiki](../README.md) · [Diseño](design.md) ·
[Flujo de uso](../guides/workflow.md)

[install]: ../guides/installation.md#opciones-y-verificación

[reading-en]: ../../product/prd.md
[reading-pt]: ../../pt-BR/product/prd.md
[reading-es]: prd.md
