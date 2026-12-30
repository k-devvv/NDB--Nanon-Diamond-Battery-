# Nano diamond battery: a validated virtual lab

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

---

## Key findings

| Question | Answer from the simulator |
|---|---|
| Can charge collection reach 97–99%? | **Yes.** A 6 µm intrinsic diamond membrane with a Pt Schottky contact collects **≈99%** of Ni-63 charge at maximum power. **≈90%** of small cells pass a 97% spec. |
| Does that make a better battery? | **No.** That cell converts only **≈2.9%** of decay energy to electricity, because its voltage is ≈1.6 V. |
| What about the best published diamond diode (NIMS p-n)? | It collects only **≈75%** of Ni-63 charge, and its total efficiency is **2.6–4%**. The exact figure depends on dark I-V data that has never been published. |
| Total efficiency ceiling? | About **3%** with a 2 µm Ni-63 source (≈4% if the NIMS diode's losses are resistive). This is a trade-off, not a fixed ceiling: a 0.2 µm source absorbs less of its own output and reaches **≈8%**, but gives only ≈18 nW/cm². Above about 3 µm, extra nickel adds almost no power. |
| Power density? | Tens of **nanowatts per cm²** for a 2 µm, 20%-enriched Ni-63 source. That is enough for ultra-low-power sensors, not phones or cars. |
| What limits yield at large area? | Killer defects in the diamond. At 19 defects/cm², 1 mm² cells yield ≈73% and 1 cm² cells yield ≈0%. |
| What can it run in the real world? | About 1 cm² runs a 45 nA real-time clock directly for decades. A 10 cm² power-gated LoRa sensor sends ≈4 messages a day. A standard harvester chip (BQ25570) needs ≈57 cm² just to stay awake, and ≈590 cm² to start itself from empty. See [docs/REAL_WORLD_SCENARIOS.md](docs/REAL_WORLD_SCENARIOS.md). |

---

## What's inside

**Three engines, all plain JavaScript (no dependencies):**

- **`src/transport.js`: electron Monte Carlo.**
  - Simulates every elastic collision (Browning's Mott-fitted cross-section) with Joy–Luo / ICRU-37 stopping power, through 1D multilayer stacks.
  - Energy is conserved to ~1e-14.
  - Runs roughly 10,000–20,000 electrons per second in a browser, depending on the computer.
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

**6 of 8 independent predictions land within 10%** of published measurements.

| Reference | Quantity | Published | Simulated | Role |
|---|---|---|---|---|
| Joy database (carbon) | Backscatter, 20 keV | 5.7% | 5.5% | Independent |
| Joy database (nickel) | Backscatter, 20 keV | 30% | 30% | Independent |
| Neubert 1980 (carbon) | Backscatter, 20 / 50 keV | 6.4% / 5.5% | 5.5% / 5.1% | Independent (−15% / −8%) |
| Delfaure 2016 (CEA PIM) | Short-circuit current | 7.12 µA | 7.24 µA | Independent |
| Delfaure 2016 (CEA PIM) | Charge collection / fill factor | 98% / 0.80 | 98.8% / 0.83 | Independent |
| Shimaoka 2024 (NIMS) | Low-temperature collapse | < 100 K | ≈ 145 K | Independent (miss) |
| Shimaoka 2020 (NIMS p-n) | Collection at 5–20 keV, fill factor | (4 + 3 points) | within ±8% | Fitted |
| Bormashov 2015 (TISNCM) | Power at 5 mCi/cm² Ni-63 | 3.0 nW/cm² | 3.07 nW/cm² | Not independent |

![Validation table](media/validation-table.png)

Reproduce the fits from the command line (Node 18+, no dependencies):

```bash
npm test                      # 23 physics, scenario and page tests, ~3 s (also run by CI on every push)
npm run validate:transport    # transport vs backscatter, ranges, Ni-63 emission
npm run validate:nims         # NIMS diode fit and Ni-63 prediction
npm run validate:membrane     # membrane designs, collection and yield
npm run validate:scenarios    # real-world loads: clock, LoRa node, harvester chip
```

---

## What this simulator cannot decide

1. **Which design wins.** The p-n diode and the membrane both sit near 3%. The tie-breaker is the diode's dark I-V curve, which no paper publishes.
2. **Exact efficiency of a real cell.** Barrier height (±0.1 eV moves power by 10–15%), lifetimes, surface recombination, contact thickness and source activity must be measured.
3. **Low-temperature behaviour.** Hopping conduction in heavily doped layers is missing, so the collapse comes at least 45 K too warm (≈145 K against below 100 K measured).
4. **Real lifespan.** Contact and packaging ageing, and C-14 → nitrogen transmutation, aren't modelled.
5. **Real manufacturing yield.** Defect density and process scatter are assumptions.
6. **Carbon-14 cells.** No published C-14 diamond cell has a full I-V curve to validate against.
7. **Ni-63 source output vs thickness.** There is no measured reference. Two published simulations give about 3.2–3.3 µW/cm² per face for a thick pure source, twice the 1.7 found here; that is above even the 2.5 this model gives with scattering switched off, so its own value is kept. If they are right, the efficiencies here are too low.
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

A real cell can match these factors but not beat them under the same assumptions. For a given source thickness and junction, self-absorption, the 13 eV pair cost and the voltage limit are fixed by physics; a thinner source or a higher barrier changes the design, not the rules. The full comparison, effect by effect, along with the calibration loop and the results that would prove the model wrong, is in **[docs/SIMULATION_VS_PHYSICAL.md](docs/SIMULATION_VS_PHYSICAL.md)**.

---

## Project history

- **v1 (`legacy/v1-lab.html`):** a first quick simulation built on straight-line electrons, a made-up surface-loss curve and a forced voltage. Kept for transparency; superseded.
- **Round 1 critique:** every fudge factor was listed and replaced with physics. Subagents gathered 18 published benchmarks, 24 instrument specs, and a scattering Monte Carlo.
- **Round 2 red-team audit:** found an inverted carrier direction in Schottky cells, a fill-factor fitting artefact, a "fully depleted" membrane that wasn't, and an overstated validation count. All fixed; see the flaws table in the app.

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
validation/  validate_transport.js · refit.js · memb.js · scenarios.js    (reproducible fits)
test/        smoke.js                                     (physics smoke tests, run by CI)
docs/        SIMULATION_VS_PHYSICAL.md · REAL_WORLD_SCENARIOS.md · EVIDENCE.md
media/       screenshots, GIFs and walkthrough video
legacy/      v1-lab.html (first version, superseded)
```

## Evidence

Every claim in this README is mapped to its evidence (published measurement, datasheet, computation or labelled assumption) in **[docs/EVIDENCE.md](docs/EVIDENCE.md)**. Misses are listed alongside matches.

## Sources

- Shimaoka et al. 2020, ultrahigh conversion efficiency of a diamond p-n betavoltaic (NIMS): <https://hal.science/hal-04094877v1/document>
- Shimaoka et al. 2024, temperature dependence: <https://ui.adsabs.harvard.edu/abs/2024IEDL...45...96S/abstract>
- Delfaure et al. 2016, single-crystal diamond PIM betavoltaic (CEA): <https://www.osti.gov/biblio/22590816>
- Bormashov et al. 2015, Ni-63 Schottky microbattery (TISNCM): <https://onlinelibrary.wiley.com/doi/abs/10.1002/pssa.201532214>
- Bormashov et al. 2018, 200-cell Ni-63 diamond battery: <https://www.sciencedirect.com/science/article/abs/pii/S0925963517307495>
- Joy, *A Database of Electron–Solid Interactions*: <https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc>
- Neubert & Rogaschewski 1980, backscatter coefficients: <https://www.ge.infn.it/geant4/temp/mincheol/neubert_1980.pdf>
- NIST ESTAR stopping powers (KAERI mirror): <https://atom.kaeri.re.kr/cgi-bin/w3estar?m=6>
- Belghachi et al. 2019, Ni-63 source model: <https://arxiv.org/abs/1903.09098>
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
