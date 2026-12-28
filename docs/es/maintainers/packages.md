---
description: Publicación sincronizada de AgentDevKit en npm y GitHub Packages.
---

# El paquete en los dos registries

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

AgentDevKit es un único paquete: [`@pathbit/agentdevkit`][package]. Contiene la
CLI y los recursos compartidos; la instalación prepara en el proyecto las
referencias de los agentes elegidos.

Cada versión usa el mismo TGZ en los dos destinos, con el mismo número y
checksum.

| Destino | Visibilidad | Instalación |
| --- | --- | --- |
| [npm público][package] | Pública | `npx`, sin login; opción predeterminada. |
| [GitHub Packages][github] | Pública | Exige autenticación de GitHub. |

En GitHub Packages, público significa que el paquete es visible para todos;
el registry npm de GitHub exige token también para descargar paquetes públicos.
Consulta la [autenticación oficial][github-auth] si eliges ese destino.

Los metadatos identifican a PathBit como autor, las palabras clave del kit y la
licencia MIT. El paquete no incluye `docs/`: sus READMEs y su `CONTRIBUTING.md`
se generan sin frontmatter y con enlaces absolutos de GitHub; la fuente
versionada conserva el YAML. El `LICENSE` canónico acompaña al paquete y
se instala en `.pbai4devs/LICENSE`, sin modificar la licencia del proyecto de
destino. Las herramientas de terceros descargadas aparte mantienen sus propias
licencias y no forman parte del TGZ de AgentDevKit.

## Instalar desde GitHub Packages

El npm público es la vía predeterminada y no requiere login; consulta la
[instalación](../guides/installation.md). GitHub Packages entrega el mismo TGZ,
pero exige autenticación para descargar. Crea un
[personal access token clásico][tokens] con `read:packages` y autentícate una
vez en tu equipo:

```console
npm login --registry=https://npm.pkg.github.com --auth-type=legacy --scope=
```

Indica tu usuario de GitHub y usa el token en el campo de la contraseña. npm
guarda la credencial en el archivo de tu usuario, vinculada al host de GitHub.
`--scope=` evita crear un mapeo permanente del ámbito; nunca pongas
el token en comandos compartidos ni en el repositorio.

Después instala con npx:

```console
npx --registry=https://npm.pkg.github.com @pathbit/agentdevkit init
```

Las opciones de npx, como `--registry`, van **antes** del nombre del paquete,
también en `update`, `doctor` y `sync --check`. Un `@pathbit:registry` ya
configurado puede prevalecer sobre esa opción; consulta el
[diagnóstico de registry][fix].
Para repetir una instalación, fija la versión después del nombre del paquete.
Para consultar las versiones publicadas:

```console
npm view @pathbit/agentdevkit versions --json
```

## Publicar desde Actions

La publicación usa en los dos registries el mismo TGZ aprobado por el CI. El
workflow comprueba versión, origen e integridad; una versión existente solo se
acepta cuando contiene los mismos bytes. No vuelvas a empaquetar ni sustituyas
una versión publicada.

El [Trusted Publisher de npm][trusted-publishing] permite publicar mediante
OIDC y generar la procedencia automáticamente. Registra `pathbit/AgentDevKit`
con el workflow `release.yml`, deja el entorno en blanco y activa
**Allow npm publish**.

En GitHub, define la variable del repositorio `NPMJS_AUTH_MODE=oidc` después
de registrar la relación en npm. Sin la variable, el flujo usa `NPMJS_TOKEN`
cuando está disponible. La publicación OIDC usa `id-token: write`, npm 11.5.1+
y Node.js 22.14+. El runner usa Node.js 24.

GitHub Packages usa `GITHUB_TOKEN` con `packages: write`. El job de npm
verifica la descarga pública sin credenciales.

De forma predeterminada, un tag publica en los dos destinos. Para completar
GitHub Packages con un tag existente, sustituye `vX.Y.Z` por el tag deseado:

```console
gh workflow run Release -f tag=vX.Y.Z -F package_only=true -f registry=github
```

Si el artefacto expiró, vuelve a ejecutar el CI del push a la rama principal
para el commit exacto al que apunta el tag.
`registry` acepta `both`, `npm` o `github`. `package_only` impide modificar la
release existente; cada registry rechaza las versiones con bytes distintos y
omite la publicación si la misma versión ya es correcta.

Después del envío a npm, el job consulta el nombre y la versión publicados y
descarga el tarball sin credenciales, con una caché inicialmente vacía. Coteja
el SHA-256 de los bytes descargados con el artefacto aprobado y reutiliza la
caché aislada para ejecutar `--version`, `init`, `doctor` y `sync --check`
offline a partir del tarball verificado. La resolución por nombre y la
ejecución son pruebas separadas.
El job confirma que `latest` apunta a la versión publicada o a una estable
posterior. Una versión anterior a `latest` solo se puede verificar si ya existe
con los mismos bytes.
Si el registry todavía no ofrece el paquete, espera a la verificación sin
volver a publicar automáticamente la misma versión. Durante la propagación,
`E404` y `ETARGET` en la descarga del tarball se reintentan dentro de la misma
ventana limitada.

GitHub Packages verifica los mismos comandos con autenticación. Los metadatos
deben indicar visibilidad pública y asociación con el repositorio correcto.
Un fallo parcial permite repetir solo el destino pendiente con el artefacto
original; nunca vuelvas a crear una versión publicada con otro contenido.

[Wiki](../README.md) · [Mantenimiento](maintenance.md) ·
[Instalación](../guides/installation.md)

[trusted-publishing]: https://docs.npmjs.com/trusted-publishers/
[package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[github]: https://github.com/pathbit/AgentDevKit/pkgs/npm/agentdevkit
[github-auth]: https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry
[fix]: ../guides/troubleshooting.md#fallos-de-descarga-plataforma-o-herramienta
[tokens]: https://github.com/settings/tokens

[reading-en]: ../../maintainers/packages.md
[reading-pt]: ../../pt-BR/maintainers/packages.md
[reading-es]: packages.md
