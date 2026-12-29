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

CI checks Linux and spreads portability across independent groups:

| Profile | Responsibility |
| --- | --- |
| Linux / Node 24 | Sources, product, infrastructure, lint, and the real package. |
| Windows / Node 24 | CLI, projects, resources, and layout in separate jobs. |
| macOS / Node 24 | The same portability groups in separate jobs. |
| Linux / Node 26 | Compatibility smoke test. |
| Three systems / Node 18.20.8 | Launcher selects the CI's Node 24.13.1. |
| macOS / Node 24 | Native metadata gate, besides the portable groups. |

The macOS profile uses the standard `macos-15-intel` runner. The `macos-latest`
label uses ARM64 and may have different queues; check the
[available runners][runners] before changing the architecture. Local proofs
should state the architecture used.

The real distribution is tested once in the full profile. All Windows and macOS
groups must pass for CI to pass. Each group has its own log and limit, which
makes it easier to identify the test that failed. Old runs of the same ref may
be canceled when superseded, without canceling a publication in progress.
New suites must join a portable group or record an explicit justification for
running only in the full profile.

The [Security tools smoke][security-ci] workflow installs the three scanners with
reviewed pins on Linux, macOS, and Windows. Then it analyzes local fixtures with
no network, with unsafe and fixed cases. This proof validates that the tools
work; it does not certify the security of an application. Normalized reports are
kept as artifacts, without binaries or fixture sources.

`npm run verify` runs the full profile. `ci:portable` and `ci:smoke` run the
other profiles locally. `npm run test:examples` checks the scenarios in a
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
The full profile produces `agentdevkit-<version>.tgz`, `SHA256SUMS`, notes, and
a manifest. The artifact includes commit, run, and checksum to identify exactly
what was tested. The name includes the SHA and the run attempt. Actions
downloads require login, with 14-day retention. Installation uses the named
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

After the whole CI matrix passes, the automation creates the `v<version>` tag on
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
runs after the language check, minimum runtime tests and the entire matrix.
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
