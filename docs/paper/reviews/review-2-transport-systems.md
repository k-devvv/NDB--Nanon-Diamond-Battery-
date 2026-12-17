# Referee report (second round, adversarial)

**Manuscript:** "Where the energy goes in diamond betavoltaics: a validated open simulation study, with design rules for sources, converters and nanowatt electronics" (draft v0.1, `docs/paper/paper.md`)
**Reviewer:** an AI reviewer (Claude). I focus on radiation transport and Monte Carlo for low-energy electrons, radioisotope source supply, and nanowatt power electronics. I hold no human credentials and claim none.
**Date:** 2026-12-17

---

## Summary recommendation: **MAJOR REVISION**

The manuscript does useful bookkeeping and is unusually open. The code is public, energy is conserved to 1e-14, the limitations are listed, and the closing message ("microwatt technology, limited by source physics and power electronics") is correct. I reran the code and checked the literature, and several headline numbers do not hold up as written:

1. **The stack power densities use the wrong boundary condition.** They are computed for an isolated sandwich in vacuum, not a periodic stack. For the thin-converter case (Sec. 3.2, 270–300 µW/cm³) this understates deposition by 1.5–2.1×. It also moves the optimum source thickness.
2. **The headline numbers use 100%-enriched Ni-63, which does not exist.** Commercial supply is about 18–26%; >80% is a stated Russian development goal. Realistic numbers belong in the abstract. Cost and licensing should be stated for the 10 cm² "real-world" node.
3. **The validation table overstates independence.** One row uses a parameter fitted to the same device. One row compares different quantities. A fitted point is cited in the Discussion as "agreement". The repository's own depth–dose disagreement with Everhart–Hoff (+33% centroid) is not reported.
4. **The system section contains an arithmetic misattribution and omits key losses.** It leaves out cold-start power, burst-capacitor leakage and the radio's datasheet current. The "≈3.7 messages/day" figure is a knife-edge point estimate: plausible datasheet values move it to between 0 and 3.7.
5. **The saturated Ni-63 emission (1.68 µW/cm² per face) is not reconciled with the literature.** The paper cites a 2× discrepancy with one simulation. I also find a ~3× discrepancy with a second (Maximenko 2019, scaled to 100%). My sensitivity runs show the gap is **not** explained by the CSDA/no-straggling approximation (details below). A code-to-code benchmark is therefore required.

None of these is fatal. Most fixes are recomputations and rewording. Point 1 actually strengthens the paper's thin-converter argument.

---

## What I ran (reproducible; scripts in `/home/claude/review2/`)

| Run | Script | Purpose |
|---|---|---|
| `node validation/design_study.js 8000` | repo | Reproduce Fig. 1 and Sec. 3.2–3.3 |
| `node validation/validate_transport.js --quick` | repo | Transport benchmarks, including the Ni-63 saturation and depth–dose checks |
| `node validation/scenarios.js`, `node test/smoke.js` | repo | System numbers; 18/18 tests pass in 1.6 s |
| `t2.js csda 15000 8` | mine | Seed-to-seed scatter: 8 independent seeds × 15,000 electrons per thickness |
| `t2.js hard1 15000 4` with `transport_hard.js` | mine | **Adds explicit Møller δ-rays (W > 1 keV), with secondaries transported and restricted stopping below 1 keV.** This gives hard-collision energy-loss straggling and secondary escape that the paper's CSDA omits. Energy is conserved to 6e-14. With W_c = 0 it reproduces the original code bit-for-bit. |
| `t2.js ruth`, `t2.js S+10`, `t2.js S-10` | mine | Elastic model swapped to screened Rutherford; stopping power scaled ±10% |
| `t4.js`, `t5.js` | mine | **Periodic stack**: 9 repeated units, source in the middle unit, deposition tallied in all converters (superposition gives the per-unit value of an infinite stack) |
| `t6.js` | mine | Out-of-sample check against the Bormashov 2018 stack geometry |
| `t7.js` | mine | Stress test of the LoRa/BQ25570 budget against datasheet values |

**Repository side effect, disclosed:** `design_study.js` writes `validation/design_study_results.json` on every run, so my requested `8000` run overwrote it. I restored it by rerunning with the default N = 15,000. The run is deterministic, and the restored file reproduces the paper's values (e.g. f_diamond = 84.5% at 50 nm). See minor comment m2.

---

## Major comments

### M1. Stack densities need periodic boundary conditions (Sec. 3.2, Abstract finding 2, Design rule 2)

`niCell()` in `design_study.js` simulates one converter | source | converter sandwich with vacuum on both sides. It then divides by the pitch to get "µW/cm³ stack". In a real stack, electrons that pass through a converter, or backscatter out of it, deposit in the **neighbouring** unit's converters. My results (`t4.js`, `t5.js`; 100% Ni-63; f = energy deposited in all converters per decay):

| t_s / t₂ | Isolated sandwich (paper) | Periodic stack | Ratio |
|---|---|---|---|
| 0.5 µm / 1 µm | 24.0% | 50.1% | **2.09** |
| 0.5 µm / 2 µm | 37.9% | 56.7% | **1.50** |
| 0.5 µm / 6 µm | 56.8% | 60.0% | 1.06 |
| 2 µm / 6 µm | 25.6% | 27.4% | 1.07 |
| 0.05 µm / 6 µm | 84.4% | 88.5% | 1.05 |

Periodic-stack density map (100% Ni-63; conversion fixed at 0.116 × 0.99 for illustration; µW/cm³):

| t₂ \ t_s | 0.25 | 0.5 | 1 | 1.5 | 2 | 3 µm |
|---|---|---|---|---|---|---|
| 1 µm | 463 | 636 | **713** | 660 | 596 | 526 |
| 2 µm | 265 | 405 | 519 | **531** | 504 | 465 |
| 3 µm | 182 | 290 | 381 | **425** | 421 | 394 |
| 6 µm | 95 | 153 | 217 | 243 | **250** | 249 |

Consequences:
- For 6 µm converters the paper's 230–240 µW/cm³ becomes ≈250 µW/cm³ (+5–7%). The optimum stays at about 2–3 µm.
- For thin converters the paper's "270–300 µW/cm³" (t_s = 0.5 µm) is about 2× too low. The optimum source is about 1 µm, not 0.5 µm. So "pick source thickness for the figure of merit" must be a **joint (t_s, t₂) optimisation**.

**Required fix:**
- Recompute Sec. 3.2 and Fig. 1 (right panel) with periodic boundaries. The superposition trick in `t4.js` is cheap.
- State explicitly that the converter thickness has a **mechanical lower bound**. Bormashov 2018 needed 15 µm free-standing converters (abstract, doi:10.1016/j.diamond.2018.03.006), and Voc was limited to about 1.1 V by the mechanical strength of thin cells.
- Replace "Thinner converters raise stack density further: 0.5 µm sources with 1–2 µm converters reach 270–300 µW/cm³" with: "In a periodic stack, 1–2 µm converters with 1–1.5 µm sources would reach ≈530–710 µW/cm³ at 100% enrichment (≈105–140 µW/cm³ at 20%). Such membranes are far thinner than the 15 µm demonstrated (Bormashov 2018)."

### M2. Isotope realism: enrichment, cost, licensing (Abstract, Sec. 3.2, 3.3, 3.4)

**Ni-63.**
- The theoretical specific activity of pure Ni-63 is 2.10e12 Bq/g ≈ 56.7 Ci/g (computed from T½ = 100.1 y).
- The DOE Isotope Program sells **>10 Ci/g**, i.e. ≳18% ([product sheet](https://www.isotopes.gov/sites/default/files/2025-02/Nickel-63%20Product%20Information.pdf)).
- ORNL quotes an industry specification of **≥15 Ci/g** (≈26%) from 96%-enriched Ni-62 targets ([ORNL](https://www.ornl.gov/news/making-radioactive-63ni-target-explosives)).
- The Russian programme describes the commercial product as **18–20% enriched**, with a goal of 70–90% ([ResearchGate abstract](https://www.researchgate.net/publication/260280282_Highly_Enriched_Nickel-63_Radionuclide_for_b-Voltaic_Nuclear_Batteries)). Its 2019 plan was ">80%" ([NEI Magazine](https://www.neimagazine.com/news/russia-to-use-highly-enriched-ni-63-for-atomic-batteries-6907100/)).
- **100% is not physically available**, so "230–240 µW/cm³ for pure Ni-63" should not lead the abstract.

**Required fix:**
- Abstract finding 2: quote densities at **20% (commercial)** and **80% (best demonstrated target)**. With 6 µm converters and periodic boundaries that is ≈50 and ≈200 µW/cm³, with the 100% value in parentheses.
- Add a supply/cost line. Maximenko et al. 2019 tabulate Ni-63 at about $4000/Ci ([Sci. Rep. 9, 10892](https://pmc.ncbi.nlm.nih.gov/articles/PMC6659775/)). A 2 µm / 6 µm stack at 100% holds ≈77 Ci/cm³, about $0.3 M/cm³. The 10 cm² node of Sec. 3.4 (20%, 2 µm) holds **217 mCi**, about $870 of isotope.

**Licensing.** In the US, 10 CFR 30.71 Schedule B sets the Ni-63 exempt quantity at **10 µCi** ([eCFR](https://www.ecfr.gov/current/title-10/chapter-I/part-30/subject-group-ECFR8cbc956477c3ceb/section-30.71)). The 10 cm² node is about 21,700× that. Any "real-world" claim must say that the device needs a specific or general licence. City Labs' NanoTritium is the precedent for a generally licensed betavoltaic ([City Labs](https://citylabs.net/)).

**Out-of-sample system check (do this; it helps you).** Bormashov 2018 measured ≈10 µW/cm³ for a 200-cell stack with **24% Ni-63** 2 µm foils and 15 µm converters, in ≈90 mm³ ([doi:10.1016/j.diamond.2018.03.006](https://www.sciencedirect.com/science/article/abs/pii/S0925963517307495)). Your transport with periodic boundaries (`t6.js`) gives f = 27.5%. With the measured Voc-limited conversion (≈6%) and CCE 0.95, that is ≈13 µW/cm³ of active stack, about **1.3× the packaged measurement**. This is a genuine system-level independent prediction and belongs in Table 1.

**Betavolt BV100.** The press claim is 100 µW at 3 V in 15×15×5 mm (1.125 cm³ → 89 µW/cm³) ([Tom's Hardware](https://www.tomshardware.com/pc-components/power-supplies/chinese-developed-nuclear-battery-has-a-50-year-lifespan)). On your model this needs either ≥~36% enrichment with 6 µm converters and zero packaging volume, or ≤2–3 µm converters at 20–25%. State this as a quantitative test of the claim rather than leaving it out.

**C-14.**
- Pure C-14 is 62.4 mCi/mmol (4.6 Ci/g) ([PMC9241029](https://pmc.ncbi.nlm.nih.gov/articles/PMC9241029/)).
- Commercial Ba¹⁴CO₃ reaches 50–60 mCi/mmol (≈80–96%), but it is made by **¹⁴N(n,p)** irradiation over about two years, not from graphite ([DDW](https://www.ddw-online.com/carbon-14-labelled-api-manufacturing-1245-201212/)).
- Irradiated reactor graphite contains about 7e4 Bq/g (Magnox average; deposits 6e6 Bq/g) ([Metcalfe, IAEA](https://inis.iaea.org/records/ra9zm-q9930/files/47090161.pdf)), or about 1e5 Bq/g (RBMK) ([PMC5784945](https://pmc.ncbi.nlm.nih.gov/articles/PMC5784945/)). That is an isotopic fraction of only **~0.4–0.6 ppm** (deposits ~40 ppm).
- So the Introduction's "encapsulate C-14 recovered from reactor graphite", and the 100%-enriched encapsulated cell (43–112 nW/cm²), together imply about 10⁶× isotope separation. State this. The 0.1–10% rows of the transmutation table likewise need a supply route.

### M3. Transport: saturated emission, depth–dose, statistics (Sec. 2, 3.2, 6)

**(a) CSDA without straggling or secondaries is not the main uncertainty. Show this.** Results from `t2.js` (f_diamond, sandwich, mean of seeds):

| t_s (µm) | CSDA (paper code) | + Møller δ-rays & hard straggling | Screened Rutherford | S × 1.1 | S × 0.9 |
|---|---|---|---|---|---|
| 0.05 | 84.4% | 84.3% | 83.4% | 84.5% | 83.9% |
| 0.5 | 56.6% | 56.9% | 55.9% | 56.1% | 57.7% |
| 1 | 41.4% | 41.6% | 40.4% | 40.3% | 42.6% |
| 2 | 25.5% | 25.7% | 24.4% | 24.6% | 26.7% |
| 3 | 18.1% | 18.3% | 17.1% | 17.2% | 18.6% |

- δ-rays shift f by ≤0.5 percentage points.
- The elastic model changes it by about −4% (relative) at 2 µm.
- ±10% stopping power gives ∓4–5% at 2 µm and <1% at 50 nm.
- The stack-density optimum stays flat over 1.5–3 µm in every variant.

My δ-ray model uses non-relativistic Møller and ignores soft-collision straggling below 1 keV, so it is a bound, not a replacement. **Required:** add this sensitivity table (or your own equivalent) to the Methods or Limitations. Replace the bare "no straggling or secondaries" with the quantified bound: "±5% on f_diamond at ≥1 µm, ±1% at ≤0.1 µm".

**(b) Saturated one-face emission is not reconciled with the literature.**
- Model: 1.68 µW/cm² (`validate_transport.js` §4); 95% of saturation at 2 µm.
- Literature:
  - Belghachi et al. (arXiv:1903.09098): 3.28 µW/cm²; their refs give 3.24 µW/cm², and 2.85 µW/cm² at 1.5 µm.
  - Maximenko et al. 2019 ([Sci. Rep.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6659775/)): 0.937 µW/cm² incident on the absorber at 17.6% purity, saturating at ~5 µm. That is ≈5.3 µW/cm² scaled to 100%.
  - Bormashov 2018 (Geant4): optimum 2 µm ([EurekAlert](https://www.eurekalert.org/news-releases/460580)), consistent with your optimum.
- Your straight-line CSDA bound argument (2.52 µW/cm²) is sound for a semi-infinite source. In an infinite medium the outward current is scattering-independent, so the half-space value with scattering cannot exceed it. It deserves a sentence in the paper, because it would make the published 3.3–5.3 µW/cm² values impossible under the same spectrum and activity. The likely explanation is a definitional difference ("incident" vs emitted, or counting re-entrant backscatter).
- **Required:** a code-to-code benchmark of the identical geometry (bare Ni-63 slab, 0.5–6 µm, one-face emitted energy and number) against PENELOPE or Geant4 (Livermore/Penelope physics), and tabulation of the definitions used by each literature value.
- The Limitations line "the only reference gives about 2× our saturated value" must be extended to include Maximenko. Your model's 2-µm optimum agreeing with the Bormashov Geant4 optimum should be stated as supporting evidence.

**(c) Undisclosed depth–dose mismatch.** `validate_transport.js` §3 reports, for 17.4 keV electrons in diamond versus Everhart–Hoff:
- peak depth +110%
- mean-energy depth +32.5%
- distal-50% depth +35%
- surface/peak dose +19%

Peak position is ill-defined, but the centroid is not. This affects every shallow-junction CCE number, including the NIMS diode in Table 3.1, whose n⁺/electrode dead layer "loses charge from the shallow Ni-63 deposition".
- **Required:** add these rows to Table 1, or justify excluding them (EH was fitted for Z ≈ 10–15; the silicon cross-check is +14% centroid), and propagate to the NIMS CCE.
- Also: the "ESTAR" CSDA comparison recomputes the ICRU-37 formula rather than reading the ESTAR table. It is a self-consistency check and should be labelled so.

**(d) Monte Carlo statistics.**
- Every point in Fig. 1 uses the same seed (`Accum` seed = 1000 + 0·7 + 0), so the points are correlated and smoothness says nothing about precision.
- Over 8 independent seeds at 15,000 electrons, the 1σ of f_diamond is 0.2–0.5 pp (0.2% relative at 50 nm, 2.7% at 3 µm). For example, at 3 µm I get 18.07 ± 0.33% against the paper's 18.5%.
- The 2 µm and 3 µm stack densities (234 vs 243 µW/cm³ in the paper; 237.0 vs 236.6 at N = 8000) are **not statistically distinguishable**.
- **Required:** add error bars or a ± column, and say "flat optimum between 1.5 and 3 µm".

### M4. Validation labelling overstates independence (Abstract, Table 1, Sec. 5)

- **Delfaure FF (0.831 vs 0.80) is not independent.** `validation/memb.js` fits the Schottky barrier φ_B (2.352 eV) to CEA's measured Voc (1.85 V) on the same device and beam conditions, and FF depends directly on φ_B. Relabel it "consistency check". The same fitted φ_B then sets the PIM voltage in every isotope result.
- **Joy/Neubert backscatter.** Browning's cross-section and isotropic/Rutherford mixing ratio were built to reproduce Mott/backscatter behaviour, so these rows test implementation fidelity more than prediction. Say so.
- **Shimaoka 2024 row** compares "efficiency halves at ≈125 K" with "collapse below 100 K". These are different observables. Either define one metric (e.g. T at which Isc·Voc falls to 50% in both) or move the row to the text.
- **Discussion:** "Our numbers agree with the measured record: 0.6% total for Bormashov's 2015 Schottky cell". `docs/EVIDENCE.md` states that barrier and doping were "chosen against this point". This is a fit, not agreement. Remove or relabel it.
- **Required:** after relabelling, report the count honestly (e.g. "five of six independent comparisons within 10%"). Add the Bormashov 2018 stack (M2) and the depth–dose centroid (M3c) as independent comparisons. Change "validated" in the title to "benchmarked" or "partially validated".

### M5. System section: arithmetic, missing losses and fragility of "3.7 messages/day" (Abstract, Sec. 3.4, rule 4)

**(a) Misattributed numbers.**
- The Abstract says the BQ25570 "draws more quiescent power than ≈55 cm² of cell produces". Sec. 3.4 says "≈57 cm²".
- Both numbers come from `SCN.evaluate().standard`, which adds the SX1276 sleep (0.2 µA) and the RTC (45 nA) to the PMIC, then divides by a 60% efficiency.
- The BQ25570 alone at its **datasheet test condition** (488 nA typ at VSTOR = 2.1 V) draws 1.02 µW, which equals **≈16 cm²** of 64.7 nW/cm² cell. At 3 V it is ≈23 cm²; including the 60% assumption it is ≈38 cm².
- Datasheet: [BQ25570](https://www.ti.com/lit/ds/symlink/bq25570.pdf) (IQ 488 nA typ / 700 nA max, EN = 0, VOUT_EN = 1, VSTOR = 2.1 V).
- **Fix:** "The BQ25570's 488 nA (typ., at 2.1 V) equals the output of ≈16 cm² of cell. With a sleeping radio and clock and a 60% converter, ≈57 cm² is needed."
- The test label in `test/smoke.js` ("1 cm² cannot run a BQ25570 … 57 cm² needed") repeats the misattribution.

**(b) Cold start is the harder wall.** The BQ25570 needs VIN ≥ 600 mV and **P_IN(CS) ≈ 15 µW typ.** to cold-start (same datasheet). That is ≈230 cm² of cell. Unless storage is pre-charged and never fully depleted, the IC never starts. Ship mode (<5 nA from battery) is relevant for storage, not harvesting. Add this.

**(c) Survey the alternatives instead of using one chip as a straw man.**
- A 2026 review lists ~250 nA as the best commercial harvesting-PMIC Iq, against 32 nA academic ([MDPI Energies 19, 6002](https://www.mdpi.com/1996-1073/19/24/6002)).
- MAX17710 draws 1 nA typ (165 nA max) in harvest standby, but 625 nA (CHG) during linear charging ([datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/max17710.pdf)).
- The 60% figure *is* supported in silicon, but not commercially:
  - Jung et al., ISSCC 2014: a 3 nW fully integrated SC harvester ([IEEE 6757486](https://ieeexplore.ieee.org/document/6757486/)).
  - The same group's "60%-efficiency 20 nW–500 µW tri-output" converter.
- Cite these and relabel 60% as "demonstrated in research ICs, unavailable off the shelf".

**(d) The 20 nA gated path: plausible only with care. Show the bill of materials.**

| Part | Datasheet figure | Source |
|---|---|---|
| TI TPL5111 timer | 35 nA typ at 2.5 V (36.5 nA at 1.9 V, 25 °C) | [datasheet copy](https://cdn-shop.adafruit.com/product-files/3573/3573_datasheet.pdf) |
| TLV3691 comparator | 75 nA typ, 200 nA max | [TI](https://www.ti.com/lit/ds/symlink/tlv3691.pdf) |
| TPS22860 load switch | VIN leakage 2 nA, VBIAS 10 nA at 5.5 V | [TI](https://www.ti.com/product/TPS22860) |
| TPS7A02 LDO | 25 nA | [DigiKey](https://www.digikey.com/en/product-highlight/t/texas-instruments/tps7a02-ldo-linear-regulator) |
| TPS62840 buck | 60 nA | [TI](https://www.ti.com/lit/ds/symlink/tps62840.pdf) |

- A minimal path that reuses the RTC interrupt (already budgeted) and a TPS22860 is ≈12 nA, which meets the target.
- But a Li thin-film store also needs over- and under-voltage protection. One comparator alone exceeds 20 nA.
- In `t7.js`, a 47 nA path (TPL5111 + TPS22860) cuts 10 cm² from 3.7 to **2.2 messages/day**.

**(e) Burst-capacitor leakage is omitted from the standby budget.**
- `scenario.js` sizes a 2.3 mF buffer but includes only the thin-film battery's self-discharge (0.87 nW).
- MnO₂ tantalum is specified at **≤0.01·C·V µA** ([KEMET](https://content.kemet.com/datasheets/KEM_T2021_TSM.pdf)): about 70–90 µA maximum for 2.2 mF at 3–4 V. Typical parts are far lower, but scatter is wide ([NASA NEPP polymer-Ta report](https://nepp.nasa.gov/docuploads/0EA22600-8AEC-4F47-9FE49BAABEAB569C/Tantalum%20Polymer%20Capacitors%20FY05%20Final%20Report.pdf)).
- Supercapacitors leak µA-scale after 72 h (e.g. a datasheet <5 µA vs 3.2 µA measured, [Gamry note](https://www.gamry.com/assets/Uploads/Super-capacitors-part-1-rev-2.pdf)).
- Results from `t7.js` for 10 cm²:
  - 10 nA of leakage → 3.1/day
  - **100 nA → 0/day**
  - charging the capacitor from the battery before each message instead (≈2.3 mF × 3 V × 3.8 V ≈ 26 mJ drawn) → **0.5/day**
- The design also relies on a **discontinued** part (Cymbet CBC050).
- **Required:** include capacitor leakage as an explicit input, and name an orderable storage part with its leakage and pulse spec.

**(f) Radio numbers.**
- The SX1276 datasheet gives **29 mA at +13 dBm on RFO at 3.3 V**, 0.2 µA sleep typ / **1 µA max** ([datasheet](https://www.mouser.com/datasheet/2/761/sx1276-1278113.pdf)). The paper's "28 mA at +14 dBm" does not appear there. A module datasheet gives 47 mA at +14 dBm ([Murata CMWX1ZZABZ](https://media.digikey.com/pdf/Data%20Sheets/Murata%20PDFs/CMWX1ZZABZ_LoRa_Module.pdf)).
- The 41.2 ms airtime is correct for a 12-byte raw PHY payload (SF7, BW 125 kHz, CR 4/5, 8-symbol preamble, CRC).
- LoRaWAN adds 13 bytes of overhead (25 B PHY → 61.7 ms at SF7, 1.48 s at SF12) plus RX1/RX2 windows.
- `t7.js` messages/day for 10 cm²:
  - 29 mA at 3.3 V → 3.4
  - LoRaWAN framing → 2.7
  - converter at 30% instead of 60% → **0**
- The break-even area is ≈5 cm². **Required:** report "≈0–3.7 messages/day depending on storage leakage, converter efficiency and protocol, with break-even near 5 cm²", in a sensitivity table, instead of a single 3.7.

**(g) The 10 cm² node is not "real-world" without three caveats.**
- The licensing and cost figures from M2.
- Defect-limited yield: your own `memb.js` yield model, with a shunt-defect probability of 1−exp(−19·A), gives **0% yield at 1 cm²**. It is not mentioned in the paper.
- 10 cm² of single-crystal membrane means tiling many sub-cm² plates.

Add a sentence for each, or drop "real-world".

### M6. Device-model extrapolations behind the decomposition (Sec. 3.1, Abstract finding 1)

- "Collection is not the bottleneck" holds for τ = 30 ns and N₂ = 1e11 cm⁻³. `memb.js` shows CCE at max power for 6 µm falls to **82% at τ = 1 ns** and 97.8% at 10 ns.
- The NIMS "17.0% converter factor" rests on n = 5 and J₀ fitted at beam currents and extrapolated about four decades down.
- **Required:** a sensitivity table for CCE vs τ (1, 3, 10, 30 ns) and for NIMS Voc vs ideality (2–5) and J₀ (×0.1–×10) at isotope current. Add the qualifier "for τ ≳ 10 ns" to Abstract finding 1.
- The claim that "the membrane's lower voltage cancels its collection advantage" (2.89% vs 2.94%) is within these uncertainties. Say "comparable", not "cancels".

### M7. C-14 section: internal inconsistency and prior art

- Sec. 3.3 says the in-lattice cell "beats any separate-source design at the same thickness" (η ≈ 7%). The encapsulated 1 µm design in the same run gives **η = 8.07%** and the 3 µm design 6.9%. Define "same thickness" or remove the sentence.
- Bristol/UKAEA's C-14 battery already places radioactive diamond inside non-radioactive diamond ([Bristol 2024](https://bristol.ac.uk/news/2024/december/diamond-battery-media-release.html)). Rule 3 is therefore a quantitative justification of an existing design, not a new rule. Say so.
- "Degrades itself" is stronger than the evidence, since the authors compute N creation, not its electrical effect. Use "accumulates substitutional N at λ·x_e·n_C; the effect on lifetime is unmeasured".
- Search for prior discussion of ¹⁴C→¹⁴N transmutation in diamond detectors or batteries before claiming novelty.

---

## Minor comments

- **m1.** Fig. 1 caption: state the seed policy and ±1σ. Table 3.2: add a ± column (M3d).
- **m2.** `design_study.js` silently overwrites `validation/design_study_results.json` for any N. Write to a path given as an argument, or refuse to overwrite when N differs from the committed value.
- **m3.** Ni-63 spectrum: an allowed shape with a Fermi function omits the atomic exchange and screening corrections that raise the low-energy part of the Ni-63 spectrum (included in LNHB BetaShape/DDEP). The mean energy agrees to 0.2%, but check f_diamond for t_s ≤ 0.1 µm with a BetaShape spectrum.
- **m4.** SEC sentence: add "by consent, without admitting or denying the allegations". Give the URL in Ref. 14: <https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323>.
- **m5.** Ref. 13 bundles four datasheets. List each with part number, revision and URL. For the BQ25570 that is Rev. G, SLUSBH2. Ref. 11 points to a third-party mirror of the Element Six datasheet; cite the manufacturer's copy.
- **m6.** "Contradict watt-level claims by six to eight orders of magnitude per cm²": cite the specific claims and the area or volume they refer to.
- **m7.** Units: state everywhere "per cm² of source, both faces collected". Sec. 3.4's "≈65 nW per cm²" is a two-converter figure.
- **m8.** Direct-drive RTC: show the intersection of the cell's I–V with the RTC load. Discuss start-up, brown-out and I²C access (which costs more than 45 nA) without any storage.
- **m9.** Abstract: "nanowatt power paths, not the diamond, decide which applications are feasible". Storage leakage (M5e) is at least as decisive. Add "and storage".
- **m10.** Sec. 3.2: η at 50 nm (9.5%) gives 9.8 µW per Ci, against 3.1 at 2 µm. At about $4000/Ci (M2) this is the economically relevant figure of merit; give it in $/µW.
- **m11.** Sec. 6 should list: no periodic boundaries (M1), Ecut = 0.5 keV local deposition, the 10 nm Pt interlayer assumption, and 1-D slabs. Real electroplated sources are rough; surface roughness lowers escape.
- **m12.** Scope: tritium is the only generally licensed commercial betavoltaic fuel (City Labs). One paragraph comparing Ni-63 and H-3 per Ci, per cm³ and per licensing burden would help the "real-world" framing.
- **m13.** `docs/REAL_WORLD_SCENARIOS.md` repeats "28 mA at +14 dBm" and "≈57 cm² just to stay awake". Update it together with the paper.
- **m14.** Table 3.2 at N = 8000 vs 15,000: the 3 µm row moves from 0.364 to 0.355 µW/cm² and from 243 to 237 µW/cm³. This illustrates m1.

---

## Suggested replacement text (abstract)

> 2. **Source thickness trades efficiency for power.** Efficiency rises from 2.9% to 9.5% as the Ni-63 source thins from 2 µm to 50 nm, while power per cm² falls twelvefold. In a periodic stack with 6 µm converters, power density is flat between 1.5 and 3 µm. It is ≈50 µW/cm³ at today's 20% commercial enrichment (≈250 µW/cm³ for hypothetical pure Ni-63). Thinner converters raise it further but are below demonstrated membrane thickness.

> At the system level, one widely used harvester IC (TI BQ25570) draws 488 nA, the output of ≈16 cm² of a 20%-enriched cell. Its 15 µW cold-start requirement corresponds to ≈230 cm². Nanowatt power paths and low-leakage storage, not the diamond, decide which applications are feasible.

---

## Evidence links (all checked 2026-12-17)

- Maximenko et al., *Sci. Rep.* 9 (2019), Optimal semiconductors for ³H and ⁶³Ni betavoltaics: <https://pmc.ncbi.nlm.nih.gov/articles/PMC6659775/>
- Belghachi et al., Ni-63 source model: <https://arxiv.org/abs/1903.09098>
- Bormashov et al., *Diam. Relat. Mater.* 84 (2018) 41: <https://www.sciencedirect.com/science/article/abs/pii/S0925963517307495>; press summary: <https://www.eurekalert.org/news-releases/460580>
- DOE Isotope Program Ni-63 sheet: <https://www.isotopes.gov/sites/default/files/2025-02/Nickel-63%20Product%20Information.pdf>
- ORNL on Ni-63 specification (≥15 Ci/g): <https://www.ornl.gov/news/making-radioactive-63ni-target-explosives>
- Highly enriched Ni-63 (18–20% commercial; 70–90% goal): <https://www.researchgate.net/publication/260280282_Highly_Enriched_Nickel-63_Radionuclide_for_b-Voltaic_Nuclear_Batteries>; >80% plan: <https://www.neimagazine.com/news/russia-to-use-highly-enriched-ni-63-for-atomic-batteries-6907100/>
- Betavolt BV100 claim: <https://www.tomshardware.com/pc-components/power-supplies/chinese-developed-nuclear-battery-has-a-50-year-lifespan>
- C-14 in graphite: <https://inis.iaea.org/records/ra9zm-q9930/files/47090161.pdf>, <https://pmc.ncbi.nlm.nih.gov/articles/PMC5784945/>; C-14 maximum specific activity: <https://pmc.ncbi.nlm.nih.gov/articles/PMC9241029/>; Ba¹⁴CO₃ 50–60 mCi/mmol: <https://www.ddw-online.com/carbon-14-labelled-api-manufacturing-1245-201212/>
- 10 CFR 30.71 Schedule B: <https://www.ecfr.gov/current/title-10/chapter-I/part-30/subject-group-ECFR8cbc956477c3ceb/section-30.71>
- BQ25570 datasheet: <https://www.ti.com/lit/ds/symlink/bq25570.pdf>; MAX17710: <https://www.analog.com/media/en/technical-documentation/data-sheets/max17710.pdf>; PMIC review: <https://www.mdpi.com/1996-1073/19/24/6002>
- Jung et al., ISSCC 2014 (3 nW harvester): <https://ieeexplore.ieee.org/document/6757486/>
- TPL5111: <https://cdn-shop.adafruit.com/product-files/3573/3573_datasheet.pdf>; TLV3691: <https://www.ti.com/lit/ds/symlink/tlv3691.pdf>; TPS22860: <https://www.ti.com/product/TPS22860>; TPS62840: <https://www.ti.com/lit/ds/symlink/tps62840.pdf>; TPS7A02: <https://www.digikey.com/en/product-highlight/t/texas-instruments/tps7a02-ldo-linear-regulator>
- SX1276 datasheet (Table 6): <https://www.mouser.com/datasheet/2/761/sx1276-1278113.pdf>; Murata module: <https://media.digikey.com/pdf/Data%20Sheets/Murata%20PDFs/CMWX1ZZABZ_LoRa_Module.pdf>
- KEMET tantalum leakage spec: <https://content.kemet.com/datasheets/KEM_T2021_TSM.pdf>; supercapacitor leakage: <https://www.gamry.com/assets/Uploads/Super-capacitors-part-1-rev-2.pdf>
- SEC LR-26323: <https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323>
- City Labs (generally licensed tritium betavoltaic): <https://citylabs.net/>
