---
description: "Local, open source security tools and skills."
language: en
---

# Security references

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The kit's checks run on the project's computer. They do not require an account,
a subscription or sending code to a service. Downloads of tools and public
databases are explicit steps; the analysis uses the local files.

## Selected tools

| Tool | Source and license | Function |
| --- | --- | --- |
| [Gitleaks][gitleaks] | Community, MIT | Secrets in files and in Git. |
| [OSV-Scanner][osv] | Google, Apache-2.0 | Dependencies, with a local OSV database. |
| [Opengrep][opengrep] | Consortium, LGPL-2.1 | Code, with local rules. |

The catalog pins reviewed versions and hashes. `install` verifies the download;
`check` checks the local binary; `update` applies the pin reviewed in the
catalog. None of the three requires Python to be installed. The Gitleaks
upstream is focused on maintenance and fixes; this must be taken into account
in the next reviews.

OSV must use `--offline`, not just `--offline-vulnerabilities`.
The database has to be prepared beforehand: missing data is not a clean result.
Opengrep uses local configuration and has the version check disabled; do not
use `--config auto`. The audit command normalizes the results and removes
secrets and code snippets from the reports.

## Additions as needed

| Tool | License | When to consider it |
| --- | --- | --- |
| [Trivy][trivy] | Apache-2.0 | Images, IaC and SBOM. |
| [ZAP][zap] | Apache-2.0 | Running application; requires Java. |
| [DevSkim][devskim] | MIT | .NET projects; requires a local runtime. |

These additions are not installed by the `security` group. Adopting one
requires testing its local mode, dependencies, version and license. With ZAP,
installation does not start a proxy, a daemon or an attack; configure test
identities and a local target. With Trivy, `--offline-scan` alone does not
block every database update.

Analysis services that require an account stay out of this workflow. The CodeQL
CLI does not meet the open source requirement; Bandit and Python routines are
outside the adopted runtime. A free option is not automatically open source.

## Skills from the market

| Source | Resource | Handling |
| --- | --- | --- |
| [OpenAI][openai] | Practices and threats | Apache-2.0 per folder. |
| [GitHub][copilot] | Security review | MIT. |
| [Trail of Bits][tob] | Context and diffs | CC-BY-SA-4.0; candidate. |

The [pins and licenses in the catalog][catalog] avoid importing a moving source.
The kit's own four security skills already ship with it; external references
are optional and read per task, without copying text into the clients.
Preserve the attribution and share-alike terms of the Trail of Bits resources.
A static list of CVEs in a skill does not replace an up-to-date database.

## The article as a starting point

The [shared article][article] guided five topics: data access, authorization
on the server, access by ID, secrets and untrusted input.
The kit handles these questions with specific checks:

- PostgreSQL/Supabase uses RLS and policies; Firebase uses Security Rules.
  Privileged roles and server SDKs need controls of their own.
- Hiding a button does not authorize an operation. Test without a session and
  with two users or tenants, including access to another identity's object.
- Variables sent to the bundle are public; server variables are not
  automatically exposed. A confirmed secret requires removal and rotation.
- Input validation, parameterized queries, output encoding, upload controls
  and usage limits address different risks.

The technical references are [RLS][rls], [Firebase Rules][firebase],
[authorization][authz], [secrets][secrets] and [uploads][uploads]. The kit does
not use the article's statistics as proof of the project's security.

[Security in the workflow](security.md) · [Resources](resources.md)

[gitleaks]: https://github.com/gitleaks/gitleaks/tree/v8.30.1
[osv]: https://github.com/google/osv-scanner/tree/v2.7.1
[opengrep]: https://github.com/opengrep/opengrep/tree/v1.33.1
[trivy]: https://github.com/aquasecurity/trivy
[zap]: https://www.zaproxy.org/docs/desktop/start/features/
[devskim]: https://github.com/microsoft/DevSkim
[openai]: https://github.com/openai/skills
[copilot]: https://github.com/github/awesome-copilot
[tob]: https://github.com/trailofbits/skills
[catalog]: ../../../.pbai4devs/external-skills/CATALOG.json
[article]: https://manodeyvin.com.br/p/5-vacilacoes-de-seguranca-que-a-ia
[rls]: https://supabase.com/docs/guides/database/postgres/row-level-security
[firebase]: https://firebase.google.com/docs/rules
[authz]: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
[secrets]: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
[uploads]: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html

[reading-pt]: ../../guides/security-references.md
[reading-en]: security-references.md
[reading-es]: ../../es/guides/security-references.md
