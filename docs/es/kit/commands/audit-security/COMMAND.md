---
description: Ejecuta escáneres sin conexión y envía sus señales a un triaje contextual.
language: es
---

# Auditar seguridad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: proyecto objetivo, alcance y un informe existente, si lo hay. Por
defecto, usa el proyecto actual y las tres comprobaciones. Reutiliza un informe
si cubre el mismo estado, alcance y comprobaciones. La recopilación requiere
Node.js 24+, un repositorio Git y `.agent-tests/security/` ignorada y fuera del
índice. Revisa los
[requisitos previos del script local](../../scripts/audit-security/README.md)
antes de ejecutarlo:

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run --checks secrets,dependencies,sast
```

Añade `--target` solo para una ruta autorizada dentro del proyecto.
Lee el estado de cada comprobación, incluso con código de salida `0` (sin
hallazgos) o `1` (con hallazgos). El código de salida `2` significa una
ejecución no válida o cobertura incompleta. Una herramienta o base de datos
ausente pasa a ser un pendiente. Las descargas, cuando se pidan, usan el comando
aparte [prepare-security](../prepare-security/COMMAND.md).

Salida: un informe sin valores secretos en
`.agent-tests/security/<ejecucion>/report.json`. Invoca al
[auditor](../../agents/security-auditor/AGENT.md) con el alcance, el resultado
de la recopilación y la ruta del informe, si se generó. El auditor aplica
[review-security](../../skills/security/review-security/SKILL.md), reutiliza la
evidencia recibida y devuelve el diagnóstico y la cobertura pendiente. Si falta
el perfil, el agente principal lee la skill y hace el triaje dentro del alcance
autorizado.

[reading-en]: ../../../../../.pbai4devs/commands/audit-security/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/audit-security/COMMAND.md
[reading-es]: COMMAND.md
