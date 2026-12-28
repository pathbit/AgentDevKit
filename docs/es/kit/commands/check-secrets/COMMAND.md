---
description: Busca indicios de credenciales expuestas con un escáner local.
language: es
---

# Comprobar secretos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: un proyecto autorizado. Revisa los
[requisitos previos de la recopilación](../audit-security/COMMAND.md) y ejecuta
el script sin conexión con las herramientas ya preparadas:

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run --checks secrets
```

Consulta los códigos de salida y la cobertura en la
[guía del script](../../scripts/audit-security/README.md).
Para el triaje, usa [review-security](../../skills/security/review-security/SKILL.md)
con el informe y el alcance de secretos.
Una señal no prueba que la credencial esté activa; no intentes autenticarte con
ella.
No copies en la conversación el valor encontrado. Escala un secreto real a la
persona responsable y usa
[fix-vulnerability](../../skills/security/fix-vulnerability/SKILL.md).
Quitar el texto no revoca el secreto ni borra las copias del historial.

[reading-en]: ../../../../../.pbai4devs/commands/check-secrets/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/check-secrets/COMMAND.md
[reading-es]: COMMAND.md
