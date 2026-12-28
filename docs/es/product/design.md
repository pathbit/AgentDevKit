---
description: Fuentes, generación local y arquitectura de AgentDevKit.
status: approved
---

# Diseño técnico

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El repositorio contiene el generador. La instalación produce la estructura que
usan los agentes en otro proyecto. El [PRD](prd.md) y las
[specs](../specs/README.md) definen los contratos de cada entrega.

## Fuentes en el repositorio

```text
AgentDevKit/
├── src/              CLI e instalación
├── bin/              entrada del paquete npx
├── tests/            pruebas del producto
├── scripts/release/  CI, empaquetado y publicación
├── examples/         guía de ejemplos
├── docs/             guías y decisiones del producto
└── .pbai4devs/        skills, reglas, plantillas y herramientas compartidas
```

Los metadatos npm, la licencia, la documentación y los workflows de GitHub
están en sus ubicaciones estándar. Las carpetas nativas de los clientes, los
índices y el estado local no forman parte de la fuente versionada.

`npm run examples` genera los árboles de demostración en una carpeta temporal
fuera de Git, que el comando indica.
Contienen `.claude`, `.codex` y los demás clientes, sin mezclar ejemplos con la
configuración activa de la raíz. `npm run test:examples` ejecuta los
escenarios.
La [guía de desarrollo](../maintainers/development.md) reúne los comandos del
proyecto.

## Resultado instalado

`.pbai4devs` recibe los recursos compartidos, sin copiar el núcleo del
generador, las automatizaciones de release ni las pruebas exclusivas del
producto. Los layouts de los clientes salen de la
[configuración declarativa][clients]. Los archivos nativos son pequeñas
referencias al hub, sin symlinks.

El `LICENSE` de la raíz del paquete es la fuente canónica de la licencia MIT
del kit. `init` y `update` copian sus bytes a `.pbai4devs/LICENSE`; la licencia
de la raíz del proyecto de destino permanece intacta. Los cambios en la
licencia administrada siguen la misma protección de conflictos y respaldo que
los demás archivos del hub.

La elección guardada determina las derivaciones. Las actualizaciones y
sincronizaciones no reactivan los clientes desmarcados. En una instalación
nueva, `none` deja solo los recursos compartidos, incluido `AGENTS.md`. El
manifiesto generado tiene únicamente la cabecera. `all` conserva la intención
de usar todos; los estados antiguos sin selección registrada mantienen ese
comportamiento.

## Instalación y propiedad

El instalador arma un plan, comprueba hashes y rutas, presenta los conflictos y
aplica los cambios con respaldo local. `--dry-run` no modifica archivos ni el
índice.

Las entradas humanas reciben referencias en un bloque delimitado del kit. El
texto exterior, el frontmatter y el nombre existente se conservan; solo se
registra el hash del bloque. Los cambios fuera del bloque siguen permitidos;
los cambios dentro del bloque exigen revisión y no autorizan a sobrescribir el
archivo con `--force`.
Los archivos nuevos y generados por completo siguen siendo propiedad íntegra
del kit.
El lector del TOML heredado reconoce en la migración la contribución
administrada en `prompt`. Desde `0.0.36`, el kit desactiva la creación y la
renovación en `.gemini/`. `GEMINI.md` sigue como entrada de Antigravity. Las
configuraciones nativas permanecen bajo control humano.
Git nunca permite ignorar solo un fragmento de un archivo. Consulta la
[spec de integración][additive].

El kit conserva la configuración de Git, los ignores existentes y el índice.
Los archivos locales pueden aparecer en el status; el diagnóstico informa de
esa visibilidad y de posibles archivos privados expuestos. El equipo decide las
reglas del proyecto.

El estado registra la versión, la elección y la propiedad local. Los índices y
el manifiesto se pueden reconstruir. Las descargas, las credenciales y los
informes quedan fuera del paquete; comprueba los ignores del proyecto antes de
preparar cambios en Git.

El catálogo de plugins usa las definiciones de herramientas y skills externas.
`plugins list` y `plugins info` consultan el paquete antes del `init` y el
catálogo local después de la instalación. `plugins install` y `plugins check`
remiten la operación al gestor correspondiente.
[Plugins y créditos](../guides/plugins.md)

## Inventario y evolución documental

El inspector incluye metadatos de documentación en el JSON: rutas, tipo, papel
probable, origen de la indicación, tamaño y hash cuando cabe en los límites.
No escribe archivos, no emite contenido y no lee destinos simbólicos.
Los límites y avisos impiden interpretar una búsqueda parcial como ausencia de
documentación.

`document` usa esa inspección para preparar un borrador de inventario en
Markdown o JSON. `next --intent document` orienta el flujo de lectura del
agente a partir del estado del proyecto.
[Comandos de la CLI](../guides/cli.md)

La skill `update-documentation` usa ese inventario antes que las plantillas.
El agente lee el material, propone acciones por archivo y aplica los
complementos autorizados. La organización usa índices y enlaces, y conserva
rutas y contenido. El producto y las aprobaciones dependen de las decisiones
reales del usuario.

## Runtime

El launcher acepta Node 18+ y prepara Node 24+ antes de cargar el núcleo.
El bootstrap usa JavaScript, descarga oficial, SHA-256 y extracción con `tar`
con argumentos separados, sin shell. Los fallos conservan el runtime anterior.
Sin Node, el agente usa primero el instalador nativo del sistema operativo.

## Verificación y publicación

El CI separa la suite completa de las pruebas de portabilidad. La publicación
usa un artifact aprobado del mismo commit y verifica versión, origen y
checksum. No se vuelve a empaquetar entre la prueba y la publicación.

Antes de empaquetar, la etapa de distribución deriva el README público de la
fuente: quita el frontmatter YAML y convierte los enlaces locales en URL
absolutas de GitHub. El README versionado mantiene su YAML y sus enlaces de
trabajo. El paquete identifica a PathBit como autor, incluye palabras clave y
declara MIT.

El npm público recibe el mismo tarball de la release, como
`@pathbit/agentdevkit`. El workflow prioriza el secret `NPMJS_TOKEN` del
repositorio, recibido mediante la variable interna `NPM_TOKEN`; sin token, usa
OIDC. Confirma la integridad de la versión en el registry y prueba `--version`,
`init`, `doctor` y `sync --check` vía `npm exec`, en un proyecto temporal con
caché nueva.
Los comandos que sugieren la CLI y las notas usan el nombre y la versión del
paquete. El modo manual de paquete permite publicar un tag existente sin
modificar su release. La instalación en el proyecto de destino se valida sin
token ni configuración de autenticación, según
[paquete npm](../maintainers/packages.md).

Las pruebas demuestran los archivos y las operaciones ejecutadas. La carga en
una aplicación concreta depende de las capacidades de ese cliente; generar una
referencia no demuestra que la skill se ejecute.

[Wiki](../README.md) · [Mantenimiento](../maintainers/maintenance.md) ·
[Recursos](../guides/resources.md)

[clients]: ../../../.pbai4devs/templates/clients/ADAPTERS.json
[additive]: ../specs/additive-integration/SPEC.md

[reading-en]: ../../product/design.md
[reading-pt]: ../../pt-BR/product/design.md
[reading-es]: design.md
