---
name: review-authorization
description: Verifica la identidad, los permisos por recurso y el aislamiento entre usuarios.
language: es
---

# Revisar la autorización

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Identifica los sujetos, roles, recursos y operaciones permitidas. Lee rutas,
middleware, políticas de datos y pruebas; no deduzcas la autorización a partir
de la interfaz. Si el contrato no existe, reúne las preguntas antes de proponer
cambios.
Usa el idioma guardado en el estado del kit. Distingue el comportamiento
observado del impacto potencial y justifica la gravedad por la exposición
probada; cuando no se conozcan el uso o el alcance, indica esa limitación.

Comprueba la autenticación y la autorización en el servidor en cada operación
sensible, incluidos los ID manipulables, las operaciones por lotes y las
acciones administrativas.
En PostgreSQL/Supabase, revisa RLS, policies, roles y accesos privilegiados.
En Firebase, revisa las Security Rules y los SDK privilegiados; son controles
distintos.

Con cuentas sintéticas en el entorno local autorizado, demuestra como mínimo:

- Un visitante no autenticado recibe el rechazo esperado.
- El usuario A accede a su propio recurso y no puede acceder al de B cambiando
  el identificador.
- Un usuario común no puede realizar la acción de administrador llamando
  directamente a la API.
- Los listados, las actualizaciones y las eliminaciones siguen el mismo
  aislamiento.

Usa pruebas de API y, cuando haya una interfaz, el navegador como se describe en
[verify-work](../../project/verify-work/SKILL.md).
No crees cuentas reales ni uses datos de producción para esta prueba.
Sin una aplicación ejecutable o identidades de prueba, registra
**no verificado**.
Entrega la matriz de permisos, los resultados y los hallazgos sin secretos en
`.agent-tests/security/`, usando la
[plantilla](../../../templates/security-review/TEMPLATE.md).

[reading-en]: ../../../../../../.pbai4devs/skills/security/review-authorization/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/security/review-authorization/SKILL.md
[reading-es]: SKILL.md
