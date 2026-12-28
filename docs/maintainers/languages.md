---
description: English, Portuguese (Brazil) and Spanish in the AgentDevKit documentation.
language: en
---

# Documentation languages

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

English is the source of the documentation. Every document also has a
Portuguese (Brazil) and a Spanish version:

| English | Portuguese (Brazil) | Spanish |
| --- | --- | --- |
| `README.md` in any folder | `README.pt-BR.md` | `README.es.md` |
| `docs/` | `docs/pt-BR/` | `docs/es/` |
| `CHANGELOG.md`, `CONTRIBUTING.md` | `docs/pt-BR/` | `docs/es/` |
| `.github/PULL_REQUEST_TEMPLATE.md` | `.github/PULL_REQUEST_TEMPLATE/pt-BR.md` | `.github/PULL_REQUEST_TEMPLATE/es.md` |
| `.pbai4devs/` (the kit) | `docs/pt-BR/kit/` | `docs/es/kit/` |

The kit installs in English only. Its translations are there to be read: they
are never installed.

Change the three versions together and keep the same instructions and examples.
In a translation, point internal links to the page in the same language. Keep
the paths and identifiers that the CLI, Git or the clients read.

Use English in code, comments and internal names. Translated messages live in
the language tables the CLI uses. Command names, options and persisted keys
follow the version's contract.

`npm run check` requires the three versions and refuses a translation without an
English source. It also checks the Markdown structure and the paths and anchors
of local links. Each translation needs the headings (same level) and code blocks
(same language) of the source, in the same order.

[reading-en]: languages.md
[reading-pt]: ../pt-BR/maintainers/languages.md
[reading-es]: ../es/maintainers/languages.md
