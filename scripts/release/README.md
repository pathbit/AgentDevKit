---
description: >-
  Packaging, CI checks, and publishing of the approved artifact.
---

# Release

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

`assets.mjs` generates the tarball, checksum, notes, and manifest in
`.agent-tests/release/<version>/`. Requires Node.js 24+ and npm.
The notes include versioned npx commands for npm and GitHub Packages,
per-host authentication, and links to installation and prerequisites.

`docs.mjs` runs in `npm run check` and checks the anchors of local links and the
structure of the translations, according to the
[documentation languages](../../docs/maintainers/languages.md).

`pipeline.mjs <profile>` runs one profile at a time:

| Profile | What it checks |
| --- | --- |
| `full` | Product, infrastructure, Markdown and Linux checks. Prepares the `skills` CLI for a local integration test. If a build is required, tests the exact tarball once. |
| `check` | Tracked files, resources, documentation and language. |
| `smoke` | CLI compatibility on Linux with Node 26 in CI. |
| `native-windows` | Offline installation, CRLF, NTFS permissions and streams, backups and 8.3 aliases. |
| `native-macos` | Offline installation, system aliases, ACLs, extended attributes, recovery and Claude rules. |
| `native-macos-metadata` | Twelve required metadata tests included in `native-macos`. |
| `portable` | All optional portability groups, locally. |
| `portable-<group>` | One local group listed in `portableProfiles` or `portableSyncProfiles` in `pipeline.mjs`. |

CI runs `full` once on Linux with Node 24. Each native profile runs in one
Node 24 job and includes `infrastructure.mjs --native`. The infrastructure
report records tests exclusive to another system as partial. Only the expected
platform exclusions are accepted. A failed test or missing tool blocks the
check.

Each verification job has 60 minutes. Individual test processes have up to
50 minutes on Windows and 40 minutes on other systems.

Use the portable profiles locally to investigate a specific area.

- `portable-resources` exercises the infrastructure delegated to macOS and
  Windows.
- The four sync profiles run the seven modules of the synchronizer's
  `tests/TEST.mjs` entry point; the two core ones forward to `BASE.mjs` and
  `UPDATES.mjs`, respectively.
- On Windows, `portable-cli` checks whether installation and direct sync preserve
  the DACL of updated files on NTFS, using an explicit read rule in the fixture.
- `portable-source-integration` isolates the convergence test between the CLI and
  direct sync, including preservation of the ignore and of the Git index.
- Managed content, its life cycle and protection of human changes share a
  fixture across separate profiles.
- Isolated callbacks, matrix tests, the longer Git tests and CRLF preservation
  can each run independently.
- In the `all` selection, the five obstruction cases are preserved; the three
  root and group cases and the two leaf ones are in separate profiles.

`auto-tag.mjs` waits with limited rereads if the API does not show the tag it has
just created yet. The release is triggered only after confirming that the tag
points to the CI-approved commit.

`publish.mjs resolve` finds a passing push CI of the same commit as the tag. The
resolver waits up to 65 minutes if the run is still in progress.
`publish` checks provenance and hashes, and publishes the same bytes. The absence
of a valid artifact requires running CI; publishing does not generate another
package.

`packages.mjs` publishes that same tarball to public npm and GitHub Packages, and
checks the CLI installed from each registry. npm consumption is anonymous; on
GitHub, authenticated. The manual `package_only` mode serves already published
tags without recreating the release. See
[the two registries](../../docs/maintainers/packages.md).

Publishing to npm uses OIDC when `NPMJS_AUTH_MODE=oidc` or when the
`NPMJS_TOKEN` secret is missing. GitHub Packages uses its own token.
The workflow confirms `latest` on npm before and after publishing.
See [maintenance](../../docs/maintainers/maintenance.md).

The build prepares the files in a temporary area and preserves a diverging
previous output. A repetition accepts the same content, including the legacy
manifest with a check mark in the recognized format, without rewriting it. The
old mark does not replace the checks of the current run.

After checking the tarball, the full profile creates a marked copy in an
exclusive runner directory, without changing the source manifest. In CI, the
explicit `--github-output` option gives the upload step the path of this copy;
the option requires `GITHUB_OUTPUT` in `RUNNER_TEMP` and outside the project.
Failures or changes in the source directory are not solved by replacing existing
files.

Static symbolic links in `.agent-tests` or in the `release` folder are refused.
If cleanup fails, preserve the reported paths and review the leftovers before
trying again. The checks are not atomic against concurrent changes and do not
prove ACLs or extended attributes.

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
