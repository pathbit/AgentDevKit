# AgentDevKit

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]
· [Paquete en npmjs][npm-package] · [Versiones en GitHub][github-releases]

[![npm][npm-badge]][npm-package] [![MIT][license-badge]](LICENSE)

AgentDevKit instala en `.pbai4devs` un conjunto único de instrucciones,
skills y comandos para agentes de código y genera las referencias para los
clientes que usas:
[Codex, Claude, Cursor, Copilot, OpenCode y otros][clients].

## Inicio rápido

Requiere [Node.js 24+ con npm][prerequisites]. En la carpeta del proyecto:

```console
npx --yes @pathbit/agentdevkit@latest init --lang es --purpose agents
```

Marca los agentes con **Espacio** y confirma con **Enter**. El kit crea
`.pbai4devs/` y `AGENTS.md` en la raíz y las carpetas de los clientes
elegidos. Sin menú (automatización o terminal simple), indica los IDs:

```console
npx @pathbit/agentdevkit init --lang es --agents codex,claude --dry-run
npx @pathbit/agentdevkit init --lang es --agents codex,claude
```

Abre el proyecto en tu agente de código y pide:

> Lee AGENTS.md y el README. Muestra los comandos del proyecto y propón un
> primer paso. Por ahora, solo lee los archivos.

[Otras formas de instalar][install]: pnpm, Yarn, versión fija y GitHub.

## Después de instalar

| Quiero… | Ejecuta en la terminal |
| --- | --- |
| Comprobar la instalación | `npx @pathbit/agentdevkit doctor` |
| Cambiar los agentes | `npx @pathbit/agentdevkit agents --select` |
| Saber el próximo paso | `npx @pathbit/agentdevkit next` |
| Ejecutar una aplicación existente | `npx @pathbit/agentdevkit next --intent run` |
| Documentar el sistema | `npx @pathbit/agentdevkit document` |
| Simular la actualización del kit | `npx @pathbit/agentdevkit@latest update --dry-run` |

## Documentación

- [Instalación y actualización][install] · [Requisitos previos][prerequisites]
- [Flujo de trabajo][workflow] · [Referencia de la CLI][cli]
- [Solución de problemas][help] · [Clientes compatibles][clients]
- [Todas las guías](docs/es/README.md) · [Changelog](CHANGELOG.md)

## Desarrollar este repositorio

```console
npm ci --ignore-scripts
npm run check
npm test
```

Consulta [Contribuir](CONTRIBUTING.md) y la
[guía de desarrollo](docs/maintainers/development.md), ambas en portugués.

---

## Contributing and Branch Protection

Abre un pull request desde tu fork hacia `main`. Consulta la
[guía de contribución](CONTRIBUTING.md) para ejecutar las comprobaciones antes
de enviarlo.

¿Encontraste un problema o tienes una idea? [Abre una issue][issues] con los
formularios. Consulta [cómo participar](docs/maintainers/community.md) (en
portugués).

---

## 📄 License

Distribuido bajo la [licencia MIT](LICENSE).
La instalación incluye la licencia del kit en `.pbai4devs/LICENSE` y conserva
la licencia y los archivos propios de tu proyecto.

[cli]: docs/es/guides/cli.md
[help]: docs/es/guides/troubleshooting.md
[install]: docs/es/guides/installation.md
[prerequisites]: docs/es/guides/prerequisites.md
[clients]: .pbai4devs/COMPATIBILIDADE.md
[workflow]: docs/es/guides/workflow.md
[issues]: https://github.com/pathbit/AgentDevKit/issues/new/choose
[github-releases]: https://github.com/pathbit/AgentDevKit/releases
[npm-package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[npm-badge]: https://img.shields.io/npm/v/%40pathbit%2Fagentdevkit
[license-badge]: https://img.shields.io/badge/license-MIT-blue

[reading-pt]: README.md
[reading-en]: README.en.md
[reading-es]: README.es.md

---

Developed with ❤️ by [Pathbit](https://www.pathbit.com.br/)
