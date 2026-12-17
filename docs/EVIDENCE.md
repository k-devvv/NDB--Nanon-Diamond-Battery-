# Evidence map: every claim and what backs it

This file lists each claim the project makes, the evidence behind it, and how strong that evidence is. If a claim isn't here, the project doesn't make it.

**Strength levels:**
- **Measured:** compared against a published laboratory measurement.
- **Datasheet:** from a manufacturer's specification.
- **Computed:** follows from published physics or data, but no direct measurement exists for this exact case.
- **Assumption:** a labelled input you can change.

## Physics engines

| Claim | Evidence | Strength | Where to check |
|---|---|---|---|
| Electron backscatter from carbon is reproduced | 5.5% vs 5.7% (Joy database, 3 measured sets) | Measured | `npm test`; validation table; [Joy database](https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc) |
| Electron backscatter from nickel is reproduced | 30.0% vs 30% (Joy database, 2 measured sets) | Measured | same |
| Neubert's carbon values are 8–15% higher than the model | 5.5% / 5.1% vs 6.4% / 5.5% | Measured (a miss, shown openly) | [Neubert 1980](https://doi.org/10.1002/pssa.2210590104) |
| Stopping power matches NIST | CSDA range in diamond at 20 keV: 2.75 µm | Computed (same ICRU-37 formula) | [ESTAR](https://physics.nist.gov/PhysRefData/Star/Text/ESTAR.html) |
| Energy is conserved in transport | Relative error ≈1e-14 | Computed | `npm test` |
| Ni-63 spectrum is right | Mean 17.46 keV vs 17.43 keV reference | Computed | `npm test`; [NIST Ni-63](https://www.nist.gov/node/415036) |

## Device model

| Claim | Evidence | Strength | Where to check |
|---|---|---|---|
| NIMS p-n diode collection vs beam energy | Fitted to 25/73/95/93% at 5–20 keV, rms 4% | Measured (fitted) | [Shimaoka 2020](https://doi.org/10.1063/5.0020135) |
| NIMS fill factor | Fitted with ideality 5: 0.846 vs 0.824–0.864 | Measured (fitted) | same |
| CEA membrane current | 7.24 µA vs 7.12 µA, not tuned | Measured (independent) | [Delfaure 2016](https://doi.org/10.1063/1.4954013) |
| CEA membrane collection and fill factor | 98.8% vs 98%; 0.831 vs 0.80 | Measured (independent) | same |
| Low-temperature collapse | Predicted ≈125 K vs below 100 K measured | Measured (a miss, shown openly) | [Shimaoka 2024](https://doi.org/10.1109/LED.2023.3333803) |
| Ni-63 Schottky cell power | 3.07 vs 3.0 nW/cm², with barrier and doping chosen against this point | Measured (not independent) | [Bormashov 2015](https://onlinelibrary.wiley.com/doi/abs/10.1002/pssa.201532214) |
| Material constants (band gap, dopant energies, mobilities, pair energy) | Each value has a URL and confidence label | Measured / literature | `data/materials.json` |

## Headline findings

| Claim | Evidence | Strength |
|---|---|---|
| A 6 µm membrane collects ≈99% of Ni-63 charge | Engine result; membrane physics checked against CEA's measured 98% | Computed |
| Total efficiency ≈2.9% for both designs | Efficiency chain: energy reaching the diamond × collection × Voc·FF/13 eV | Computed |
| Which design wins can't be decided | Depends on the NIMS diode's dark I-V, which no paper publishes | Computed (stated limit) |
| Power ≈65 nW/cm² of source | 2 µm, 20%-enriched Ni-63 at 21.7 mCi/cm² | Computed |
| Ni-63 doesn't damage diamond | Max beta energy 67 keV is below the ≈145 keV needed to displace carbon | Measured threshold (McLellan 2016, via [arXiv:2509.06517](https://doi.org/10.1021/acs.nanolett.5b05304)) |
| Yield at large area is limited by defects | Defect density and scatter are inputs | Assumption |

## Real-world scenarios

| Claim | Evidence | Strength |
|---|---|---|
| ≈1 cm² runs an RV-3028-C7 clock directly | 45 nA at 3 V; 1.1–5.5 V supply range | Datasheet + computed |
| A BQ25570 alone equals ≈16 cm² of cell output, and needs ≈230 cm² to cold-start | 488 nA typical quiescent at 2.1 V; 15 µW cold start | Datasheet + computed |
| SX1276 sleep alone exceeds the cell's output | 0.2 µA sleep current | Datasheet |
| A 10 cm² power-gated LoRa node sends 0–3.3 messages a day (baseline 2.8) | 29 mA transmit, AN1200.13 airtime, plus assumed 60% conversion, 20 nA gated path and 10 nA capacitor leakage | Datasheet + assumptions (range) |
| A thin-film battery can't carry radio bursts | 300 µA pulse limit vs 29 mA burst | Datasheet |
| Cell power rises in the cold | Device model at −40 °C | Computed |

## The NDB context

| Claim | Evidence | Strength |
|---|---|---|
| The SEC alleged NDB's 2020 lab-test and beta-customer claims were false; final judgments were entered on 9 June 2025 by consent, without NDB admitting or denying the allegations | SEC litigation release 26323 | Official record ([link](https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323)) |
| NDB's site lists a 2030 launch with no cited test results | Company website | Primary source ([ndb.technology](https://ndb.technology/)) |

## What the project does not claim

- That any battery described here has been built or tested by this project.
- That the simulator replaces laboratory measurement. See [SIMULATION_VS_PHYSICAL.md](SIMULATION_VS_PHYSICAL.md).
- Anything about NDB, Inc.'s technology beyond what its own website and the SEC record state.
- Any figure for phones, vehicles or other watt-level loads. A phone needs millions of times more power than a cm² of this cell gives.
