---
description: Cómo informar de problemas y proponer mejoras para AgentDevKit.
---

# Participar en la evolución

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Usa las [issues de AgentDevKit][issues] para informar de problemas y sugerir
mejoras. Busca informes similares antes de abrir uno nuevo. Una reacción o un
ejemplo reproducible en la issue existente ayuda a reunir el contexto.

## Informar de un problema

Elige [Informar de un problema][bug]. El formulario pide la versión del kit, el
sistema, el agente o editor, el comando o la acción, los pasos, el resultado
esperado y el observado. Los logs son opcionales: incluye solo el fragmento
necesario y elimina los datos privados.

Si no sabes algún dato, explícalo. Un ejemplo pequeño que reproduce el
problema suele ser más útil que un repositorio entero.

## Proponer una mejora

Elige [Sugerir una mejora][feature] y describe el problema antes que la
solución. Indica quién se beneficia, un ejemplo de uso y cómo reconocer el
resultado. El formulario también admite mejoras de la documentación.

Los agentes no ejecutan las issues automáticamente. Una propuesta necesita
triaje y definición del alcance antes de convertirse en implementación o
release. No se promete ningún plazo de atención.

## Hacer seguimiento y contribuir

Los labels `bug`, `enhancement` y `documentation` ayudan a clasificar el tema.
Los mantenedores pueden pedir información, agrupar duplicados y vincular el
cambio a un PR. Consulta el [roadmap](../product/roadmap.md) para ver el
alcance registrado.

Para contribuir con código o documentos, sigue [Contribuir][contrib]. La
plantilla de PR pide el problema, el cambio y la verificación. Tras la
revisión, los cambios pasan por el CI; la publicación sigue el
[flujo de releases](maintenance.md).

Las issues y los adjuntos de un repositorio público son públicos. No envíes
tokens, contraseñas, datos personales ni accesos a servicios. Los resultados de
las pruebas locales siguen fuera de Git, según la
[guía de herramientas](../guides/tools-and-testing.md).

[Wiki](../README.md) · [Solución de problemas](../guides/troubleshooting.md)

[issues]: https://github.com/pathbit/AgentDevKit/issues
[bug]: https://github.com/pathbit/AgentDevKit/issues/new?template=bug_report.yml
[feature]: https://github.com/pathbit/AgentDevKit/issues/new?template=feature_request.yml
[contrib]: ../CONTRIBUTING.md

[reading-en]: ../../maintainers/community.md
[reading-pt]: ../../pt-BR/maintainers/community.md
[reading-es]: community.md
