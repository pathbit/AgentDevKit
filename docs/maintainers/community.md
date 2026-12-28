---
description: How to report problems and propose improvements to AgentDevKit.
---

# Take part in the evolution

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Use the [AgentDevKit issues][issues] to report problems and suggest
improvements. Search for similar reports before opening a new one. A reaction or
a reproducible example on the existing issue helps gather the context.

## Report a problem

Choose [Report a problem][bug]. The form asks for the kit version, system,
agent/editor, command or action, steps, expected and observed result.
Logs are optional: include only the necessary excerpt and remove private data.

If you do not know a piece of information, say so. A small example that
reproduces the problem is usually more useful than a whole repository.

## Propose an improvement

Choose [Suggest an improvement][feature] and describe the problem before the
solution. Say who benefits, give a usage example, and how to recognize the
result. The form also accepts documentation improvements.

Issues are not run automatically by agents. A proposal needs triage and a
defined scope before it becomes implementation or a release.
There is no promised response time.

## Follow and contribute

The `bug`, `enhancement`, and `documentation` labels help classify the subject.
Maintainers may ask for information, merge duplicates, and link the change to a
PR. See the [roadmap](../product/roadmap.md) for the recorded scope.

To contribute code or documents, follow [Contributing][contrib]. The PR template
asks for problem, change, and check. After review, changes go through CI;
publishing follows the [release flow](maintenance.md).

Issues and attachments in a public repository are public. Do not send tokens,
passwords, personal data, or access to services. Local test results stay out of
Git, as described in the [tools guide](../guides/tools-and-testing.md).

[Wiki](../README.md) · [Troubleshooting](../guides/troubleshooting.md)

[issues]: https://github.com/pathbit/AgentDevKit/issues
[bug]: https://github.com/pathbit/AgentDevKit/issues/new?template=bug_report.yml
[feature]: https://github.com/pathbit/AgentDevKit/issues/new?template=feature_request.yml
[contrib]: ../../CONTRIBUTING.md

[reading-en]: community.md
[reading-pt]: ../pt-BR/maintainers/community.md
[reading-es]: ../es/maintainers/community.md
