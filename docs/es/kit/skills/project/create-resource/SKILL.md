---
name: create-resource
description: Deriva las solicitudes de creación y crea documentos, plantillas o recursos nuevos.
language: es
---

# Crear un recurso

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Si la solicitud es de una plantilla, trabaja en `.pbai4devs/templates/` sin
iniciar la definición del producto. Deriva los documentos reales a la skill
correspondiente.
Para los documentos, empieza por el inventario y el plan de
`update-documentation`.

Comprueba si el recurso ya existe y usa la skill específica cuando haya una:
`create-skill`, `create-agent`, `create-command`, `create-rule`,
`create-prd`, `create-ux-ui`, `create-design-doc` o `create-spec`. Respeta sus
requisitos previos.
Para el conocimiento de proveedores, consulta `use-external-skills` y reutiliza
el catálogo seleccionado, dejando las descargas fuera de las instrucciones
versionadas.

Para los demás tipos, aclara la finalidad, la audiencia, la salida y las
preguntas que afectan a las decisiones. Crea solo lo necesario:
`.pbai4devs/<tipo>/<nombre>/<TIPO>.md` para los recursos de agentes;
`.pbai4devs/templates/<nombre>/TEMPLATE.md` para las plantillas; los documentos
reales en el destino acordado, solo cuando empiece el proyecto.
En cada archivo Markdown nuevo, plantillas incluidas, añade un frontmatter YAML
adecuado y un H1. Los scripts y las configuraciones usan su propio formato, y se
organizan por nombre de la misma forma.
Los scripts de apoyo siguen `run-script`: escribe `.mjs` para Node.js 24+,
reutilizando el código común, sin variantes por sistema operativo.
El código de la aplicación sigue `implement-spec`.

Las herramientas usan `.pbai4devs/tools/<nombre>/TOOL.json` y un `SCRIPT.mjs`
ligero que delega en `prepare-tools`. Define la fuente oficial, el método de
descarga, la actualización, las plataformas y el probe; no dupliques el
instalador. Solo se versionan las definiciones, los scripts y las guías; los
paquetes y registros quedan en `.local/`.
Usa `envPaths` solo para los directorios que la aplicación admita, sin cambiar
`HOME`.

Mantén las instrucciones cortas y usa referencias para los detalles opcionales.
Usa `verify-work` para elegir y ejecutar las pruebas aplicables. Sigue las
reglas de estructura y calidad; actualiza los índices si cambia el inventario.
Cuando crees una carpeta de primer nivel en `.pbai4devs`, incluye un README
corto sobre su finalidad, sus elementos y cuándo usarla. Replica en los espejos
solo las skills, agentes, comandos y reglas; las plantillas, los scripts, las
herramientas locales, el estado y las guías permanecen en `.pbai4devs`.
Comprueba que los `.gitignore` locales permitan las fuentes nuevas. Para tipos
nuevos o archivos nativos, actualiza las
[plantillas](../../../templates/gitignore/TEMPLATE.md).
Termina con `sync-agents` y `--check`. Los documentos y los recursos auxiliares
nunca se replican. Informa el archivo y los pendientes.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-resource/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/create-resource/SKILL.md
[reading-es]: SKILL.md
