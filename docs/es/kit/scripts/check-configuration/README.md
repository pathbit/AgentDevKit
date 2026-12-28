---
description: Comprueba los indicadores registrados antes de la implementación.
language: es
---

# Comprobar la configuración

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

```sh
node .pbai4devs/scripts/check-configuration/SCRIPT.mjs
```

Para comprobar solo la preparación previa a la spec, añade `--preparation`.
En este modo, la configuración técnica pendiente no bloquea la comprobación.

Solo lectura: sin la opción, devuelve `1` si el estado falta, es inaccesible o
ambiguo, o tiene preparación o configuración pendientes. Devuelve `0` y
`check-evidence` cuando ambos indicadores registran `done`. Con
`--preparation`, ese mismo resultado exige solo el indicador de preparación.
Para evitar ambigüedades, rechaza claves complejas y etiquetas, anclas, alias o
fusiones en el nivel superior del encabezado. Los enlaces simbólicos detectados
se rechazan; la lectura no es un bloqueo atómico contra cambios simultáneos de
rutas.
No valida el YAML completo, la infraestructura ni la prueba; compruébalos antes
de escribir. El comando no bloquea los cambios de quien ignore su resultado.

El estado heredado se reconoce sin migración; los estados en conflicto se
rechazan. Los errores de uso devuelven `2`.

[reading-en]: ../../../../../.pbai4devs/scripts/check-configuration/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/check-configuration/README.md
[reading-es]: README.md
