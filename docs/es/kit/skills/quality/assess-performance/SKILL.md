---
name: assess-performance
description: Mide e investiga el rendimiento con carga, comparación y límites explícitos.
language: es
---

# Evaluar el rendimiento

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Define el flujo, la métrica y el entorno autorizados. Identifica un objetivo
existente o registra que no lo hay; no inventes un presupuesto de rendimiento ni
simules carga en producción sin autorización. Reúne el volumen de datos, la
concurrencia y las condiciones reproducibles.
Antes de optimizar, acuerda la carga típica y la máxima, la métrica, el límite y
el protocolo; incluye la caché, la llegada de solicitudes y el calentamiento
cuando sean relevantes. Define también las tolerancias de errores, recursos y
corrección funcional.

Mide una línea base y compara el cambio en las mismas condiciones; registra
comandos, repeticiones, latencia, errores, throughput y recursos según lo exija
el caso. Registra los valores absolutos antes y después y, cuando corresponda,
la incertidumbre de la diferencia. Elige percentiles y muestras adecuados a la
métrica y la carga; no trates un número fijo de ejecuciones como garantía de
precisión.
Investiga el cuello de botella antes de optimizar y demuestra que el
comportamiento se conserva. Separa lo que infieres del código de las
mediciones, y no generalices el comportamiento a entradas no verificadas;
registra las hipótesis y sus límites.
Sin una medición y una carga definidas, no clasifiques el costo como
despreciable, rápido o lento; describe solo el comportamiento observado en el
código.
Para web, usa métricas pertinentes como LCP, INP y CLS y distingue las
mediciones locales de los datos de usuarios reales: consulta
[Core Web Vitals](https://web.dev/articles/vitals).

Informa la variación, las limitaciones y el resultado frente al objetivo. Sin un
entorno, carga o datos adecuados, márcalo como no verificado; no extrapoles una
medición local a producción. Guarda los informes en un directorio ignorado.

[reading-en]: ../../../../../../.pbai4devs/skills/quality/assess-performance/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/quality/assess-performance/SKILL.md
[reading-es]: SKILL.md
