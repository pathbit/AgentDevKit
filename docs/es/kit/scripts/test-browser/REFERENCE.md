---
description: Ejecución de escenarios reutilizables en el conector de Playwright.
language: es
---

# Probar en el navegador

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Úsalo cuando el agente tenga `browser_run_code_unsafe` con `code` y `filename`.
El script usa la página del conector y no exige instalar Playwright en el
proyecto.
Si la herramienta no existe o no comparte la página entre llamadas, usa las
pruebas de Playwright del proyecto o informa de la limitación.

1. Abre la URL real y observa los controles mediante el snapshot de la
   herramienta.
2. En `browser_run_code_unsafe`, pasa en `code` una función como esta, con los
   controles y resultados observados; no pongas credenciales en el escenario.

   ```js
   async (page) => {
     page.__agentsRequest = {
       url: 'http://localhost:3000',
       steps: [{ action: 'visible', role: 'heading', name: 'Título real' }]
     };
     return { ready: true };
   }
   ```

3. Ejecuta `filename: '.pbai4devs/scripts/test-browser/SCRIPT.js'` en la misma
   herramienta. Comprueba `passed`, cada viewport y los errores; guarda el
   resultado en `.agent-tests/<tarea>/result.json`.
4. Captura la pantalla con la herramienta en `.agent-tests/<tarea>/screen.png` e
   inspecciónala. Cierra solo la página o la sesión que se abrió para esta
   tarea.

Por defecto se usan 1280×800 y 390×844. El escenario acepta `viewports`,
`timeout` (máximo 30 segundos) y `title`. Cada paso usa un `testId`, un `label`,
o un `role` y un `name` exactos, con una de estas acciones:

| Acción | Datos |
| --- | --- |
| `visible`, `click` | Control observado |
| `text`, `fill`, `select` | `value` |
| `press` | `key` |
| `check` | `checked` (valor predeterminado: `true`) |

Es obligatoria una aserción `visible` o `text`. Los errores de consola, de
página y de red hacen fallar el escenario; investiga el origen sin suprimir
fallos para que pase. Los flujos destructivos exigen datos y un entorno de
prueba adecuados, con limpieza.

Para probar solo la infraestructura, ejecuta `assets/SUCCESS.js` desde esta
carpeta y después el ejecutor; espera `passed: true`. Repite con
`assets/FAIL.js`; espera `passed: false` a causa de un error de consola. Estas
fixtures no verifican el producto.

[reading-en]: ../../../../../.pbai4devs/scripts/test-browser/REFERENCE.md
[reading-pt]: ../../../../pt-BR/kit/scripts/test-browser/REFERENCE.md
[reading-es]: REFERENCE.md
