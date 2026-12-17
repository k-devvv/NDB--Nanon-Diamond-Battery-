# Where the energy goes in diamond betavoltaics: an open, partially validated simulation study, with design checks for sources, converters and nanowatt electronics

**Status:** v0.2, revised after two adversarial reviews (both recommended major revision; see [reviews/](reviews/) and [RESPONSE.md](RESPONSE.md)). Not peer reviewed by humans.
**Authors:** Claude (Anthropic AI model), with repository maintainer k-devvv. See *AI disclosure*.
**Reproduce:** `node validation/design_study.js` (≈75 s), `node validation/scenarios.js`, then `python3 docs/paper/scripts/make_figures.py`.

## Abstract

Diamond betavoltaic cells convert beta decay of Ni-63 or C-14 into electricity. Public claims for them range from nanowatts to phone-charging power. We built an open simulator and report where it agrees with experiment and where it does not. It couples a single-scattering electron Monte Carlo with a diamond device model.

- **Transport agreement.** The transport engine reproduces three of four backscatter measurements within 10%.
- **Over-prediction for real isotope cells.** Against the two isotope-driven diamond devices we could model, the full model over-predicts power by about 2.5×. Nearly all of the excess comes from open-circuit voltage: about 1.6 V modelled against about 1.0–1.1 V measured.
- **What remains trustworthy.** We therefore treat the transport results and the energy accounting as the most reliable outputs, and the absolute device voltage as the least reliable.

We use the standard split η = f_diamond × CCE × qV_oc·FF/ε_pair, where f_diamond is the share of decay energy deposited in the diamond, CCE is charge-collection efficiency, and ε_pair ≈ 13 eV is the energy per electron–hole pair. The split itself is not new; we use it to quantify three questions.

1. **Losses.** For a 2 µm Ni-63 source between 6 µm membranes, only ≈25% of decay energy reaches the diamond. The voltage per 13 eV pair (≈11%) is the largest loss and the least certain one. Collection reaches 98–99% if carrier lifetime is ≳10 ns, but falls to 82% at 1 ns. Shunt leakage of 10⁸ Ω·cm² cuts efficiency from 2.8% to 1.0%.
2. **Stack density.** In a periodic stack (each converter shared by neighbouring sources), the best source is 1–2 µm. At today's ≈20% commercial Ni-63 enrichment, 6 µm converters give ≈50 µW/cm³ and 1 µm converters ≈140 µW/cm³. Both converters are thinner than the 15 µm demonstrated so far.
3. **C-14 placed inside the converter.** Each decay leaves a substitutional nitrogen atom, because the 7 eV recoil is far below the 30–45 eV displacement threshold. This was already noted by Bristol (2016) and modelled by Li et al. (2023); we add timescales. At 1% C-14, nitrogen passes 1 ppm in 300 days, a level at which deep traps should cut lifetime to sub-nanosecond. Ionised nitrogen at only ≈16 ppt would screen the junction field across 20 µm. Graphite-derived C-14 (≈0.4 ppm) is too dilute for either effect to matter for a century, and too dilute to give useful power.

At the system level, a common harvester IC (TI BQ25570) draws as much as ≈16 cm² of a 20%-enriched cell produces, and it needs ≈230 cm² to cold-start. A power-gated 10 cm² LoRa node sends 0 to ≈3.3 messages per day, depending on storage leakage, converter efficiency and protocol. Low-leakage power paths and storage, not the diamond, decide which applications are feasible.

## 1. Introduction

Betavoltaics collect, in a semiconductor junction, the electron–hole pairs that beta particles create. Diamond attracts interest for three reasons:
- Its 5.47 eV band gap allows high voltage and low leakage.
- It tolerates radiation.
- C-14 can be held inside it.

The field has also attracted claims that could not be checked. The US SEC alleged that NDB, Inc.'s August 2020 announcements of tests at two laboratories and two beta customers were false. NDB and its chief executive consented to final judgments, entered on 9 June 2025, without admitting or denying the allegations (SEC LR-26323).

Measured diamond cells set a sober baseline:
- **Shimaoka et al. (2020):** a p-n diode under an electron beam reached V_oc ≈ 4.26 V and a converter efficiency near 28%.
- **Delfaure et al. (2016):** a PIM membrane collected 98% of beam-generated charge.
- **Bormashov et al. (2015, 2018):** with real Ni-63, Schottky cells gave 0.6% total efficiency and about 3 nW/cm². A 200-cell stack gave ≈10 µW/cm³. In both, V_oc was limited to ≈1.0–1.1 V, while collection exceeded 90%.

**What is and is not new.** Earlier work already covers:
- the η = η_source·η_conv split (Bormashov 2018)
- the existence of a Ni-63 source-thickness optimum (Bormashov 2018; Alam 2017; Maximenko 2019; Belghachi 2020; Rahastama 2021)
- predicting isotope performance from electron-beam measurements (Yakimov 2016)
- the fact that C-14 decays to nitrogen inside diamond (Bristol 2016 FAQ; Li et al. 2023)

This paper contributes the following:
- (i) an open, browser-runnable model whose comparisons with experiment are labelled fitted, consistency check or independent prediction, including its failures
- (ii) a joint source/converter optimisation of periodic stacks at realistic enrichment, with Monte Carlo error bars
- (iii) transmutation timescales versus enrichment, with two candidate failure mechanisms and their thresholds
- (iv) a system power budget against datasheets, given as a sensitivity range rather than a point estimate

## 2. Methods

**Electron transport.** Electrons are followed through 1D multilayers (source, contacts, diamond) by single-scattering Monte Carlo:
- Browning's Mott-fitted elastic cross-section, with screened Rutherford scattering above 30 keV.
- Joy–Luo/ICRU-37 continuous stopping power, with energy conserved to 1e-14.
- An allowed Ni-63 spectrum with a relativistic Fermi function (mean 17.46 keV).

Atomic exchange and screening corrections to the spectrum are omitted. The engine omits energy-loss straggling and secondary electrons. Reviewer 2 added Møller δ-rays and hard straggling to a copy of the engine; f_diamond changed by ≤0.5 percentage points (Table 2). Stacks are simulated as nine repeated units with the source in the middle unit, and all diamond deposition is counted. By superposition this gives the per-unit value of an infinite stack. Error bars are 1σ over four independent seeds of 15,000 electrons.

**Device.** The device model includes:
- Built-in voltage from Fermi levels with incomplete ionisation of B (0.37 eV) and P (0.57 eV).
- Collection by Donolato reciprocity: Hecht trapping with velocity saturation at the operating-point field in depleted regions, and analytic collection with surface recombination elsewhere.
- Dark current from SRH and thermionic emission. The NIMS diode adds an empirical diode term (ideality 5) fitted to its measured fill factor.
- Freeze-out series resistance and an optional shunt.

The PIM membrane's Schottky barrier (2.35 eV) is fitted to Delfaure's electron-beam V_oc. Because the model caps V_oc at the built-in voltage, this fit effectively fixes V_bi ≈ 1.86 V. That is the main reason the model's isotope-current V_oc (≈1.6 V) is above measured isotope cells. Section 3.1 quantifies this.

**Isotopes.** Ni-63 specific activity is 56.7 Ci/g for the pure isotope. Commercial material is ≈18–26% enriched (>10–15 Ci/g; DOE Isotope Program, ORNL). We quote 20% unless stated, with 100% only as a physical bound.

## 3. Results

### 3.1 How well does the model agree with experiment?

**Table 1.** Comparisons by role. MC noise on backscatter is about ±1 percentage point.

| Role | Reference | Quantity | Published | Model | Result |
|---|---|---|---|---|---|
| Transport, independent | Joy database | C backscatter, 20 keV | 5.7% | 5.5% | −4% |
| Transport, independent | Joy database | Ni backscatter, 20 keV | 30% | 28.6–30.0% | ≤5% |
| Transport, independent | Neubert & Rogaschewski 1980 | C backscatter, 20 keV | 6.4% | 5.5% | −15% |
| Transport, independent | Neubert & Rogaschewski 1980 | C backscatter, 50 keV | 5.5% | 5.1% | −8% |
| Transport, check | Everhart–Hoff (fitted for Z≈10–15) | depth–dose centroid, 17 keV in diamond | — | +33% deeper | Disagrees; silicon cross-check +14% |
| Device, independent | Delfaure 2016 | I_sc at 20 keV (mainly tests ε_pair) | 7.12 µA | 7.24 µA | +2% |
| Device, consistency | Delfaure 2016 | FF (depends on fitted barrier) | 0.80 | 0.83 | +4% |
| Device, fitted | Shimaoka 2020 | collection vs beam energy; V_oc; FF | — | rms 4% | Fitted |
| **Isotope, independent** | **Bormashov 2018 stack** (24% Ni-63, 2 µm foils, 15 µm converters) | power density | ≈10 µW/cm³ (packaged) | **24.9 µW/cm³** (active stack) | **≈2.5× high**; 12.9 with their measured conversion |
| **Isotope, rough** | **Bormashov 2015 cell** (reviewer estimate, PIM converter in place of theirs) | power, V_oc | 3 nW/cm², ≈1.0 V | 7.5 nW/cm², 1.59 V | **≈2.5× high** |

Transport agrees with the backscatter data and with Bormashov's Geant4 optimum near 2 µm. The device model does not reproduce isotope-driven cells. When the measured conversion is used in place of the model's, the Bormashov 2018 stack comes within 1.3× of the packaged value. So the transport and the stack geometry are consistent with experiment, and the converter voltage is the problem.

A shunt of 10⁸ Ω·cm² alone lowers our cell from 2.84% to 1.02% (Table 3). Leakage or barrier inhomogeneity are therefore plausible explanations, but we did not fit them.

Two further disagreements are outstanding:
- **Saturated emission.** Our saturated one-face emission from bare Ni-63 is 1.68 µW/cm² at 100%. Belghachi (2020) gives 3.28, and Maximenko (2019) gives ≈5.3 when scaled to 100%. A straight-line, no-backscatter bound for a semi-infinite source with the same spectrum and activity gives 2.52 µW/cm². Values above that bound imply a different definition, such as counting re-entering electrons or energy incident on an absorber rather than energy emitted. A code-to-code benchmark against Geant4 or PENELOPE is needed before f_diamond can be called validated.
- **Low-temperature collapse.** Shimaoka (2024) reports a large drop below 100 K. The model predicts its own halving near 125 K and under-predicts efficiency at 150 K (14.7% against 18–24%). These are not the same observable, so we report the comparison in text only.

### 3.2 The efficiency chain and its uncertainty

For a 2 µm, 20% Ni-63 source between two converters (per cm² of source, both faces collected):

| Factor | PIM membrane, 6 µm | NIMS p-n diode |
|---|---|---|
| f_diamond | 25.1% | 23.0% |
| CCE at maximum power | 99.1% (τ = 30 ns); 82% at τ = 1 ns | 74% |
| qV_oc·FF/ε_pair | 11.7% (model V_oc 1.63 V; measured isotope cells ≈1.0–1.1 V) | 17% (extrapolated four decades from beam current) |
| **η_total** | **2.8–2.9%** (1.0% with 10⁸ Ω·cm² shunt) | **2.6–3.3%** depending on the assumed calibration current |

The two converters are comparable within these uncertainties. In this model the voltage factor is the largest loss (×0.12 for the membrane), followed by self-absorption (×0.25). The voltage factor is also the least certain, so the most valuable single measurement is the dark I-V and isotope-driven V_oc of a well-characterised diamond converter.

**Table 3.** Sensitivity of the membrane cell (2 µm, 20% Ni-63).

| Change | CCE | V_oc | FF | η |
|---|---|---|---|---|
| Baseline τ = 30 ns, no shunt | 99.2% | 1.63 V | 0.91 | 2.84% |
| τ = 10 ns | 97.8% | | | 2.80% |
| τ = 3 ns | 93.0% | | | 2.66% |
| τ = 1 ns | 82.3% | | | 2.32% |
| Shunt 10⁹ Ω·cm² | | 1.63 V | 0.84 | 2.63% |
| Shunt 10⁸ Ω·cm² | | 1.59 V | 0.34 | 1.02% |

### 3.3 Source thickness and periodic stacks (Fig. 1)

![Figure 1](figures/fig1_source_thickness.png)

*Figure 1.* Left: isolated cell (6 µm PIM membranes on both faces of the source); total efficiency and share of decay energy deposited in diamond. Right: periodic stack at 20% enrichment, each converter shared by neighbouring sources; error bars are 1σ over four seeds.

**Isolated cell (100% Ni-63, for the physics).**

| Source thickness | 50 nm | 0.5 µm | 1 µm | 2 µm | 3 µm |
|---|---|---|---|---|---|
| f_diamond | 84.5% | 57.0% | 42.4% | 25.1% | 18.5% |
| η_total | 9.5% | 6.6% | 5.0% | 2.9% | 2.2% |
| µW per Ci | 9.8 | 6.8 | 5.2 | 3.0 | 2.2 |

Thin sources use the isotope 3–4× better. At ≈$4000 per Ci (Maximenko 2019 tabulation), that is the economic figure of merit.

**Periodic stack (µW/cm³ at 20% enrichment; multiply by 5 for the 100% bound).**

| Converter \ source | 0.5 µm | 1 µm | 1.5 µm | 2 µm | 3 µm |
|---|---|---|---|---|---|
| 1 µm | 129 | **143** | 137 | 125 | 105 |
| 2 µm | 82 | 104 | **109** | 106 | 94 |
| 6 µm | 32 | 44 | 49 | **51** | 49 |
| 15 µm (demonstrated) | 12 | 18 | 20 | 21 | **22** |

These use the model's conversion, which over-predicts isotope cells by ≈2.5× (Section 3.1). Scaled to Bormashov's 24% enrichment, the 2 µm entry of the 15 µm row is ≈25 µW/cm³. Divided by that factor it gives ≈10 µW/cm³, matching their measured value including packaging. Thinner converters and periodic boundaries raise density several-fold. The optimum moves to 1–1.5 µm sources as converters thin, so source and converter must be optimised together. Sub-2 µm free-standing membranes are beyond what has been demonstrated.

**A quantitative check of one public claim.** Betavolt's announced BV100 (100 µW in 15×15×5 mm, ≈89 µW/cm³) would need, on this model's optimistic conversion, either ≥≈36% Ni-63 with 6 µm converters and no packaging volume, or ≤2–3 µm converters at 20–25%. No I-V or activity data have been published to test it.

### 3.4 C-14: source layer vs. converter (Fig. 2)

**Supply.** Irradiated reactor graphite carries ≈7×10⁴–10⁵ Bq/g of C-14, an isotopic fraction of ≈0.4–0.6 ppm. Enriched C-14 (≈80–96%, as Ba¹⁴CO₃) is made by ¹⁴N(n,p) irradiation, not from graphite. Anything above ppm levels therefore implies dedicated production or ≈10⁶-fold isotope separation.

**Fresh-crystal performance.**

| Design | Total diamond | f_diamond | CCE | η | nW/cm² |
|---|---|---|---|---|---|
| Encapsulated 1 µm C-14 (100%) between 30 µm converters | 61 µm | 84% | 85% | 8.1% | 43 |
| Encapsulated 3 µm C-14 (100%) | 63 µm | 71% | 85% | 6.9% | 112 |
| In-lattice 20 µm (10%) | 20 µm | 64% | 93% | 7.1% | 76 |
| In-lattice 40 µm (10%) | 40 µm | 80% | 79% | 7.3% | 158 |
| In-lattice 60 µm (10%) | 60 µm | 87% | 67% | 6.8% | 218 |

Fresh-crystal efficiencies are similar (7–8%). In-lattice cells collect less as they thicken. Neither design is clearly better before ageing.

![Figure 2](figures/fig2_transmutation.png)

*Figure 2.* Substitutional nitrogen created by C-14 decay inside a C-14-bearing converter.

**Transmutation.** Nitrogen is created at λ·x·n_C, where λ = ln2/5700 yr⁻¹, x is the C-14 fraction and n_C = 1.763×10²³ cm⁻³. The 7.1 eV maximum recoil is far below the 30 ± 4 eV (McLellan 2016) to 37.5–47.6 eV (Koike 1992) displacement threshold, so the nitrogen stays on the lattice site. No vacancy forms, so no NV centres form either.

| C-14 fraction | N created per year | Reaches 5 ppb* | Reaches 1 ppm |
|---|---|---|---|
| 0.4 ppm (reactor graphite) | 0.05 ppb | ≈100 years | ≈20,000 years |
| 0.1% | 122 ppb | 15 days | 8 years |
| 1% | 1.2 ppm | 36 hours | 300 days |
| 10% | 12 ppm | 4 hours | 30 days |

\*5 ppb is the growth specification of electronic-grade CVD diamond, not a failure threshold. Detector-grade material with 10–1000 ppb nitrogen still collects charge.

Two mechanisms could make this matter.

- **Trapping.** With capture cross-sections of 10⁻¹⁵–10⁻¹⁴ cm² and a thermal velocity of ≈10⁷ cm/s, 1 ppm of traps gives a lifetime of τ ≈ 0.06–0.6 ns. That is far below the ≳10 ns this design needs (in reviewer 1's run, the 40 µm in-lattice cell's CCE falls from 79% at τ = 30 ns to ≈18% at 1 ns). Transmutation nitrogen comes without the vacancy complexes of grown-in nitrogen, which Tarun et al. (2016) link to CCE loss, so it may be less harmful per atom. This estimate is an upper bound on harm.
- **Space charge.** Screening a 1.8 V built-in field across 20 µm needs a net fixed charge of only 2εV/(qW²) ≈ 3×10¹² cm⁻³, about 16 ppt. If even a small fraction of the new nitrogen (a 1.7 eV deep donor) is ionised under irradiation, the field could collapse long before trapping does. Charge state under steady beta flux is unmeasured.

The direction is clear even though the timescale is uncertain. A converter that also holds enriched C-14 accumulates a deep donor continuously. Keeping C-14 in a separate source layer, as Bristol/UKAEA already do, removes the question; this analysis supports that design quantitatively but does not originate it. With graphite-derived C-14 the effect is negligible, but so is the power.

### 3.5 System level: the electronics budget

Take a 2 µm, 20% Ni-63 cell giving ≈64 nW per cm² of source, both faces collected, at ≈1.5 V maximum-power voltage. Measured isotope cells run at 1.0–1.1 V, which would cut these figures by ≈2.5×.

- **Direct drive.** A 45 nA real-time clock (Micro Crystal RV-3028-C7, 1.1–5.5 V) runs directly from ≈1.1 cm². Start-up, brown-out and I²C access are not covered by this estimate.
- **Harvester IC.** The TI BQ25570's 488 nA quiescent current (typ., at 2.1 V) equals the output of ≈16 cm². Its cold start needs 15 µW, the output of ≈230 cm², so it can only work from pre-charged storage. With a sleeping radio, the clock and 60% conversion, ≈58 cm² is needed. Low-quiescent regulators exist (e.g. TPS7A02, 25 nA), so this is a limit of boost harvester ICs, not of all power electronics.
- **Power-gated LoRa node** (Semtech SX1276, 29 mA at +13 dBm and 3.3 V; SF7, 41 ms airtime for a 12-byte packet). Messages per day for 10 cm²:

| Input changed (others at baseline) | Messages/day |
|---|---|
| Baseline: 20 nA gated path, 10 nA capacitor leakage, 60% conversion | 2.8 |
| Capacitor leakage 1 nA | 3.3 |
| Capacitor leakage 100 nA | 0 |
| 47 nA gated path (TPL5111 timer + TPS22860 switch) | 1.4 |
| 30% conversion | 0 |
| LoRaWAN framing (25-byte PHY payload) | 2.0 |
| SF12 | 0.1 |

Break-even is ≈6 cm². The 60% figure has been shown in research ICs (Jung et al., ISSCC 2014) but is not available off the shelf. The thin-film battery assumed for storage (Cymbet CBC050) is discontinued and cannot carry the 29 mA burst, so a low-leakage burst capacitor of ≈2.4 mF is required. Its leakage is as decisive as the power path.

**Practical constraints.** A 10 cm² node holds ≈217 mCi of Ni-63: about $870 of isotope, and ≈21,700× the US exempt quantity (10 CFR 30.71), so it needs a licence. The repository's own defect model predicts near-zero yield for single-crystal membranes of 1 cm², so 10 cm² means tiling many small plates. Tritium is the only betavoltaic fuel sold under a general licence (City Labs).

## 4. Design checks

1. **Measure voltage first.** In this analysis the voltage per pair is both the largest loss and the largest uncertainty. Dark I-V and isotope-driven V_oc of the actual converter matter more than further collection optimisation.
2. **Optimise source and converter thickness together.** In periodic stacks the best source is 1–2 µm and moves thinner as converters thin. Isolated-cell calculations understate stack density by up to 2× for thin converters.
3. **Use thin sources when the isotope is the cost.** 50–300 nm sources give 3–4× more power per curie.
4. **Keep enriched C-14 out of the converter.** Use a separate source layer and low-nitrogen converters. This agrees with the existing Bristol/UKAEA design.
5. **Design the power path and storage with the cell.** Quiescent current plus storage leakage must stay below ≈20–30 nA per 10 cm². Boost harvester ICs do not meet this and cannot cold-start. Direct drive or nano-Iq linear paths can.

## 5. Discussion

The transport results agree with the backscatter data and with the published ≈2 µm optimum. The device model over-predicts isotope cells by ≈2.5×. That miss is itself informative: it points to the converter's voltage under nanoampere injection, not to collection or source geometry, as the gap between electron-beam results and isotope cells. This is consistent with Bormashov's own diagnosis.

Watt-level claims for small diamond batteries exceed every number here by many orders of magnitude. On this model, even optimistic 100%-enriched stacks give well under 1 mW/cm³.

## 6. Limitations

- **Transport:** 1D slabs and smooth sources (real electroplated sources are rough, which lowers escape). There is no straggling or secondaries, which bounds the error at ±0.5 percentage points. The elastic model contributes −4% and stopping power ±10% contributes ∓4–5% on f_diamond at 2 µm. The saturated emission disagrees with two published simulations. Electrons below 0.5 keV deposit locally. The depth–dose centroid is 33% deeper than Everhart–Hoff.
- **Device:** the barrier fit fixes V_bi through a V_oc cap. Isotope-current V_oc is about 0.5 V above measured cells. The NIMS dark current is extrapolated four decades. Hopping conduction is missing. The 10 nm Pt contact is assumed.
- **Stacks:** device conversion from the isolated cell is applied to the stack deposition, assuming the same profile shape.
- **C-14:** nitrogen creation is computed; its electrical effect (trapping, charge state, space charge, annealing) is not.
- **System:** converter efficiency, gated-path current and storage leakage are assumptions, shown as ranges.

## 7. Falsifiable predictions

1. A well-passivated 6 µm PIM membrane on a calibrated Ni-63 source should show CCE ≥ 95% if its µτ corresponds to τ ≥ 10 ns. If CCE is high but V_oc is ≈1.0–1.1 V, the gap to our model is in the barrier or leakage, not collection.
2. Periodic stacks with 2 µm converters should give ≈2× the power density of 6 µm converters at the same source thickness.
3. A converter doped with C-14 at ≥1% should lose CCE within months, and much faster if space-charge build-up dominates. A pure C-14 source layer between undoped converters should not.

## AI disclosure

This study was designed, coded, run and written by an AI model (Claude, Anthropic) at the request of the repository maintainer. Separate AI agents carried out the literature and instrument research, the transport engine, a source-credibility audit (`docs/SOURCE_AUDIT.md`) and two adversarial reviews. Each reviewer worked from an assigned expertise area; none claims human credentials. No experiments were performed. Every number traces to code and data in this repository or to the cited sources.

## References

1. T. Shimaoka et al., Appl. Phys. Lett. 117, 103902 (2020). https://doi.org/10.1063/5.0020135
2. T. Shimaoka et al., IEEE Electron Device Lett. 45, 96 (2024). https://doi.org/10.1109/LED.2023.3333803
3. C. Delfaure, M. Pomorski et al., Appl. Phys. Lett. 108, 252105 (2016). https://doi.org/10.1063/1.4954013
4. V. Bormashov et al., Phys. Status Solidi A 212, 2539 (2015). https://doi.org/10.1002/pssa.201532214
5. V. Bormashov et al., Diamond Relat. Mater. 84, 41 (2018). https://doi.org/10.1016/j.diamond.2018.03.006
6. D. C. Joy, A Database of Electron–Solid Interactions (2004); description in Scanning 17, 270 (1995). https://doi.org/10.1002/sca.4950170501
7. G. Neubert, S. Rogaschewski, Phys. Status Solidi A 59, 35 (1980). https://doi.org/10.1002/pssa.2210590104
8. NIST ESTAR (SRD 124). https://physics.nist.gov/PhysRefData/Star/Text/ESTAR.html
9. A. Belghachi et al., Acta Phys. Pol. A 137, 324 (2020). https://doi.org/10.12693/APhysPolA.137.324
10. S. Maximenko et al., Sci. Rep. 9, 10892 (2019). https://doi.org/10.1038/s41598-019-47371-6
11. Alam et al., Appl. Radiat. Isot. 130, 80 (2017). https://inis.iaea.org/records/33x6b-std86
12. A. Rahastama et al., J. Phys. Conf. Ser. 1763, 012057 (2021). https://doi.org/10.1088/1742-6596/1763/1/012057
13. E. Yakimov, Appl. Radiat. Isot. (2016). https://www.sciencedirect.com/science/article/pii/S0969804316301154
14. University of Bristol, Diamond battery FAQs (2016). https://www.bristol.ac.uk/media-library/sites/cabot-institute-2018/documents/Diamond_battery_FAQs_Nov_2016.pdf
15. University of Bristol / UKAEA, carbon-14 diamond battery (2024). https://bristol.ac.uk/news/2024/december/diamond-battery-media-release.html
16. Li et al., AIP Advances 13, 115314 (2023). https://pubs.aip.org/aip/adv/article/13/11/115314/2921598/14C-diamond-as-energy-converting-material-in
17. C. A. McLellan et al., Nano Lett. 16, 2450 (2016). https://doi.org/10.1021/acs.nanolett.5b05304
18. J. Koike et al., Appl. Phys. Lett. 60, 1450 (1992). https://inis.iaea.org/records/1hhjs-7a004
19. Tarun et al., Diamond Relat. Mater. 63, 169 (2016). https://www.sciencedirect.com/science/article/abs/pii/S0925963515300315
20. Shimomura et al., Phys. Rev. Mater. 2, 094601 (2018). https://arxiv.org/abs/1805.10117
21. DOE Isotope Program, Nickel-63 product information. https://www.isotopes.gov/sites/default/files/2025-02/Nickel-63%20Product%20Information.pdf
22. ORNL, Ni-63 production. https://www.ornl.gov/news/making-radioactive-63ni-target-explosives
23. 10 CFR 30.71 Schedule B. https://www.ecfr.gov/current/title-10/chapter-I/part-30/subject-group-ECFR8cbc956477c3ceb/section-30.71
24. Element Six electronic-grade single-crystal diamond. https://www.e6.com/products/semiconductors
25. Datasheets:
    - TI BQ25570. https://www.ti.com/lit/ds/symlink/bq25570.pdf
    - Semtech SX1276. https://www.semtech.com/products/wireless-rf/lora-transceivers/SX1276
    - Micro Crystal RV-3028-C7. https://www.microcrystal.com/en/products/real-time-clock-rtc-modules/rv-3028-c7/
    - TI TPS7A02. https://www.ti.com/product/TPS7A02
    - TI TPL5111. https://www.ti.com/product/TPL5111
    - TI TPS22860. https://www.ti.com/product/TPS22860
26. W. Jung et al., ISSCC 2014 (3 nW harvester). https://ieeexplore.ieee.org/document/6757486/
27. C-14 in reactor graphite: https://inis.iaea.org/records/ra9zm-q9930/files/47090161.pdf ; https://pmc.ncbi.nlm.nih.gov/articles/PMC5784945/
28. Betavolt BV100 announcement (company claim, via news). https://world-nuclear-news.org/articles/nuclear-battery-chinese-firm-aiming-for-mass-mark
29. SEC Litigation Release 26323 (2025). https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323
