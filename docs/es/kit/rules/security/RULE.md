---
trigger: always_on
description: Preserva los controles de acceso, datos y entradas durante los cambios.
language: es
---

# Seguridad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Cuando toques autenticación, permisos, datos, entradas o dependencias, usa
[review-security](../../skills/security/review-security/SKILL.md).
Las decisiones de acceso pertenecen al servidor y al recurso, no solo a la
interfaz. Revisa las RLS/policies en PostgreSQL y las Security Rules en
Firebase, según el stack.

Valida las entradas, usa consultas parametrizadas y codifica la salida según su
contexto. Las subidas de archivos y los límites contra abusos necesitan reglas
propias. No trates toda clave pública como un secreto ni expongas credenciales
reales en código, bundles, logs o pruebas.

Los escáneres muestran señales; no sustituyen el análisis ni las pruebas de
autorización. No suprimas hallazgos sin triaje, no desactives controles para que
pasen las pruebas y no afirmes que hay seguridad en un escenario que no se
ejecutó.

[reading-en]: ../../../../../.pbai4devs/rules/security/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/security/RULE.md
[reading-es]: RULE.md
