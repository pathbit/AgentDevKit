---
description: Comprueba las dependencias contra bases de datos locales de vulnerabilidades.
language: es
---

# Comprobar dependencias

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: el proyecto y sus manifests/lockfiles. Si falta la base de datos de
alguno de los ecosistemas presentes, registra la laguna. Las descargas pedidas
siguen [prepare-security](../prepare-security/COMMAND.md).
Revisa los [requisitos previos de la recopilación](../audit-security/COMMAND.md)
y ejecuta el script sin conexión:

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run --checks dependencies
```

Consulta los códigos de salida y la cobertura en la
[guía del script](../../scripts/audit-security/README.md).
Para el triaje, usa [review-security](../../skills/security/review-security/SKILL.md)
con el informe y el alcance de dependencias.
Sin una base de datos adecuada o un paquete reconocido, no declares aprobadas
las dependencias. El triaje considera la versión, la alcanzabilidad y la
mitigación. No ejecutes `audit fix --force` ni actualices todo automáticamente;
propón la corrección verificable más pequeña.

[reading-en]: ../../../../../.pbai4devs/commands/check-dependencies/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/check-dependencies/COMMAND.md
[reading-es]: COMMAND.md
