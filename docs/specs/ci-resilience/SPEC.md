---
description: Portable execution and reliable publishing after CI failures.
---

# Pipeline reliability

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The checks must identify the cause of failures and leave margin for runners of
different speeds, without reducing coverage or releasing a package before all
jobs pass.

## Acceptance criteria

- AC-001: Portable tests run in independent groups on Windows and macOS; a
  failure in any group fails CI. The local command still runs all groups, and the
  critical suites stay covered.
- AC-002: Test and publishing processes report useful errors and signals without
  exposing credentials. A timeout is still a failure.
- AC-003: The release waits for CI for the configured period, with margin for
  duration and queue; it still requires the artifact from the passing commit and
  attempt and does not accept a failed CI or one from another source.
- AC-004: Linux, Windows, and macOS run the checks of the real CI; both
  registries receive and check the same approved package, if there is a release.
- AC-005: The documentation explains the profiles and how to repeat all jobs when
  recovering the artifact of an earlier attempt.

## Check

Run regression tests of limits, failures, groups, and publishing, plus the full
local profile. Follow the real runners and the release to completion; record
results and independent review in the delivery gate.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/ci-resilience/SPEC.md
[reading-es]: ../../es/specs/ci-resilience/SPEC.md
