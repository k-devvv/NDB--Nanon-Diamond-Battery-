# Governance

This project is a research simulation maintained by one person and built with AI assistance. This file sets out who decides what, how claims are checked before they enter the repository, and how mistakes are corrected.

## Roles

| Role | Who | Responsibilities | May not |
|---|---|---|---|
| **Maintainer** | k-devvv (human) | Final say on every merge, release and public statement; owns the repository settings; accepts or rejects review outcomes | Delegate merge authority to an AI agent |
| **Lead author / integrator** | Claude (Anthropic AI model) | Writes code, documents and the paper; runs simulations; integrates reviews; opens pull requests for the maintainer | Merge to `main` without the maintainer's approval; present itself or other agents as human experts |
| **Literature and data agent** | AI subagent | Finds published measurements and material constants; records each with a URL and confidence label in `data/*.json` | Invent or estimate a number without marking it `derived` or `uncertain` |
| **Instrument and facility agent** | AI subagent | Collects instrument specifications from maker datasheets; records what each limit means for a simulated measurement | Use marketing claims as specifications |
| **Transport engineer agent** | AI subagent | Builds and validates the electron Monte Carlo against reference data | Add calibration factors without a stated physical reason |
| **Red-team reviewers (two or more, independent)** | AI subagents, each with a stated expertise area (device physics, radiation transport, power electronics, research integrity) | Attack code, claims and the paper; reproduce results; report problems ranked by severity | See each other's reports before submitting their own |
| **Research-integrity auditor** | AI subagent | Rates every cited source (peer reviewed, official record, datasheet, mirror, simulation, marketing claim); finds primary links and DOIs; flags claims resting on weak sources | Change repository content directly |
| **Contributors** | Anyone | Open issues and pull requests following [CONTRIBUTING.md](CONTRIBUTING.md) | Merge their own pull requests |

AI agents are described by role and expertise area only. They are not people and have no years of experience; their work is checked by tests, by independent review and by the maintainer.

## Review gates

A change reaches `main` only after passing the gates that apply to it.

| Change | Gate |
|---|---|
| Any code | `npm test` passes in CI |
| A new number | Source URL and confidence label in `data/*.json` or the document that uses it |
| A new validation row | Labelled fitted, consistency check, or independent prediction; only independent rows count in headlines |
| A headline claim (README, paper, social posts) | Listed in [docs/EVIDENCE.md](docs/EVIDENCE.md) with its evidence level |
| A physics model change | Re-run of the validation table, with changed rows reported in the pull request |
| The research paper | At least two independent adversarial reviews, a written response to every major comment, and the maintainer's approval |

## Evidence levels

From strongest to weakest:
1. Peer-reviewed measurement or official primary record.
2. Manufacturer datasheet.
3. Computation from validated models.
4. Preprint or simulation by others.
5. Labelled assumption.

A claim is never stated more strongly than its weakest supporting link.

## Corrections

- Errors are fixed in a pull request that names the error, its effect on results, and the fix.
- Corrections are logged in [CHANGELOG.md](CHANGELOG.md). Retracted claims stay visible there.
- Reviewer reports and responses for the paper are kept in `docs/paper/reviews/`.

## Independence and conflicts of interest

- The project has no funding and no commercial relationship with any company named in it, including NDB, Inc., Arkenlight, Betavolt and the instrument and component makers.
- Statements about NDB, Inc. are limited to its own website and the SEC record.

## Safety scope

The project covers device physics, electron transport, measurement and system design. It does not include, and will not accept, procedures for producing, enriching, extracting or handling radioactive material.

## Decisions log

| Date | Decision |
|---|---|
| 2026-12-17 | Adopt evidence levels and validation-row labels after the second red-team audit found the original "11 of 16" headline overstated |
| 2026-12-17 | Require two independent adversarial reviews before the paper is added |
| 2026-12-17 | Both reviews returned major revision; all major comments accepted. Isotope-cell misses are reported, not fitted away |
| 2026-12-17 | Source audit adopted: primary DOIs or official pages only; AI-generated summaries and Wikipedia are not citable |
