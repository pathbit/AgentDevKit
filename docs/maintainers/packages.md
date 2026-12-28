---
description: Synchronized publishing of AgentDevKit to npm and GitHub Packages.
---

# Package in both registries

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

AgentDevKit is a single package: [`@pathbit/agentdevkit`][package]. It contains
the CLI and the shared resources; installation prepares the pointers of the
chosen agents in the project.

Each version uses the same TGZ at both destinations, with the same number and
checksum.

| Destination | Visibility | Installation |
| --- | --- | --- |
| [Public npm][package] | Public | `npx`, without login; default option. |
| [GitHub Packages][github] | Public | Requires GitHub authentication. |

On GitHub Packages, public means that the package is visible to everyone;
GitHub's npm registry requires a token even to download public packages.
See the [official authentication][github-auth] if you choose this destination.

The metadata identifies PathBit as author, the kit keywords, and the MIT license.
The package does not ship `docs/`: its READMEs and `CONTRIBUTING.md` are
generated without frontmatter and with absolute GitHub links; the versioned
source keeps the YAML. The canonical `LICENSE` goes with the package and is
installed in `.pbai4devs/LICENSE`, without changing the target project's license.
Third-party tools downloaded separately keep their own licenses and are not part
of the AgentDevKit TGZ.

## Install from GitHub Packages

Public npm is the default path and needs no login; see
[installation](../guides/installation.md). GitHub Packages delivers the same
TGZ, but requires authentication to download. Create a
[classic personal access token][tokens] with `read:packages` and authenticate
once on your computer:

```console
npm login --registry=https://npm.pkg.github.com --auth-type=legacy --scope=
```

Enter your GitHub username and use the token in the password field. npm keeps the
credential in your user file, tied to the GitHub host.
`--scope=` avoids creating a permanent scope mapping; never put the token in
shared commands or in the repository.

Then install with npx:

```console
npx --registry=https://npm.pkg.github.com @pathbit/agentdevkit init
```

npx options, such as `--registry`, go **before** the package name, also in
`update`, `doctor`, and `sync --check`. An already configured
`@pathbit:registry` may take precedence over this option; see the
[registry diagnosis][fix].
To repeat an installation, pin the version after the package name. To check the
published versions:

```console
npm view @pathbit/agentdevkit versions --json
```

## Publish through Actions

Publishing uses the same CI-approved TGZ in both registries. The workflow checks
version, source, and integrity; an existing version is accepted only when it
contains the same bytes. Do not repackage or replace a published version.

The [npm Trusted Publisher][trusted-publishing] allows publishing through OIDC
and generating provenance automatically. Register `pathbit/AgentDevKit` with the
`release.yml` workflow, leave the environment blank, and enable
**Allow npm publish**.

On GitHub, set the repository variable `NPMJS_AUTH_MODE=oidc` after registering
the relationship on npm. Without the variable, the flow uses `NPMJS_TOKEN` when
available. OIDC publishing uses `id-token: write`, npm 11.5.1+, and Node.js
22.14+. The runner uses Node.js 24.

GitHub Packages uses `GITHUB_TOKEN` with `packages: write`. The npm job checks
the public download without credentials.

By default, a tag publishes to both destinations. To complete GitHub Packages for
an existing tag, replace `vX.Y.Z` with the desired tag:

```console
gh workflow run Release -f tag=vX.Y.Z -F package_only=true -f registry=github
```

If the artifact expired, rerun the CI of the push to the main branch for the
exact commit pointed to by the tag.
`registry` accepts `both`, `npm`, or `github`. `package_only` prevents changing
the existing release; each registry refuses versions with different bytes and
skips publishing if the same version is already correct.

After sending to npm, the job queries the published name and version and
downloads the tarball without credentials, into an initially empty cache. It
checks the SHA-256 of the downloaded bytes against the approved artifact and
reuses the isolated cache to run `--version`, `init`, `doctor`, and
`sync --check` offline from the checked tarball. Resolution by name and execution
are separate proofs.
The job confirms that `latest` points to the published version or a later stable
one. A version earlier than `latest` can only be checked if it already exists
with the same bytes.
If the registry does not offer the package yet, wait for the check without
automatically republishing the same version. During propagation, `E404` and
`ETARGET` from the tarball download are retried within the same limited window.

GitHub Packages checks the same commands with authentication. Metadata must show
public visibility and association with the correct repository.
A partial failure allows repeating only the pending destination using the
original artifact; never recreate a published version with different content.

[Wiki](../README.md) · [Maintenance](maintenance.md) ·
[Installation](../guides/installation.md)

[trusted-publishing]: https://docs.npmjs.com/trusted-publishers/
[package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[github]: https://github.com/pathbit/AgentDevKit/pkgs/npm/agentdevkit
[github-auth]: https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry
[fix]: ../guides/troubleshooting.md#download-platform-or-tool-failing
[tokens]: https://github.com/settings/tokens

[reading-en]: packages.md
[reading-pt]: ../pt-BR/maintainers/packages.md
[reading-es]: ../es/maintainers/packages.md
