---
description: Verificación de los recursos compartidos y de sus referencias.
language: es
---

# Comprobar recursos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

```sh
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
node .pbai4devs/scripts/check-resources/SCRIPT.mjs --source-only
```

Requiere Node 24+. Comprueba los espejos, front matter/H1, los enlaces locales
y las guías de herramientas. El README de la raíz puede prescindir de front
matter. Ignora los paquetes descargados y los resultados temporales, incluidos
los de Playwright, sin distinguir entre mayúsculas y minúsculas.
Las fixtures comunes se siguen comprobando.
Incluye el Markdown de la raíz, de `docs/`, `src/`, `bin/`, `tests/`,
`scripts/`, `examples/` y de las plantillas de contribución de GitHub. Excluye
`examples/generated/`.
Esta recopilación usa solo el directorio indicado, sin buscar otro repositorio
Git. Usa el lint de Markdown local cuando está instalado e informa cuando falta.
No instala ni sincroniza recursos.
Las pruebas y las fixtures están versionadas; los archivos temporales quedan en
`.agent-tests/`.

La comprobación de espejos tiene un límite de 60 s. En una máquina lenta u
ocupada, auméntalo con `AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS` (milisegundos).

`--source-only` valida las fuentes sin exigir catálogos, manifiesto ni clientes
generados. Las referencias a índices derivados se comprueban con el catálogo en
memoria; los enlaces a fuentes que no existen siguen siendo errores.
Cuando el checkout tiene `docs/maintainers/languages.md`, exige además las
versiones en portugués de Brasil y en español de todos los documentos fuera de
`.pbai4devs/`.

[reading-en]: ../../../../../.pbai4devs/scripts/check-resources/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/check-resources/README.md
[reading-es]: README.md
