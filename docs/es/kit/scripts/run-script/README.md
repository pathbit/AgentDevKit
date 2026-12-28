---
description: Ejecutor común de los scripts Node del proyecto.
language: es
---

# Ejecutar un script

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Usa Node 24+ con una carpeta o un archivo del repositorio. Los nombres cortos se
buscan primero en la raíz del proyecto. Para llamar a una automatización del
kit, pasa la ruta explícita dentro de `.pbai4devs/scripts/`. El comando
funciona en los tres SO:

```console
cd .pbai4devs/scripts/prepare-tools
node BOOTSTRAP.mjs --execute --plan .pbai4devs/scripts/prepare-tools/SCRIPT.mjs
node BOOTSTRAP.mjs --execute .pbai4devs/scripts/prepare-tools list
cd ../../..
```

`--execute` prepara Node/npm, diagnostica y solo entonces llama al selector. Un
diagnóstico fallido detiene la operación, aunque la causa sea una configuración
de herramienta no válida y ajena al objetivo; inspecciona el fallo. Un
diagnóstico correcto significa que el inventario terminó, no que todas las
dependencias del objetivo estén listas. Con `--no-install`, el bootstrap usa el
runtime actual, el primer Node del PATH o la caché, siempre que sea compatible,
sin descargar ni instalar el runtime.
Esta opción no restringe el acceso a la red ni las instalaciones que hagan el
diagnóstico o el script hijo. El plan tampoco descarga, instala ni diagnostica,
y usa las mismas opciones de runtime.
El objetivo, sus argumentos y el código de salida se conservan.
En la salida estándar, `--execute` combina la ruta del runtime, el diagnóstico,
el encabezado del selector y la salida del objetivo; no es un único JSON ni la
salida en bruto del objetivo. El selector directo también incluye su propio
encabezado.

Usa `--raw` antes del nombre del script para enviar a stderr los metadatos y el
diagnóstico del kit, manteniendo en stdout la salida del objetivo:

```sh
node .pbai4devs/scripts/run-script/SCRIPT.mjs --raw .pbai4devs/scripts/inspect-project/SCRIPT.mjs
cd .pbai4devs/scripts/prepare-tools
node BOOTSTRAP.mjs --execute --raw .pbai4devs/scripts/inspect-project/SCRIPT.mjs
cd ../../..
```

En este modo, el runtime, el plan, el diagnóstico y el encabezado van a stderr,
junto con los errores del objetivo; stderr puede contener formatos mezclados.
Sin otra salida del entorno, `--raw --plan` y `--raw --help` dejan stdout vacío
y muestran el plan o la ayuda en stderr.
Las opciones que van después del nombre pertenecen al objetivo, incluidas
`--raw` y `--plan`.

Los preloads o la instrumentación del entorno, como `NODE_OPTIONS`, pueden
escribir en stdout antes de que el kit procese `--raw`, incluso en un plan o en
la ayuda, o interferir en la identificación del runtime. Para procesar bytes
estrictos, controla ese entorno; el kit conserva `NODE_OPTIONS` y no lo elimina
automáticamente.

Si ya tienes disponible Node 24+, puedes llamar al selector directamente:

```console
node .pbai4devs/scripts/run-script/SCRIPT.mjs --plan .pbai4devs/scripts/prepare-tools/SCRIPT.mjs
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs list
```

`--plan` muestra el archivo sin ejecutarlo. Los argumentos y el código de salida
se conservan; los fallos no prueban con otro runtime. Se rechazan los scripts de
shell/Python y los enlaces simbólicos. Los archivos `.js`/`.cjs` existentes usan
el mismo Node.

Con Node 18+, el [bootstrap de JavaScript](../prepare-tools/BOOTSTRAP.md)
acepta `--runtime-only` y prepara Node 24+ antes de la operación solicitada.
Sin Node/npm, el agente instala primero el runtime mediante el sistema
operativo. El modo predeterminado del bootstrap también prepara las
herramientas; resérvalo para la preparación.

`test-browser` mantiene el ejecutor de Playwright definido en `SCRIPT.conf`; sin
`--plan`, devuelve 69 para que el agente use el conector, sin ejecutar el
archivo.
Cuando existe, `SCRIPT.conf` exige una única entrada `executor=node` o
`executor=playwright-mcp`; se permiten comentarios con `#`. Los ajustes vacíos,
desconocidos o duplicados fallan antes de que se ejecute ningún script.

[reading-en]: ../../../../../.pbai4devs/scripts/run-script/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/run-script/README.md
[reading-es]: README.md
