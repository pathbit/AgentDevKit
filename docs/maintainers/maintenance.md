---
description: Checks, packages, and releases of AgentDevKit.
---

# Maintenance and releases

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

To update the kit in a project, use [installation](../guides/installation.md).
This guide explains how to maintain and publish the generator.

## Maintain sources and guides

Edit `src/` for the code, `tests/` for the tests, and `.pbai4devs/` for the
shared resources. Document goal, prerequisite, example, and expected result. Use
links for details and avoid repeating the same rule.

When you change layouts, review templates, compatibility, and tests. When you
change commands, review help, languages, and examples. Markdown starts with
frontmatter and H1.
Check results and captures stay ignored.

## Check without wasting CI

When a change requires validation, Linux runs the full suite once. Windows
and macOS each run one job for the checks that need their native environment.

| System | Profile and coverage |
| --- | --- |
| Linux / Node 24 | `full` checks the product, infrastructure, documentation and Linux permissions. When a build is required, it tests the exact release tarball. |
| Linux / Node 26 | `smoke` checks CLI compatibility. |
| Windows / Node 24 | `native-windows` tests offline installation, CRLF, NTFS permissions and streams, backups and 8.3 aliases. |
| macOS / Node 24 | `native-macos` tests offline installation, aliases, ACLs, extended attributes, recovery and Claude rules. |

On a push to `main` that changes distribution inputs, the `package` job runs
`full` after the other checks pass and stores the verified artifact. On other
runs that require validation, the `full` job can run in parallel with them.
Both native profiles run `infrastructure.mjs --native`. The macOS profile
also runs `native-macos-metadata` on the `macos-15-intel` runner. Check the
[available runners][runners] before changing architecture and record the
architecture of local runs.

CI uses Node 24 and 26. The launcher still supports starting with Node 18,
which you can test locally. The optional `portable` groups are available for
local diagnosis. CI does not repeat every group on each system. Assign each
new suite to a portable group or document why it runs only in `full`.

The [Security tools smoke][security-ci] workflow installs the three scanners with
reviewed pins on Linux, macOS, and Windows. Then it analyzes local fixtures with
no network, with unsafe and fixed cases. This proof validates that the tools
work; it does not certify the security of an application. Normalized reports are
kept as artifacts, without binaries or fixture sources.

`npm run verify` runs the full profile. Use `npm run ci:portable` to run all
portable groups locally or `npm run ci:smoke` for a quick CLI check.
`npm run test:examples` checks the scenarios in a
temporary folder outside Git when the change affects generation.
[Contributing](../../CONTRIBUTING.md) explains the checks during development.

## When a test can be skipped

The CI profile runner requires an observable result. Failure, cancellation,
TODO, skip without a reason, and a group with no passing proofs stop the profile.
An exception must state the requirement that prevents execution in that
environment.

- macOS proves ACL, xattr, flags, and system aliases. The case and alias fixtures
  depend on the real behavior of the volume.
- Windows on NTFS proves DACL, alternate streams, and 8.3 aliases. The fixture
  must create an alias that resolves the file.
- Linux proves xattr, POSIX ACL, and `O_NOATIME` with a compatible volume,
  `attr`, `acl`, and Python 3 when required. The full profile requires the three
  synchronizer xattr tests by name. A fixture simulates the absence of
  `getfattr`.
- `native-linux-ownership` runs five isolated cases with a real UID switch. The
  rest of the full CI profile runs as a regular user.
- Linux and macOS prove POSIX bits, signals to groups, and file names
  incompatible with Windows. For directory protection, Windows uses junctions
  when they represent the same boundary.
- File symlinks, hardlinks, GNU Make, and Docker Compose require support from the
  environment. The limitation that prevented the proof shows up in the log.

The infrastructure records each exclusion by file, test, and reason. In the
installed command, this results in `partial`; the release accepts only the
platform exclusions expected for the full profile. CI runs the required proofs
on the platform itself and fails if they are skipped.

## Generate a package

[CI][ci] runs on pushes and PRs; it can also be started from **Run workflow**.
When a build is required, the full profile produces `agentdevkit-<version>.tgz`,
`SHA256SUMS`, notes, and a manifest. The artifact records the commit, run and
checksum to identify exactly what was tested. The name includes the SHA and
the run attempt. Actions keeps artifacts for 14 days and requires sign-in for
downloads. Installation uses the named
package on [public npm](packages.md); releases preserve artifacts and checksums
for audit.

To investigate locally:

```console
npm run build
```

The result is in `.agent-tests/release/<version>/`. This command publishes
nothing. Never version the tarball or its reports.
`pack:release` remains available with the same behavior.

The `verify` profile tests the tarball it built. To use the same candidate in
targeted checks, pass the absolute path of the `.tgz` file as
`AGENTDEVKIT_TARBALL` to `npm run test:distribution`. The test records the check
in `.agent-tests/release-artifact-verification.json`. Without the variable, the
distribution test generates its own temporary package.

In the compatibility suites, pass `--tarball <file>` to `npm run test:oss --` or
`npm run test:docs --`. To test the update, pass
`--from-version <published version> --to-tarball <file>` to
`npm run test:upgrade --`. Record the candidate's SHA-256 with the proofs.

## Publish a version

1. Update version and lockfile, changelog, examples, and delivery scope.
2. Finish tests, documentation, and independent review. Use the candidate
   checkout's tarball in the installation, compatibility, and matrix proofs. For
   the update proof, start at the latest published version and end at the same
   candidate tarball.
3. Merge the change into `main` and follow CI. When the version changes, also
   follow the publishing workflow.

The full profile requires the strict concurrent recovery tests. If any fails, the
package stays without approval for publishing. See the
[roadmap](../product/roadmap.md) and the [tests](https://github.com/pathbit/AgentDevKit/blob/main/tests/README.md).

After all required CI checks pass, automation creates the `v<version>` tag on
the checked commit and starts the release workflow. A push with no change to the
published version does not generate another release. An existing tag is not
moved: if the version changed and the tag points to another commit, the
automation fails for review.
Versions lower than the ones already recorded are not published automatically
either. If a push cancels the previous CI and the version has no tag yet, the
next passing CI of the main branch may publish the version at its own commit.

The [release workflow][release] finds the passing CI of a push to the main
branch, checks the commit, and downloads its artifact by ID. It checks
provenance, version, and checksum before publishing. It does not repeat the suite
or repackage. It also sends the same package to
[public npm and GitHub Packages](packages.md), checks the integrity at both
destinations, and tests version, installation, diagnosis, and sync. Consumption
through npm is anonymous; through GitHub, authenticated.

The `v<version>` tag, the GitHub release, and the packages in both registries
identify the same delivery. Manual execution also requires the tag; do not create
another tag for a version or move an already published tag. Publications made
outside this flow do not create tags automatically.

To look at a version's files in the same checkout:

```console
git fetch --tags
git show v0.0.19:package.json
git diff v0.0.19..main -- src/
```

In a target project, pin the desired package version and review the plan before
applying it:

```console
npx @pathbit/agentdevkit@0.0.19 update --dry-run --json
```

The command uses that version of the kit; it does not automatically revert Git
history or the project's own files. Check the conflicts and make a backup before
applying an earlier version.

For a push to `main` that builds a package, **Linux / Node 24 / complete**
runs after the language check, the compatibility smoke test and both native
profiles pass.
If a check fails, use **Re-run failed jobs** on the original push CI. Retrying
a single required job also repeats the dependent Linux job once all checks
pass. The Linux job builds and tests a fresh package for that attempt.

If the artifact expired, rerun **Linux / Node 24 / complete** on the original
push. For older workflows that built the package in parallel with the matrix,
use **Re-run all jobs**. Confirm the artifact matches the successful attempt
before retrying a failed release.
A manual CI run is for diagnosis, but it does not replace that provenance. An
existing release is not overwritten.

If the upload fails after the draft is created, it stays private. Check the draft
before trying again: the publisher does not replace an existing release, even as
a draft. Remove only the incomplete draft of this attempt after checking the
source; never delete a published release to repeat the flow.

To use the current automation on an existing tag, run
`gh workflow run release.yml --ref main -f tag=vX.Y.Z` with the real tag.
A rerun uses the original workflow. See the [guide](packages.md).
If tag creation or the trigger fails, check the **Automatic release tag** run. A
tag on the correct commit can be resumed without moving it; if it points to
another commit, investigate before any publication.

If the release already exists and only the package is missing from a registry,
use the `package_only` mode described in
[npm package](packages.md#publish-through-actions).
It does not try to recreate the existing release.

Finished runs that failed may be removed on request, without deleting passing
runs, tags, or releases. Check the list and keep the identifiers of the runs and
releases retained before the cleanup.

## Check the public delivery

Check the version on the [package page][package] and install by name in a
disposable project, following [npm package](packages.md). Test selection,
`doctor`, and `sync --check`. Compare the registry integrity with the approved
artifact; a CI approval does not replace the real installation from the registry.

[Wiki](../README.md) · [Community](community.md)

[ci]: https://github.com/pathbit/AgentDevKit/actions/workflows/ci.yml
[release]: https://github.com/pathbit/AgentDevKit/actions/workflows/release.yml
[package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[security-ci]: https://github.com/pathbit/AgentDevKit/actions/workflows/security-tools.yml
[runners]: https://docs.github.com/en/actions/reference/runners/github-hosted-runners

[reading-en]: maintenance.md
[reading-pt]: ../pt-BR/maintainers/maintenance.md
[reading-es]: ../es/maintainers/maintenance.md
