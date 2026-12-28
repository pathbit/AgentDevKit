---
description: Finalidad y creación de las skills compartidas.
language: es
---

# Skills

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Elige la skill según el resultado que necesites. Cada fuente está en
`<grupo>/<nombre>/SKILL.md`. La [guía compartida](../INSTRUCTIONS.md) muestra el
orden de trabajo, y el catálogo local `../catalog.json` lista todos los
recursos.

| Quiero… | Por dónde empezar |
| --- | --- |
| Saber en qué punto está el proyecto | [next-steps](project/next-steps/SKILL.md) |
| Preparar un producto o configurar la tecnología aprobada | [configure-project](project/configure-project/SKILL.md) |
| Ejecutar o reparar en la máquina un proyecto existente | [prepare-dev](project/prepare-dev/SKILL.md) |
| Definir el producto, la experiencia o la arquitectura | [create-prd](product/create-prd/SKILL.md), [create-ux-ui](product/create-ux-ui/SKILL.md) o [create-design-doc](product/create-design-doc/SKILL.md) |
| Especificar un incremento para su aprobación o entregar un incremento aprobado | [create-spec](specs/create-spec/SKILL.md) o [implement-spec](specs/implement-spec/SKILL.md) |
| Elegir casos de prueba o demostrar un cambio terminado | [plan-qa](quality/plan-qa/SKILL.md) o [verify-work](project/verify-work/SKILL.md) |
| Revisar el diff o investigar una hipótesis concreta de fallo | [review-code](quality/review-code/SKILL.md) o [validate-adversarially](quality/validate-adversarially/SKILL.md) |
| Diagnosticar riesgos de seguridad y priorizar correcciones | [review-security](security/review-security/SKILL.md) |
| Comprobar el acceso, mapear amenazas o corregir un hallazgo | [review-authorization](security/review-authorization/SKILL.md), [model-threats](security/model-threats/SKILL.md) o [fix-vulnerability](security/fix-vulnerability/SKILL.md) |

Para tareas específicas, consulta también las skills de `git` y las de
[backend](development/implement-backend/SKILL.md),
[frontend](development/implement-frontend/SKILL.md),
[arquitectura](architecture/assess-architecture/SKILL.md) y
[rendimiento](quality/assess-performance/SKILL.md).

Usa `create-skill` cuando una tarea recurrente necesite decisiones propias.
Para crear otro tipo de recurso, empieza por `create-resource`. Mantén las
instrucciones esenciales en el archivo y los detalles opcionales en referencias.
Usa `use-external-skills` para referencias seleccionadas y
`update-documentation` para mantener los documentos. Para terminar
implementaciones, usa el comando
[review-delivery](../commands/review-delivery/COMMAND.md).

Las skills de seguridad forman parte de la instalación del kit. Los escáneres
requieren una [preparación explícita](../commands/prepare-security/COMMAND.md).
Cuando cambie el inventario, sincroniza los índices y las referencias locales.

[reading-en]: ../../../../.pbai4devs/skills/README.md
[reading-pt]: ../../../pt-BR/kit/skills/README.md
[reading-es]: README.md
