---
name: create-design-doc
description: Define con el usuario la arquitectura y la tecnología del producto y registra la decisión para su aprobación.
language: es
---

# Crear el diseño técnico

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba la preparación y sus evidencias en
`.pbai4devs/state/configuration/STATE.md`. Una instalación actualizada desde una
versión anterior sigue usando `.pbai4devs/state/configuracao/ESTADO.md` cuando
ese archivo existe; nunca crees los dos. Comprueba también que el PRD esté
aprobado y que UX/UI esté aprobado o no aplique con una justificación aprobada.
Si hay lagunas, deriva la primera con `next-steps` antes de escribir.
Usa `update-documentation` para reutilizar lo que existe.

Reúne preguntas sobre arquitectura, tecnología, componentes, integraciones,
datos, requisitos no funcionales, seguridad, pruebas, despliegue, opciones y
riesgos.
Usa `use-external-skills` para las referencias pertinentes. Registra las
decisiones y los pendientes en `documents.design` con la
[plantilla](../../../templates/design/TEMPLATE.md), con enlaces al PRD y a UX/UI.
La instalación del stack queda para la configuración técnica.

Un documento nuevo o con cambios sustanciales queda en `status: draft`.
Resuelve las decisiones esenciales y registra `status: approved` con evidencia
solo tras una aprobación explícita. Conserva las aprobaciones válidas. Evalúa
las specs afectadas y reábrelas solo con un impacto sustancial probado y con
autorización. En caso de duda, registra un pendiente. Actualiza el README, el
roadmap y los ADR pertinentes.

Tras la aprobación, usa `next-steps` para derivar la planificación de los
incrementos antes de las specs. Sigue la regla de calidad. Sincroniza solo si
cambian los recursos de los agentes.

[reading-en]: ../../../../../../.pbai4devs/skills/product/create-design-doc/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/product/create-design-doc/SKILL.md
[reading-es]: SKILL.md
