# Changelog

## 2.1.1 — 2026-12-30
- Page: the "Flaws found" table was empty because two elements shared the id `ft`; it now fills.
- Page: the 3D view no longer traps the scroll wheel or one-finger swipes, shows its fallback message when WebGL is missing, and stops drawing while off screen.
- Page: finished I-V readouts clear when the cell or instrument changes; electron paths no longer carry over from the previous geometry; the electron canvas is no longer rebuilt every frame on fractional screen scaling; converged results are no longer recomputed twice a second.
- Low-temperature miss corrected from ≈125 K to ≈145 K. The old search moved in 25 K steps and understated the error.
- Harvester chip: added the BQ25570's 15 µW cold-start requirement (≈590 cm² of cell); only its voltage was checked before.
- Efficiency claims now state the 2 µm source they apply to; a 0.2 µm source reaches ≈8% at about a quarter of the power.
- Disclosed that two published simulations give about twice this model's Ni-63 source output.
- SX1276 current is for +13 dBm, not +14 dBm. SEC citation now links to sec.gov.
- Five new tests (23 in total), including two that check the page's ids.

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
