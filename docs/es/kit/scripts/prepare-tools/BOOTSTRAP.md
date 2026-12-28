---
description: Recuperación de Node.js mediante JavaScript sin instalación global.
language: es
---

# Preparar el runtime

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El lanzador usa Node.js 18+ para preparar un Node.js 24+ y npm locales.
En Windows, selecciona una versión con la corrección del borrado en rutas
Unicode. Usa Node.js LTS 24.13.1+ o 26+. Si el propio proceso de bootstrap se
ejecuta en una versión afectada, puede usar un runtime compatible de la caché.
En caso contrario, actualiza Node con el gestor de paquetes del sistema.
Si Node/npm faltan por completo, el agente debe instalarlos con el gestor de
paquetes del sistema operativo antes de ejecutar JavaScript o npx.

Con Node disponible, ejecuta en la raíz del proyecto:

```text
node .pbai4devs/scripts/prepare-tools/BOOTSTRAP.mjs --runtime-only
```

El modo `--runtime-only` imprime `node=<ruta absoluta>` sin instalar
herramientas. Sin opciones, continúa con `setup`; acepta un grupo o un nombre.
Para preparar el runtime, diagnosticar y ejecutar un script en secuencia, mira
[`--execute`](../run-script/README.md). El plan y `--no-install` no descargan el
runtime; no restringen los efectos de los procesos que se ejecuten.

El flujo reutiliza un runtime sano o la caché local. Si hace falta, descarga
Node 24 de `nodejs.org`, verifica SHA-256 y lo extrae con el `tar` nativo.
Windows usa ZIP; macOS/Linux usan tar.gz. Este flujo no tiene scripts de Bash ni
de PowerShell, cambios permanentes de PATH ni instalación global.

Los probes conservan `NODE_OPTIONS`. Cuando esa variable está definida, aíslan
su respuesta del stdout normal. Los preloads asíncronos y un npm personalizado
que dependa de detalles internos de Node aún pueden impedir la verificación.
Las respuestas ambiguas se rechazan sin descargar un runtime;
`--raw` no aísla la salida de los preloads.

La caché está en `.pbai4devs/tools/.cache/runtime/`. Los fallos de descarga,
integridad o validación conservan el runtime anterior. Se rechazan los archivos
y enlaces que quedan fuera de la distribución. `tar` debe estar disponible en el
sistema.

Los navegadores, los permisos de escritorio y FFmpeg dependen de la tarea, y
este lanzador no los instala ni los habilita.

Fuente: [distribuciones oficiales de Node.js][node].

[node]: https://nodejs.org/dist/latest-v24.x/

[reading-en]: ../../../../../.pbai4devs/scripts/prepare-tools/BOOTSTRAP.md
[reading-pt]: ../../../../pt-BR/kit/scripts/prepare-tools/BOOTSTRAP.md
[reading-es]: BOOTSTRAP.md
