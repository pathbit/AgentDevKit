---
description: Plantillas de los archivos de configuración compartidos de la raíz.
language: es
status: template
---

# Configuración de la raíz

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Cópialos solo durante la fase de configuración y conserva las decisiones
existentes:

| Plantilla | Destino | Ajustar cuando |
| --- | --- | --- |
| [EditorConfig][editor] | `.editorconfig` | Cambie el formato. |
| [Atributos de Git][attributes] | `.gitattributes` | Cambie el tratamiento de texto y binarios. |
| [Entorno](../../../../../.pbai4devs/templates/root-config/env.example.template) | `.env.example` | Cambie la configuración. |

Usa la plantilla de [gitignore](../gitignore/TEMPLATE.md) y la de
[entorno local](../local-environment/TEMPLATE.md) para los demás archivos.
Versiona ejemplos sin credenciales; documenta las variables, si son obligatorias
y sus valores predeterminados reales. Comprueba que el setup funciona a partir
del ejemplo.

[editor]: ../../../../../.pbai4devs/templates/root-config/editorconfig.template
[attributes]: ../../../../../.pbai4devs/templates/root-config/gitattributes.template

[reading-en]: ../../../../../.pbai4devs/templates/root-config/TEMPLATE.md
[reading-pt]: ../../../../pt-BR/kit/templates/root-config/TEMPLATE.md
[reading-es]: TEMPLATE.md
