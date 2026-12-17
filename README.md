# Nano diamond battery: an open virtual lab, checked against experiment

[![Physics tests](https://github.com/k-devvv/NDB--Nanon-Diamond-Battery-/actions/workflows/test.yml/badge.svg)](https://github.com/k-devvv/NDB--Nanon-Diamond-Battery-/actions/workflows/test.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) ![No dependencies](https://img.shields.io/badge/dependencies-none-brightgreen.svg)

A real-time virtual laboratory for **diamond betavoltaic ("nuclear diamond") batteries**: cells that turn the beta decay of nickel-63 or carbon-14 into electricity using a diamond diode.

It started as a critique of NDB, Inc.'s "1,000-year nano diamond battery" claims and grew into an open simulator. The simulator is checked against published laboratory measurements, and its own limits are listed.

**▶ Live lab:** <https://k-devvv.github.io/NDB--Nanon-Diamond-Battery-/> (runs in the browser; no install)

> **Research simulation only.** This is not a working battery and not a product. The project is **not affiliated with NDB, Inc.** Real radioisotope work needs licensed facilities.

![Diamond battery lab overview](media/lab-overview.png)

| Live Monte Carlo of Ni-63 electrons | Tour of the 3D lab stations |
|---|---|
| ![Electron trajectories](media/monte-carlo-live.gif) | ![3D lab tour](media/lab-tour.gif) |

🎥 **Walkthrough video:** [media/walkthrough.mp4](media/walkthrough.mp4) (95 s: source prep, EBIC sweep, I-V sweep, production batch, alpha spectrum, validation)

📄 **Research paper (v0.2, revised after two adversarial reviews):** [docs/paper/paper.md](docs/paper/paper.md): *Where the energy goes in diamond betavoltaics*. See also the [reviews and responses](docs/paper/RESPONSE.md), the [source credibility audit](docs/SOURCE_AUDIT.md), [governance](GOVERNANCE.md) and the [status and roadmap](ROADMAP.md).

---

## Key findings

| Question | Answer from the simulator |
|---|---|
| Can charge collection reach 97–99%? | **Yes.** A 6 µm intrinsic diamond membrane with a Pt Schottky contact collects **≈99%** of Ni-63 charge at maximum power. **≈90%** of small cells pass a 97% spec. |
| Does that make a better battery? | **No.** That cell converts only **≈2.9%** of decay energy to electricity. The voltage per 13 eV pair is the largest loss, and the least certain: real Ni-63 cells measured so far run at ≈1.0–1.1 V, against ≈1.6 V in the model. |
| What about the best published diamond diode (NIMS p-n)? | It collects only **≈75%** of Ni-63 charge, and its total efficiency is **2.6–4%**. The exact figure depends on dark I-V data that has never been published. |
| Total efficiency ceiling? | About **3–5%** for real designs. Each electron-hole pair costs ≈13 eV, and the cells give 1.6–4.3 V. |
| Power density? | Tens of **nanowatts per cm²** for a 2 µm, 20%-enriched Ni-63 source. Stacked, ≈50 µW/cm³ with 6 µm converters and ≈140 µW/cm³ with 1 µm converters (thinner than any demonstrated). Real stacks so far: ≈10 µW/cm³. Enough for ultra-low-power sensors, not phones or cars. |
| What limits yield at large area? | Killer defects in the diamond. At 19 defects/cm², 1 mm² cells yield ≈73% and 1 cm² cells yield ≈0%. |
| What can it run in the real world? | About 1 cm² runs a 45 nA real-time clock directly for decades. A 10 cm² power-gated LoRa sensor sends 0–3.3 messages a day, depending on storage leakage and converter efficiency. A standard harvester chip (BQ25570) alone uses as much as ≈16 cm² produces, and needs ≈230 cm² to cold-start. See [docs/REAL_WORLD_SCENARIOS.md](docs/REAL_WORLD_SCENARIOS.md). |
| Is C-14 inside the diamond a good idea? | Each decay leaves a nitrogen atom in the lattice. At 1% C-14 that passes 1 ppm in 300 days, so keep C-14 in a separate source layer (as Bristol/UKAEA do). See the paper, Section 3.4. |

---

## What's inside

**Three engines, all plain JavaScript (no dependencies):**

- **`src/transport.js`: electron Monte Carlo.**
  - Simulates every elastic collision (Browning's Mott-fitted cross-section) with Joy–Luo / ICRU-37 stopping power, through 1D multilayer stacks.
  - Energy is conserved to ~1e-14.
  - Runs about 20,000 electrons per second in a browser.
- **`src/device.js`: diamond diode physics.**
  - Built-in voltage from Fermi levels, with incomplete ionisation of the deep dopants (B 0.37 eV, P 0.57 eV).
  - Collection through Donolato reciprocity: two-carrier Hecht trapping in the depletion region, and analytic diffusion with surface recombination elsewhere.
  - Dark current from SRH recombination, thermionic emission and a fitted diode term.
  - Series resistance with dopant freeze-out, and full temperature dependence.
- **`src/sim.js`:** connects the source, contacts and converter geometry to the two engines.
- **`src/scenario.js`:** runs the cell against datasheet loads (clock, LoRa radio, harvester chip, thin-film battery) with LoRa airtime from Semtech's formula.

**The 3D lab (`web/`)** places real instruments at seven stations:

| Station | Instruments modelled | What you can run |
|---|---|---|
| Glovebox | MBRAUN glovebox, Hidex 300 SL LSC | Isotope, thickness, enrichment → activity (mCi/cm²) |
| MPCVD reactor | Seki SDS6K, Element Six substrates | Diode presets, doping, lifetime, barrier, temperature |
| Probe station | Lake Shore CRX-VF, Keithley 4200A-SCS, Keysight B2987B | I-V sweeps with real offsets, noise and settling time |
| SEM + EBIC | ZEISS GeminiSEM 450, Kleindiek EBIC | Beam-energy sweep 2–30 keV vs published data |
| Alpha chain | ORTEC Am-241 source, Cremat CR-110, MCA | Pulse-height spectrum and Hecht bias scan |
| Production | Wafer-level test | 500-cell batch with process scatter and defects, 100-year ageing |
| Field test | RV-3028-C7 clock, SX1276 LoRa radio, BQ25570, EnerChip CBC050 | Datasheet loads vs. cell area, years, temperature and radio settings |
| Validation | n/a | Re-runs published experiments live |

![KPIs for the membrane design](media/kpis-membrane.png)
![I-V and EBIC results](media/iv-and-ebic.png)
![Energy budget and batch yield](media/budget-and-batch.png)

| Field test: real parts, real loads | Messages per day vs. source area |
|---|---|
| ![Field test panel](media/field-test-panel.png) | ![Field test chart](media/field-test-chart.png) |

---

## Validation

Every row is labelled honestly:

- **Fitted:** the row sets a parameter, as a lab would from EBIC or I-V data.
- **Weak or consistency check:** the row can't really fail.
- **Independent prediction:** the row was never tuned.

**Electron transport:** 3 of 4 independent backscatter measurements within 10%. **Device:** after fitting, it reproduces electron-beam results, but **against the real Ni-63 cells we could model it over-predicts power by ≈2.5×**, almost all from voltage. That miss is reported, not tuned away; see the [paper](docs/paper/paper.md#31-how-well-does-the-model-agree-with-experiment).

| Reference | Quantity | Published | Simulated | Role |
|---|---|---|---|---|
| Joy database (carbon) | Backscatter, 20 keV | 5.7% | 5.5% | Independent |
| Joy database (nickel) | Backscatter, 20 keV | 30% | 30% | Independent |
| Neubert 1980 (carbon) | Backscatter, 20 / 50 keV | 6.4% / 5.5% | 5.5% / 5.1% | Independent (−15% / −8%) |
| Delfaure 2016 (CEA PIM) | Short-circuit current | 7.12 µA | 7.24 µA | Independent |
| Delfaure 2016 (CEA PIM) | Charge collection / fill factor | 98% / 0.80 | 98.8% / 0.83 | Same measurement as current / consistency (fitted barrier) |
| Shimaoka 2024 (NIMS) | Low-temperature collapse | < 100 K | ≈ 125 K | Weak check: different observables (miss) |
| Shimaoka 2020 (NIMS p-n) | Collection at 5–20 keV, fill factor | (4 + 3 points) | within ±8% | Fitted |
| Bormashov 2015 (TISNCM) | Power at 5 mCi/cm² Ni-63 | 3.0 nW/cm² | 3.07 nW/cm² | Not independent (fitted) |
| **Bormashov 2018 (200-cell stack)** | **Power density, 24% Ni-63** | **≈10 µW/cm³ (packaged)** | **24.9 µW/cm³ (active stack)** | **Independent: ≈2.5× high** |

![Validation table](media/validation-table.png)

Reproduce the fits from the command line (Node 18+, no dependencies):

```bash
npm test                      # 24 physics, scenario and design-study tests, ~2 s (also run by CI on every push)
npm run validate:transport    # transport vs backscatter, ranges, Ni-63 emission
npm run validate:nims         # NIMS diode fit and Ni-63 prediction
npm run validate:membrane     # membrane designs, collection and yield
npm run validate:scenarios    # real-world loads: clock, LoRa node, harvester chip, with sensitivity
npm run validate:design       # paper design study: periodic stacks, C-14, sensitivity (~75 s)
```

---

## What this simulator cannot decide

1. **Which design wins.** The p-n diode and the membrane both sit near 3%. The tie-breaker is the diode's dark I-V curve, which no paper publishes.
2. **Exact efficiency of a real cell.** Barrier height (±0.1 eV moves power by 10–15%), lifetimes, surface recombination, contact thickness and source activity must be measured.
3. **Low-temperature behaviour.** Hopping conduction in heavily doped layers is missing, so the collapse comes about 25 K too warm.
4. **Real lifespan.** Contact and packaging ageing, and C-14 → nitrogen transmutation, aren't modelled.
5. **Real manufacturing yield.** Defect density and process scatter are assumptions.
6. **Carbon-14 cells.** No published C-14 diamond cell has a full I-V curve to validate against.
7. **Ni-63 source output vs thickness.** There is no measured reference; the only published value is another simulation.
8. **Engine limits.** Geometry is 1D, with no energy-loss straggling or secondary electrons.
9. **Anything non-technical.** Cost, licensing, isotope supply and the market are out of scope.

---

## Simulation vs physical lab

The simulator and a real lab follow the same physics, so they converge through measurement. Total efficiency splits into three factors:

| Factor | PIM membrane | NIMS p-n | Real-lab measurement that pins it |
|---|---|---|---|
| Share of decay energy reaching the diamond | 25.5% | 23.0% | Source assay and emission measurement |
| Charge collection at maximum power | 99.3% | 73.9% | SEM-EBIC sweep, alpha CCE |
| Energy delivered per pair (Voc·FF ÷ 13 eV) | 11.4% | 17.0% | Dark and isotope I-V |
| **Total efficiency** | **2.89%** | **2.94%** | Isotope I-V ÷ decay power |

A real cell can match these factors but not beat them under the same assumptions. Self-absorption, the 13 eV pair cost and the junction voltage limit are fixed by physics. The full comparison, effect by effect, along with the calibration loop and the results that would prove the model wrong, is in **[docs/SIMULATION_VS_PHYSICAL.md](docs/SIMULATION_VS_PHYSICAL.md)**.

---

## Project history

- **v1 (`legacy/v1-lab.html`):** a first quick simulation built on straight-line electrons, a made-up surface-loss curve and a forced voltage. Kept for transparency; superseded.
- **Round 1 critique:** every fudge factor was listed and replaced with physics. Subagents gathered 18 published benchmarks, 24 instrument specs, and a scattering Monte Carlo.
- **Round 2 red-team audit:** found an inverted carrier direction in Schottky cells, a fill-factor fitting artefact, a "fully depleted" membrane that wasn't, and an overstated validation count. All fixed; see the flaws table in the app.
- **Round 3 (v2.2):** a research paper, attacked by two independent AI reviewers before publication. They found wrong stack boundary conditions, unrealistic enrichment, an overstated validation count and missing system losses. All accepted and recomputed. A source audit replaced mirror links with DOIs. Governance rules added.

---

## Run it

- **Local server (recommended):** `npm run serve`, then open `/web/` in a browser.
- **Directly:** open `web/index.html`. It needs an internet connection to load three.js from a CDN; everything else is local.
- **GitHub Pages:** enable Pages on this repo and open `/web/`.

## Repository layout

```
src/         transport.js · device.js · sim.js · scenario.js   (simulation engines)
web/         index.html · app.js                    (3D virtual lab)
data/        benchmarks.json · materials.json · lab.json   (sourced reference data)
validation/  validate_transport.js · refit.js · memb.js · scenarios.js · design_study.js   (reproducible runs)
test/        smoke.js                                     (physics smoke tests, run by CI)
docs/        SIMULATION_VS_PHYSICAL.md · REAL_WORLD_SCENARIOS.md · EVIDENCE.md · SOURCE_AUDIT.md · references.bib
docs/paper/  paper.md · RESPONSE.md · reviews/ · figures/ · scripts/
media/       screenshots, GIFs and walkthrough video
legacy/      v1-lab.html (first version, superseded)
```

## Evidence

Every claim in this README is mapped to its evidence (published measurement, datasheet, computation or labelled assumption) in **[docs/EVIDENCE.md](docs/EVIDENCE.md)**. Misses are listed alongside matches.

## Sources

- Shimaoka et al. 2020, ultrahigh conversion efficiency of a diamond p-n betavoltaic (NIMS): <https://doi.org/10.1063/5.0020135>
- Shimaoka et al. 2024, temperature dependence: <https://doi.org/10.1109/LED.2023.3333803>
- Delfaure et al. 2016, single-crystal diamond PIM betavoltaic (CEA): <https://doi.org/10.1063/1.4954013>
- Bormashov et al. 2015, Ni-63 Schottky microbattery (TISNCM): <https://onlinelibrary.wiley.com/doi/abs/10.1002/pssa.201532214>
- Bormashov et al. 2018, 200-cell Ni-63 diamond battery: <https://www.sciencedirect.com/science/article/abs/pii/S0925963517307495>
- Joy, *A Database of Electron–Solid Interactions*: <https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc>
- Neubert & Rogaschewski 1980, backscatter coefficients: <https://doi.org/10.1002/pssa.2210590104>
- NIST ESTAR stopping powers (KAERI mirror): <https://physics.nist.gov/PhysRefData/Star/Text/ESTAR.html>
- Belghachi et al. 2019, Ni-63 source model: <https://doi.org/10.12693/APhysPolA.137.324>
- Hirano et al. 2018, scCVD diamond µτ by alpha CCE: <https://onlinelibrary.wiley.com/doi/full/10.1002/pssa.201800333>
- Micro Crystal RV-3028-C7, Semtech SX1276, TI BQ25570 and Cymbet CBC050 datasheets: linked in [docs/REAL_WORLD_SCENARIOS.md](docs/REAL_WORLD_SCENARIOS.md)
- SEC litigation release 26323 on NDB, Inc. (2025): <https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323>

Every number in `data/*.json` carries its own source URL and a confidence label.

## Contributing

Corrections backed by papers are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the ground rules (every number needs a source, no fudge factors, keep `npm test` green) and a list of good first contributions. Issue templates cover bugs, physics corrections and new experimental data.

## Citing

GitHub's **"Cite this repository"** button uses [CITATION.cff](CITATION.cff). Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Credits and licence

Built with AI assistance (Claude), using subagents for the literature review, instrument research, the transport engine and red-team audits. Code is released under the [MIT License](LICENSE). Published data belongs to its authors and is cited, not redistributed.
