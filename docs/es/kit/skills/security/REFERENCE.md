---
description: Seguridad con escáneres locales, triaje y pruebas de los controles.
language: es
---

# Seguridad local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

La instalación del kit incluye skills, reglas, comandos y perfiles de seguridad.
Los escáneres se preparan mediante una acción explícita; los archivos de
instrucciones no inician auditorías, servicios ni descargas en segundo plano.

## Cómo trabajan juntos los componentes

El comando [audit-security][audit] organiza el trabajo. La
[skill de revisión][review] define cómo analizar, y el [auditor][auditor] hace
el triaje contextual. El script ejecuta las herramientas y produce evidencias;
las [reglas][rules] guían cada paso. Consulta el
[catálogo de comandos](../../commands/README.md).

| Herramienta | Pregunta que ayuda a responder |
| --- | --- |
| [Gitleaks][gitleaks] | ¿Hay indicios de secretos en los archivos analizados? |
| [OSV-Scanner][osv] | ¿La base de datos local conoce fallos en las versiones de las dependencias? |
| [Opengrep][opengrep] | ¿El código coincide con los patrones de las reglas locales? |

Las herramientas se ejecutan en local y no requieren cuenta ni suscripción.
Las versiones revisadas y sus fuentes están en los archivos `TOOL.json`. Las
descargas públicas de binarios y bases de datos van separadas del análisis. El
cliente o modelo de IA tiene su propia política; no pongas valores secretos en
el contexto de la conversación.

## Preparar y ejecutar

Usa Node.js 24+ y el proyecto autorizado. El flujo
[prepare-security][prepare] instala los escáneres y comprueba que funcionen:

```console
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs setup security
```

Para las dependencias, descarga la base de datos de los ecosistemas que
realmente se usan. Ejemplo para npm; reemplázalo por `Go` o por la selección
admitida que corresponda al proyecto:

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs update-data --ecosystems npm
node .pbai4devs/scripts/audit-security/SCRIPT.mjs check
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run
```

`run` usa las tres comprobaciones: `secrets`, `dependencies` y `sast`. Para
acotarlo, usa [check-secrets][secrets] o [check-dependencies][dependencies].
El análisis usa datos locales; que falte una base de datos no autoriza a enviar
el proyecto a una API. En el informe, comprueba la versión de la herramienta, la
base de datos y el alcance realmente leído.

## Lo que todavía hay que demostrar

El [artículo sobre fallos recurrentes][article] motiva los temas siguientes. Las
comprobaciones dependen de la arquitectura y no equivalen a una certificación.

| Tema | Prueba necesaria en el proyecto |
| --- | --- |
| Autorización en el servidor | La API, llamada directamente, rechaza a visitantes y roles insuficientes. |
| Acceso por identificador | El usuario A no puede leer ni cambiar el recurso de B. |
| Aislamiento de datos | Las policies/RLS o las Security Rules restringen el acceso. |
| Secretos | Las credenciales privadas no llegan a las fuentes, los bundles ni los logs. |
| Entradas y abuso | Pruebas de validación, salida, subida de archivos y límites de flujo. |

RLS es un control de PostgreSQL que usa Supabase; Firebase tiene Security Rules.
Los SDK con privilegios pueden saltarse estos controles y necesitan
autorización en el servidor. Ocultar un botón de administrador no protege la
API.

Usa [review-authorization][authorization] con identidades sintéticas distintas,
pruebas negativas y datos locales. Para las entradas, prefiere consultas
parametrizadas, codificación de salida según el contexto y límites de subida; la
sanitización genérica no resuelve todos los casos. Prueba la interfaz en un
navegador cuando la haya. Sin una aplicación ejecutable, registra esta prueba
como **no verificada**.

## Interpretar y corregir

El runner devuelve `0` sin hallazgos, `1` con hallazgos y `2` ante un fallo o
una comprobación incompleta. Lee el estado de cada comprobación: “no aplicable”
y “no ejecutada” no significan superada. Las reglas locales y los formatos
admitidos limitan la cobertura.

El informe está en `.agent-tests/security/<ejecucion>/report.json`, sin valores
secretos. El auditor separa sospechas, fallos confirmados y falsos positivos.
Usa [model-threats][threats] para flujos nuevos y
[fix-vulnerability][fix] para reparar la causa con una prueba de regresión.
Una credencial real expuesta debe ser revocada por quien sea responsable de
ella; no la pruebes contra servicios externos. Cierra la entrega con una
[revisión independiente][gate].

[Skills](../README.md) · [Herramientas](../../tools/README.md)

[audit]: ../../commands/audit-security/COMMAND.md
[review]: review-security/SKILL.md
[auditor]: ../../agents/security-auditor/AGENT.md
[rules]: ../../rules/security/RULE.md
[gitleaks]: ../../tools/gitleaks/README.md
[osv]: ../../tools/osv-scanner/README.md
[opengrep]: ../../tools/opengrep/README.md
[prepare]: ../../commands/prepare-security/COMMAND.md
[secrets]: ../../commands/check-secrets/COMMAND.md
[dependencies]: ../../commands/check-dependencies/COMMAND.md
[authorization]: review-authorization/SKILL.md
[threats]: model-threats/SKILL.md
[fix]: fix-vulnerability/SKILL.md
[gate]: ../../commands/review-delivery/COMMAND.md
[article]: https://manodeyvin.com.br/p/5-vacilacoes-de-seguranca-que-a-ia

[reading-en]: ../../../../../.pbai4devs/skills/security/REFERENCE.md
[reading-pt]: ../../../../pt-BR/kit/skills/security/REFERENCE.md
[reading-es]: REFERENCE.md
