# ReleaseNote — Changelog Generator from Git History for VS Code

Turn your git history into release notes, without leaving the editor.
Everything runs locally with your own `git` — no servers, no uploads.

## Features

- **Preview Release Notes (Since Last Tag)** — automatically finds the latest
  tag and groups commits since then into Keep a Changelog sections
  (Added / Changed / Fixed / …), with BREAKING changes flagged
- Understands Conventional Commits (`feat:`, `fix(scope):`, `feat!:`)
- **Preview Custom Range (Pro)** — pick any from/to refs (tags, branches, commits)
- **Write to CHANGELOG.md (Pro)** — inserts the new section at the top of your
  changelog, or creates the file with the standard header

## Free vs Pro

| Feature | Free | Pro |
|---|:---:|:---:|
| Preview notes since last tag | ✓ | ✓ |
| Custom from/to range preview | — | ✓ |
| Write into CHANGELOG.md | — | ✓ |

Pro is a one-time purchase licence sold through Gumroad:
<https://tabulane.gumroad.com/l/releasenote-pro>. Buy the licence there,
then run **ReleaseNote: Activate License Key** and paste the key from your receipt.
The Marketplace listing itself never asks for your legal name or address.

## Commands

- `ReleaseNote: Preview Release Notes (Since Last Tag)`
- `ReleaseNote: Preview Custom Range (Pro)`
- `ReleaseNote: Write to CHANGELOG.md (Pro)`
- `ReleaseNote: Activate License Key`
- `ReleaseNote: Show License Status`

## Privacy

- Git history is read locally; nothing is uploaded anywhere.
- The only network request is license verification against Gumroad.
- The license key is stored in VS Code **SecretStorage**.
- Gumroad is the merchant of record; buyers see only the store/profile name
  and a support email.

## License & Terms

The source code in this repository is MIT licensed (see `LICENSE`).

Pro features are commercial software licensed to the purchaser through Gumroad:
one license key per purchaser (or per seat, where seat purchase is enabled),
for use on your own machines. Redistributing the packaged extension (.vsix),
sharing or reselling license keys, and removing copyright notices are not
permitted. Gumroad can revoke keys for purchases that are refunded or charged back.

## More from Tabulane

- [DataConvert](https://marketplace.visualstudio.com/items?itemName=tabulane.dataconvert) — Convert JSON, CSV, TSV and YAML locally.
- [MdTable](https://marketplace.visualstudio.com/items?itemName=tabulane.mdtable) — Format and convert Markdown tables.
- [EnvManager](https://marketplace.visualstudio.com/items?itemName=tabulane.envmanager-pro) — Mask and validate .env files.
- [RegexLab](https://marketplace.visualstudio.com/items?itemName=tabulane.regexlab) — Test regex, highlight matches and generate code.
- [CronExplain](https://marketplace.visualstudio.com/items?itemName=tabulane.cronexplain) — Explain cron expressions and preview next runs.
- [PortDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.portdeck) — See listening ports and free busy ports.
- [DriftGuard](https://marketplace.visualstudio.com/items?itemName=tabulane.driftguard) — Scan for leaked secrets and .env drift.
- [AiCommitMate](https://marketplace.visualstudio.com/items?itemName=tabulane.aicommitmate) — Generate commit messages from your staged diff (BYOK AI).
- [ApiDeck](https://marketplace.visualstudio.com/items?itemName=tabulane.apideck-runner) — Run .http requests and inspect API responses.
- [LogLens](https://marketplace.visualstudio.com/items?itemName=tabulane.loglens-plus) — Filter, summarize and export log files.
- [TeamConfigSync](https://marketplace.visualstudio.com/items?itemName=tabulane.teamconfigsync) — Share and compare VS Code settings with your team.
- [UpdateRadar](https://marketplace.visualstudio.com/items?itemName=tabulane.updateradar) — Check npm dependencies against the registry.

All run locally, with optional Pro licenses via Gumroad.
