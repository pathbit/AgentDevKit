---
trigger: always_on
description: Estándares del proyecto para pruebas, evidencias y Markdown.
language: es
---

# Calidad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Versiona el código de prueba y los fixtures en `tests/`; las pruebas de la
infraestructura de agentes están en `.pbai4devs/scripts/<nombre>/tests/`. No
versiones resultados, informes, capturas ni artefactos temporales: usa
`.agent-tests/`, directorios ignorados o una carpeta temporal fuera del
repositorio. Informa las comprobaciones necesarias que no puedas ejecutar.

Usa `verify-work` para probar los cambios. Los cambios web exigen probar el
flujo real en el navegador; en escritorio hay que abrir y probar la aplicación.
Un código revisado, un build o un fixture aislado no sustituyen esta prueba
funcional.

Empieza los archivos Markdown nuevos con un frontmatter YAML adecuado al tipo y
un título H1; conserva los metadatos que exija la herramienta. En los documentos
humanos existentes, mantén el formato y el contenido: no los reformatees solo
para imponer este estándar.

El `.gitignore` de la raíz pertenece al proyecto y el kit no lo cambia. La
[plantilla de gitignore](../../templates/gitignore/TEMPLATE.md) es opcional para
las reglas del proyecto. `.pbai4devs/.gitignore` controla el hub; el generador
protege en el Git local los archivos derivados que quedan fuera de él. Sin Git,
esta protección queda pendiente hasta `git init` y la sincronización; ejecuta
ambos antes de añadir archivos al índice. Usa Git para comprobar tanto los
archivos permitidos como los artefactos ignorados.
Los scripts compartidos deben versionarse; los resultados locales deben
ignorarse.
Ignora el contenido descargado de las herramientas y conserva `TOOL.json`, los
scripts propios de las herramientas y las guías. No ocultes scripts, fixtures ni
plantillas con nombres o extensiones genéricos. Cualquier archivo o carpeta
llamado `.playwright*` se ignora, con mayúsculas o minúsculas, incluido
`.playwright-mcp`.

[reading-en]: ../../../../../.pbai4devs/rules/quality/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/quality/RULE.md
[reading-es]: RULE.md
