# Simulation vs physical lab: where they differ and how they converge

The simulator and a real lab obey the same physics: beta decay, electron scattering, pair creation in diamond and diode behaviour. They differ because the simulator leaves some effects out and guesses some parameters that a lab has to measure. Each measurement in a real lab replaces one guess, so the two results close in on each other. For the same source and the same material parameters, a real cell should not beat the simulator. A better parameter than the one assumed here (a longer lifetime, a higher barrier, a thinner source) would move the limit itself.

This document compares the two step by step, using the published papers in [`data/benchmarks.json`](../data/benchmarks.json).

---

## 1. The efficiency chain

A betavoltaic cell's total efficiency is the product of three factors:

```
η_total = f_diamond × CCE × (q · Voc · FF / ε_pair)
```

- **f_diamond**: the share of all decay energy that ends up deposited in the diamond.
- **CCE**: the share of electron-hole pairs created there that reach the contacts, at the maximum-power voltage.
- **q·Voc·FF/ε_pair**: how much electrical energy each collected pair delivers. The pair costs ε_pair ≈ 13 eV to create.

Simulated values for a 2 µm, 20%-enriched Ni-63 source (21.7 mCi/cm²) between two diamond cells:

| Factor | PIM membrane 6 µm | NIMS p-n diode | What sets it | Real-lab measurement that pins it |
|---|---|---|---|---|
| f_diamond | 25.5% | 23.0% | Self-absorption in the nickel (72%), contacts (0.5–1%), escape (1.6–3.4%) | Calibrated emission measurement of the source, plus activity assay |
| CCE at maximum power | 99.3% | 73.9% | Depleted width, carrier lifetime, surface recombination, dead layer | SEM-EBIC beam-energy sweep, alpha-particle CCE |
| q·Voc·FF/ε_pair | 11.4% | 17.0% | Built-in voltage, dark current, ideality, fill factor | Dark I-V and isotope I-V on a femtoamp meter |
| **η_total** | **2.89%** | **2.94%** | Product of the three | Isotope I-V ÷ assayed decay power |
| Power (two cells) | 64.7 nW/cm² | 65.8 nW/cm² | | |

**What this says about the gap.** In a real cell, each factor can only be *equal to or lower than* its simulated value under the same assumptions. Self-absorption, scattering losses and the 13 eV pair cost are physics, not choices. Most of the difference between a real cell and the simulator will therefore show up as *lower* numbers, and each measurement tells you which factor lost them.

---

## 2. Where physical and simulated results will differ

| Effect | In the simulator | In a real lab | Expected direction | Basis |
|---|---|---|---|---|
| Electron scattering | Single-scattering Monte Carlo, continuous energy loss, 1D slabs | Energy-loss straggling, secondary electrons, rough interfaces | Depth profile slightly shifted; small effect on fully depleted cells | Transport validation: backscatter within 0–4% of Joy's database, 8–15% under Neubert 1980 |
| Source quality | Uniform, dense Ni-63 layer in direct contact with the contact metal | Plated layers vary in thickness, oxidise and leave gaps to the diamond | Lower f_diamond in practice; size unknown until measured | Plating non-uniformity and the source–device gap dominate run-to-run spread (lab.json, activity calibration) |
| Source activity | Computed from thickness × enrichment | Assayed against NIST SRM 4226d (±0.84%) | Small once assayed; large if taken from a supplier label | NIST SRM 4226d |
| Surface recombination | One fitted value (1e4 cm/s) | Depends on surface termination (hydrogen vs oxygen) and processing | Can vary by orders of magnitude; matters most for shallow Ni-63 deposition | Fitted to Shimaoka 2020; only one literature value found (2.5e5 cm/s) |
| Trapping and polarisation | Constant lifetime, no space charge | Trapped charge builds up under irradiation and changes the field over minutes to hours | Real CCE may drift, then settle | Known from diamond detector practice (Hirano 2018, alpha CCE) |
| Dark current and ideality | Fitted at SEM beam currents (≈µA/cm²), extrapolated to Ni-63 currents (≈nA/cm²) | Defect-assisted leakage at nA levels is unknown | Biggest single uncertainty in Voc (several tenths of a volt) | Shimaoka 2020 gives Voc and FF only at beam currents; no paper gives dark I-V |
| Fill factor | Follows from the fitted ideality | Shimaoka 0.82–0.86, Delfaure 0.80 | Simulator within ±4% after fitting | Validation table |
| Low temperature | Dopant freeze-out without hopping conduction | Heavily doped layers conduct by hopping | Simulator too pessimistic below ~150 K | Shimaoka 2024: efficiency holds to ~100 K |
| Device geometry | 1D, infinite plane | Small mesas with edges | Edge leakage lowers Voc on small devices | Shimaoka mesa 240 µm |
| Measurement | Datasheet noise, offset and settling built in | Real cables, guarding and vibration add more | Real readings noisier at the pA level | Keithley 4200A-SCS, Keysight B2987B, Lake Shore CRX-VF specs (lab.json) |
| Radiation damage | None for Ni-63 | Ni-63 betas (max 67 keV) sit below the ~145 keV needed to displace carbon | Agreement expected: no lattice damage from Ni-63 | McLellan 2016 displacement threshold (via materials.json) |
| Long-term ageing | Isotope decay only | Contact oxidation, delamination, packaging | Real output falls faster than decay alone | No published long-term diamond betavoltaic data |
| Yield | Assumed defect density (19/cm²) and process scatter | Set by substrate dislocations and fab process | Could be much better or worse | No published yield data |

---

## 3. Why the two converge

Three pieces of physics are the same in both worlds and bound every real result:

1. **Decay power is fixed by nuclear data.** Activity × mean beta energy (Ni-63: 17.4 keV mean, 100.1-year half-life) gives the same input power in the simulator and on the bench. Once the source is assayed, there is no free parameter left here.
2. **Each pair costs ≈13 eV in diamond.** This caps current at `q × (energy deposited) / 13 eV`, even with perfect collection. A real cell can only fall short of it.
3. **Voltage is capped by the junction.** Voc < Vbi < E_gap (5.47 eV). Diamond p-n junctions reach Vbi ≈ 4.7 V and Schottky contacts ≈1.9 V in this model, consistent with the 4.26 V and 1.85 V measured by Shimaoka and Delfaure.

So for a given design the simulator gives upper bounds, and a real cell lands somewhere below them. Calibration is the process of finding out where, one factor at a time. Once a real cell has been through the measurements below, the simulator's job is no longer to guess. It predicts the *next* design with the measured parameters in place. That is where it has already worked: for the CEA membrane it predicted current within 2% and fill factor within 4% without being tuned to them.

---

## 4. Calibration loop

```mermaid
flowchart LR
  A[Simulate design] --> B[Fabricate cell]
  B --> C[Measure: activity, C-V, dark I-V, EBIC, alpha CCE]
  C --> D[Update model parameters]
  D --> E[Predict isotope I-V]
  E --> F[Measure isotope I-V]
  F -->|gap > 10%| G[Find which factor missed]
  G --> D
  F -->|gap ≤ 10%| H[Use model to design next cell]
  H --> A
```

| Step | Instrument (from the lab) | What it measures | Simulator parameter it replaces |
|---|---|---|---|
| 1 | Hidex 300 SL LSC with NIST SRM 4226d | Source activity | Thickness × enrichment |
| 2 | Calibrated detector or calorimeter | Energy leaving the source | Transport self-absorption check (f_diamond) |
| 3 | C-V on the 4200A-SCS | Doping, built-in voltage | N2, Vbi |
| 4 | Keysight B2987B, dark I-V | Dark current, ideality, shunt | J0, ideality, Rsh |
| 5 | ZEISS GeminiSEM + Kleindiek EBIC, 2–30 keV sweep | Lifetime, surface recombination, dead layer | τ, Sf, t0 (as done for Shimaoka 2020) |
| 6 | Am-241 + CR-110 + MCA, bias scan | µτ of holes and electrons | Hecht trapping lengths |
| 7 | Isotope I-V on the probe station | Isc, Voc, FF, Pmax | **None.** This is the first true test of the prediction |
| 8 | Temperature sweep (10–420 K) and long-term monitoring | Freeze-out, drift, ageing | Temperature and ageing models |

Steps 1–6 are measurements on cells without the isotope, except step 1. Only step 7 tests the whole chain.

---

## 5. What would prove the simulator wrong

The simulator makes claims that a lab can refute:

- **Collection.** A fully depleted 6 µm membrane with τ ≥ 30 ns (from step 6) should collect ≥ 97% at maximum power. A measured value below ~90% would mean the collection model is missing a loss.
- **Voltage.** After steps 3–4, the predicted isotope Voc should match measurement within ~0.2 V. A larger miss means the dark-current extrapolation from beam to isotope currents fails.
- **Power.** Measured power can never exceed `activity × 17.4 keV × f_diamond × qVoc·FF/13 eV`. A reading above that points to a measurement error, such as an unguarded leakage path or wrong activity.
- **Temperature.** Efficiency should hold down to ~150 K in the model. Real cells holding to ~100 K, as Shimaoka 2024 reports, show the missing hopping conduction and nothing more.

---

## References

- Shimaoka et al. 2020, diamond p-n betavoltaic under SEM beam (NIMS): <https://hal.science/hal-04094877v1/document>
- Shimaoka et al. 2024, temperature dependence: <https://ui.adsabs.harvard.edu/abs/2024IEDL...45...96S/abstract>
- Delfaure et al. 2016, single-crystal diamond PIM betavoltaic (CEA): <https://www.osti.gov/biblio/22590816>
- Bormashov et al. 2015, Ni-63 Schottky microbattery: <https://onlinelibrary.wiley.com/doi/abs/10.1002/pssa.201532214>
- Joy, *A Database of Electron–Solid Interactions*: <https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc>
- Neubert & Rogaschewski 1980, backscatter coefficients: <https://www.ge.infn.it/geant4/temp/mincheol/neubert_1980.pdf>
- Hirano et al. 2018, scCVD diamond µτ by alpha CCE: <https://onlinelibrary.wiley.com/doi/full/10.1002/pssa.201800333>
- Belghachi et al. 2019, Ni-63 source model: <https://arxiv.org/abs/1903.09098>
- Displacement threshold in diamond (McLellan 2016, as cited in arXiv:2509.06517): <https://arxiv.org/pdf/2509.06517>
- Instrument specifications: [`data/lab.json`](../data/lab.json)
