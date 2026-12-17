# Changelog

## 2.2.0 — 2026-12-17
- **Research paper** (`docs/paper/paper.md`, v0.2): *Where the energy goes in diamond betavoltaics*. Draft v0.1 was attacked by two independent AI reviewers; both asked for major revision. Every major comment was accepted, and changed numbers were recomputed rather than reworded. Reviews and point-by-point responses are in `docs/paper/`.
- `validation/design_study.js`: periodic-stack transport (the v0.1 draft wrongly used isolated cells), seed-to-seed error bars, realistic enrichment, out-of-sample Bormashov 2018 stack check, and lifetime and shunt sensitivity. C-14 encapsulated vs in-lattice comparison and transmutation timescales.
- **Honest validation:** against real Ni-63 cells the device model over-predicts power by ≈2.5× (voltage too high). This is now stated in the README, app and paper. Delfaure collection and fill factor are no longer counted as separate independent predictions. The Shimaoka 2024 temperature row is now a weak check.
- **Field test:** SX1276 corrected to 29 mA at +13 dBm; BQ25570 cold start (15 µW) added; chip-only area reported separately (≈16 cm²); burst-capacitor leakage added as an input. Message rate is now a range (0–3.3/day for 10 cm²). New sliders for converter efficiency, gated-path current and capacitor leakage.
- **Bug fix:** the web app used one element id for both the temperature slider and the "flaws fixed" table, so the table never rendered.
- **Source audit** (`docs/SOURCE_AUDIT.md`, `docs/references.bib`): every cited source rated; mirror, preprint and index links replaced with DOIs or official pages; pofolia and Wikipedia removed; Ni-63 decay data re-sourced to NNDC and NIST; SEC wording now says judgments were by consent without admitting or denying.
- `GOVERNANCE.md` (roles, review gates, evidence levels) and `ROADMAP.md` (what is fixed and what is not).
- 24 tests (was 18).

## 2.1.0 — 2026-12-17
- Field-test station and `src/scenario.js`: the cell against datasheet loads (RV-3028-C7 clock, SX1276 LoRa radio, BQ25570 harvester chip, EnerChip CBC050 storage), with temperature, decay and LoRa airtime.
- `docs/REAL_WORLD_SCENARIOS.md` and `docs/EVIDENCE.md` (claim-by-claim evidence map).
- Live Monte Carlo throughput readout (electrons per second).
- Root `index.html` so GitHub Pages opens the lab directly.
- Four scenario tests (18 in total); refreshed screenshots, tour GIF and walkthrough video.

## 2.0.1 — 2026-12-17
- Physics smoke tests (`npm test`) and a GitHub Actions workflow running them on every push and pull request.
- `package.json` with scripts for tests, validation and a local server.
- Contributing guide, code of conduct, issue and pull-request templates, citation file.
- Warning banner on the superseded v1 page.

## 2.0.0 — 2026-12-17
- Single-scattering electron Monte Carlo (Browning Mott-fitted elastic scattering, Joy–Luo / ICRU-37 stopping power).
- Physics-based diamond device model: incomplete ionisation, Donolato collection, Hecht trapping, SRH and thermionic dark current, freeze-out series resistance, temperature dependence.
- 3D virtual lab with seven stations and datasheet-limited instruments.
- Live validation against Shimaoka 2020/2024, Delfaure 2016, Bormashov 2015, Joy's database, Neubert 1980 and ESTAR.
- Two red-team audits; fixes for Schottky carrier direction, fill-factor fitting, membrane depletion and an overstated validation count.
- `docs/SIMULATION_VS_PHYSICAL.md`: efficiency chain, sim-to-real differences and calibration plan.

## 1.0.0 — 2026-12-17
- First simulation (`legacy/v1-lab.html`): straight-line electrons, an assumed surface-loss curve and a forced voltage. Superseded.
