---
description: >-
  Empaquetado, verificaciones del CI y publicación del artefacto aprobado.
---

# Release

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

`assets.mjs` genera el tarball, el checksum, las notas y el manifiesto en
`.agent-tests/release/<versión>/`. Requiere Node.js 24+ y npm.
Las notas incluyen comandos npx versionados para npm y GitHub Packages, la
autenticación por host y enlaces a la instalación y a los requisitos previos.

`docs.mjs` se ejecuta en `npm run check` y comprueba las anclas de los enlaces
locales y la estructura de las traducciones, según los
[idiomas de la documentación](../../docs/es/maintainers/languages.md).

`pipeline.mjs <perfil>` ejecuta un perfil cada vez:

| Perfil | Qué verifica |
| --- | --- |
| `full` | Producto, infraestructura, Markdown y pruebas de Linux. Prepara la CLI `skills` para probar la integración local. Cuando hay que generar el paquete, prueba el archivo exacto una vez. |
| `check` | Archivos versionados, recursos, documentación e idioma. |
| `smoke` | Compatibilidad de la CLI en Linux con Node 26 en el CI. |
| `native-windows` | Instalación sin conexión, CRLF, permisos y flujos de NTFS, copias de seguridad y alias 8.3. |
| `native-macos` | Instalación sin conexión, alias del sistema, ACL, atributos extendidos, recuperación y reglas de Claude. |
| `native-macos-metadata` | Doce pruebas obligatorias de metadatos incluidas en `native-macos`. |
| `portable` | Todos los grupos opcionales de portabilidad en local. |
| `portable-<grupo>` | Un grupo local de `portableProfiles` o `portableSyncProfiles` en `pipeline.mjs`. |

El CI ejecuta `full` una vez en Linux con Node 24. Cada perfil nativo se ejecuta
en una tarea con Node 24 e incluye `infrastructure.mjs --native`. El informe de
infraestructura registra como parciales las pruebas exclusivas de otro sistema.
Solo se aceptan las exclusiones de plataforma previstas. Los fallos en las
pruebas o la falta de herramientas bloquean la verificación.

Cada tarea de verificación dispone de 60 minutos. Cada proceso de prueba
dispone de hasta 50 minutos en Windows y 40 en los demás sistemas.

Usa los perfiles portables en local para investigar un área concreta.

- `portable-resources` ejercita la infraestructura delegada a macOS y Windows.
- Los cuatro perfiles de sync ejecutan los siete módulos del punto de entrada
  `tests/TEST.mjs` del sincronizador; los dos de núcleo remiten a `BASE.mjs` y
  `UPDATES.mjs`, respectivamente.
- En Windows, `portable-cli` comprueba que la instalación y el sync directo
  preserven la DACL de los archivos actualizados en NTFS, usando una regla
  explícita de lectura en la fixture.
- `portable-source-integration` aísla la prueba de convergencia entre la CLI y
  la sincronización directa, incluida la preservación del ignore y del índice
  de Git.
- El contenido administrado, el ciclo de vida y la protección de los cambios
  humanos comparten la misma fixture en perfiles separados.
- Puedes probar por separado los callbacks aislados, la matriz, los casos de
  Git de mayor duración y la preservación de CRLF.
- En la selección `all`, se conservan los cinco casos de obstrucción; los tres
  casos de raíz y grupo y los dos de hoja quedan en perfiles separados.

`auto-tag.mjs` espera, con un número limitado de relecturas, si la API todavía
no muestra el tag que acaba de crear. La release solo se dispara tras confirmar
que el tag apunta al commit aprobado por el CI.

`publish.mjs resolve` localiza un CI de push aprobado del mismo commit del tag.
El resolvedor espera hasta 65 minutos si la ejecución sigue en curso.
`publish` comprueba la procedencia y los hashes, y publica los mismos bytes. Si
no hay un artefacto válido, hay que ejecutar el CI; la publicación no genera
otro paquete.

`packages.mjs` publica ese mismo tarball en npm público y en GitHub Packages, y
verifica la CLI instalada desde cada registry. El consumo desde npm es anónimo;
desde GitHub, autenticado. El modo manual `package_only` atiende tags ya
publicados sin volver a crear la release. Consulta
[los dos registries](../../docs/es/maintainers/packages.md).

La publicación en npm usa OIDC cuando `NPMJS_AUTH_MODE=oidc` o cuando falta el
secreto `NPMJS_TOKEN`. GitHub Packages usa su propio token.
El workflow confirma `latest` en npm antes y después de publicar.
Consulta el [mantenimiento](../../docs/es/maintainers/maintenance.md).

El build prepara los archivos en un área temporal y preserva una salida
anterior divergente. Una repetición acepta el mismo contenido, incluido el
manifiesto heredado con una marca de verificación en el formato reconocido, sin
reescribirlo. La marca antigua no sustituye las verificaciones de la ejecución
actual.

Tras verificar el tarball, el perfil completo crea una copia marcada en un
directorio exclusivo del runner, sin modificar el manifiesto de origen. En el
CI, la opción explícita `--github-output` indica al paso de upload la ruta de
esa copia; la opción exige `GITHUB_OUTPUT` en `RUNNER_TEMP` y fuera del
proyecto. Los fallos o los cambios en el directorio de origen no se resuelven
sustituyendo archivos existentes.

Los enlaces simbólicos estáticos en `.agent-tests` o en la carpeta `release` se
rechazan. Si la limpieza falla, conserva las rutas indicadas y revisa los
residuos antes de volver a intentarlo. Las verificaciones no son atómicas
frente a cambios concurrentes ni demuestran las ACL o los atributos extendidos.

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
