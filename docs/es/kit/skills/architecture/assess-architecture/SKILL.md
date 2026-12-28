---
name: assess-architecture
description: Evalúa y orienta decisiones de arquitectura según los requisitos y restricciones del software.
language: es
---

# Evaluar la arquitectura

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Examina el producto, los flujos, el diseño y el sistema existente. Reúne las
preguntas que cambiarían decisiones; cuando falte una definición, deriva al
[diseño técnico](../../product/create-design-doc/SKILL.md). No impongas un
stack.

Identifica componentes, responsabilidades, contratos, datos y fronteras de
confianza. Evalúa la operación, la evolución, los fallos, la seguridad, el
rendimiento y los costos según el contexto. Compara alternativas y
consecuencias; registra decisiones, trade-offs y migración cuando sea necesario.
Usa diagramas solo cuando aclaren algo.
No atribuyas un comportamiento a todo el sistema por haber leído un componente;
registra las condiciones y las partes de cada solución aún sin verificar.
Para la durabilidad y la idempotencia, comprueba el mecanismo, la atomicidad y
los efectos; no trates una clave o un tipo de almacenamiento como garantía por
sí solos.

Pon a prueba el acoplamiento, la pérdida de datos, las dependencias y los fallos
simultáneos con escenarios concretos. Delega un análisis independiente cuando
esté disponible y permitido. Entrega la decisión propuesta, las evidencias, los
riesgos y las comprobaciones abiertas; no presentes hipótesis como hechos.
Consulta [C4](https://c4model.com/diagrams) cuando un diagrama ayude.

[reading-en]: ../../../../../../.pbai4devs/skills/architecture/assess-architecture/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/architecture/assess-architecture/SKILL.md
[reading-es]: SKILL.md
