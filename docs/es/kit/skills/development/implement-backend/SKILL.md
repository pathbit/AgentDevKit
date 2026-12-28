---
name: implement-backend
description: Cambia APIs, servicios o persistencia con pruebas de los contratos y la autorización.
language: es
---

# Implementar backend

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Para una tarea cubierta por una spec, sigue los requisitos previos, el plan y el
control de configuración de
[implement-spec](../../specs/implement-spec/SKILL.md), incluso en correcciones
pequeñas. Para una corrección suelta autorizada, sigue el alcance, las
decisiones y el stack existentes. Usa `prepare-dev` si necesitas preparar el
entorno.

Aclara las lagunas sobre entradas, salidas, datos, compatibilidad y fallos.
Valida las entradas, la autorización por recurso y el aislamiento de datos.
Evalúa la concurrencia, los reintentos, los límites, los timeouts, la migración
y la recuperación según el riesgo. Confirma antes de implementar los límites de
los que depende la seguridad.
Conserva los contratos legítimos y protege los secretos en los logs.

Demuestra los casos normales y negativos con pruebas y, cuando corresponda, con
llamadas reales a la API con datos aislados. Declara las integraciones cubiertas
solo con mocks o aún pendientes. Usa
[verify-work](../../project/verify-work/SKILL.md) para registrar las evidencias
de cada criterio.

[reading-en]: ../../../../../../.pbai4devs/skills/development/implement-backend/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/development/implement-backend/SKILL.md
[reading-es]: SKILL.md
