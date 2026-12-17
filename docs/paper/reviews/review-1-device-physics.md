# Referee report — "Where the energy goes in diamond betavoltaics: a validated open simulation study…" (draft v0.1)

Reviewer role: hostile peer reviewer, wide-bandgap device physics and diamond electronics. This review was written by an AI model; it does not claim human credentials.
Files reviewed: `docs/paper/paper.md`, `src/*.js`, `validation/design_study.js`, `validation/refit.js`, `validation/memb.js`, `test/smoke.js`, `data/benchmarks.json`. No repository file was edited. My scripts and outputs are in `/home/claude/review1/scripts/` and `/home/claude/review1/design_out.txt`.

## Recommendation: **Major revision**

The code is careful and open, the arithmetic checks out, and the authors are unusually honest about labelling fitted quantities. But the paper overclaims in three places:

1. **Novelty.** All three headline findings, or their central idea, are already published.
2. **"Validated."** The device model has about one truly independent device-level check. It has never been tested against an isotope-driven diamond cell. When I ran it against one (Bormashov 2015), it over-predicted power about 2.5×.
3. **The transmutation conclusion.** The paper treats it as established. It rests on a 5 ppb growth specification rather than a device threshold, and it misses the space-charge mechanism, which is probably the dominant one.

Two further problems:
- The PIM barrier "fit" happens where the model clamps V_oc at V_bi.
- The isotope-current V_oc of about 1.6 V comes from an ideal thermionic diode with no leakage path. It is plausible but unvalidated.

None of this is fatal to an "open accounting tool" paper. All of it is fatal to the paper as currently framed.

---

## Reproduction log (what I actually ran)

| Run | Result | Paper says |
|---|---|---|
| `node validation/design_study.js 8000` (10.5 s) | Ni-63 2 µm: f_diamond 25.2%, η 2.97%, 0.332 µW/cm², 237 µW/cm³; 50 nm: η 9.47%; transmutation 36.0 h / 300 d; recoil 7.1 eV | 25.1–25.5%, 2.9%, 0.327, 234; 9.5%; same — **reproduces** (MC noise ≈1–2%) |
| same, section B | encapsulated C-14 (30 µm PIM): **CCE 84.7–86.9%**; in-lattice 20/40 µm: **CCE 93–94% / 79–80%** | Not reported in the paper |
| `node validation/refit.js` | NIMS fitted Pout/Pbeam: 3.6 / 16.6 / 21.2 / 23.4% at 5/10/15/20 keV (measured 5.8 / 19 / 24 / 23%); FF at 5 keV 0.842 (measured 0.774); η(150 K) 14.7% (measured 18–24% at 150–300 K). Ni-63 NIMS V_oc **2.44 / 2.74 / 3.04 V** and η **2.58 / 2.95 / 3.32%** for an assumed beam current of 10 / 1 / 0.1 nA | NIMS η = 2.94%, given as a single number |
| `node test/smoke.js` | 18/18 pass in 1.6 s; Ni backscatter **28.6%** (Table 1 says 30.0%) | "18 checks in ≈2 s" ✔ |
| `scripts/sens.js` (mine) | 6 µm PIM, Ni-63 2 µm/20%: τ = 30 / 3 / 1 / 0.3 / 0.1 ns → CCE_mpp 99.3 / 93.0 / 82.3 / 62.5 / 39.8%, η 2.88 / 2.70 / 2.36 / 1.66 / 0.92%. R_sh = 10⁹ / 10⁸ / 10⁷ Ω·cm² → η 2.68 / 1.05 / 0.11%. N₂ = 10¹⁵ cm⁻³ → CCE 78%. In-lattice 40 µm, 10%: τ = 30 / 10 / 3 / 1 ns → CCE 79 / 63 / 39 / 18% | "collects ≈99%" |
| `scripts/delf.js` (mine) | Delfaure fit: V_bi = 1.860 V, V_oc = 1.850 V, **`vocCapped = true`**. Collected fraction vs V_j is non-monotonic near V_bi (0.649 at 1.84 V, 0.728 at 1.86 V). Unclamped thermionic V_oc would be 1.93 V. Fitted φ_B = 2.46 / 2.35 / 2.28 eV for the arbitrary N₂ = 10⁹ / 10¹¹ / 10¹³ | "Schottky barrier 2.35 eV fitted to V_oc" |
| `scripts/borm.js` (mine) | Bormashov-2015-like cell (2 µm Ni-63 on 50 µm Ni, 5 mCi/cm², one converter): **7.5 nW/cm², η 1.45%, V_oc 1.59 V**. Bormashov-2018-like (24%, 15 µm converters): V_oc 1.64 V, ideal stack 25 µW/cm³ | Measured: **3 nW/cm², 0.6%**; V_oc ≈ 1.0–1.1 V |

---

## Major comments

### M1. Novelty is overclaimed; all three headline findings have published precedent
- **The efficiency decomposition (Sec. 3.1) is not new.** Bormashov et al. (2018) write η = η_source·η_conv in their introduction. Their highlights already state the paper's finding 1: CCE was >90%, and efficiency was "limited by relatively low open-circuit voltage (~1.1 V)". The source/conversion split is also standard in betavoltaic reviews. [Bormashov 2018, DRM 84:41](https://www.sciencedirect.com/science/article/abs/pii/S0925963517307495)
- **The source-thickness trade-off (Sec. 3.2) is textbook.** Prior work covers it:
  - Bormashov (2018) has a "Battery volume optimization" section that thins the source and converters to maximise µW/cm³, and uses 2 µm foils.
  - Belghachi (2019) gives saturation near 2–3.5 µm.
  - Alam et al. (2017, MCNP) give 15% self-absorption at 0.1 µm and 28.5% at 0.4 µm. [Appl. Radiat. Isot. 130:80](https://inis.iaea.org/records/33x6b-std86)
  - A Sci. Rep. (2019) MC study of Ni-63 and H-3 with diamond absorbers reports a thickness optimum and saturation. [s41598-019-47371-6](https://www.nature.com/articles/s41598-019-47371-6)
  - Rahastama et al. (2021) report an optimum near 0.14 mg/cm². [J. Phys. Conf. Ser. 1763:012057](https://iopscience.iop.org/article/10.1088/1742-6596/1763/1/012057)
  - Yakimov (2016) already does SEM-to-isotope prediction for these devices. [Appl. Radiat. Isot. 2016](https://www.sciencedirect.com/science/article/pii/S0969804316301154)
- **The C-14 → N-14 substitution in diamond betavoltaics is published:**
  - Bristol's 2016 FAQ states that C-14 decays to N-14 and that nitrogen builds up. It argues the effect takes "hundreds of years" to matter because most current comes from clean diamond layers. That is exactly the paper's design rule 3 (separate source and converter). [Bristol FAQ 2016](https://www.bristol.ac.uk/media-library/sites/cabot-institute-2018/documents/Diamond_battery_FAQs_Nov_2016.pdf)
  - Li et al. (2023) model 14C→14N substitution in diamond with DFT, explicitly for a 14C betavoltaic. [AIP Adv. 13:115314](https://pubs.aip.org/aip/adv/article/13/11/115314/2921598/14C-diamond-as-energy-converting-material-in)
- **What may be new:** an explicit timescale table against an electronic-grade N specification, and an open, test-covered code with fitted/predicted labelling. That is a modest but legitimate contribution.

**Required change (Sec. 5), suggested wording:**
> "The decomposition η = f_diamond·CCE·qV_ocFF/ε follows Bormashov et al. (2018), and the source-thickness trade-off is well known [Alam 2017; Belghachi 2019; Bormashov 2018]. Our contribution is (i) an open, test-covered implementation in which every fitted parameter is labelled; (ii) the same trade-off recomputed for thin PIM converters; and (iii) explicit nitrogen-accumulation timescales for C-14 dissolved in the converter lattice. The underlying observation that C-14 decay leaves nitrogen in the lattice was noted by the Bristol group (2016) and modelled by DFT (Li et al. 2023)."

Abstract finding 3 must cite these works and drop the implication that the separate-layer rule is new.

### M2. The transmutation argument: the arithmetic is right, but the physics is incomplete and the conclusion is stated too strongly
**What is correct:**
- The rate is λ·x·n_C with n_C = 1.763×10²³ cm⁻³, which I verified.
- The maximum recoil is 7.07 eV. Maximum recoil occurs when the electron takes all of Q, so the electron-only formula is the correct bound.
- 7.07 eV is well below any measured displacement threshold, so the daughter stays substitutional.
- No vacancy is created. N_s is immobile at device temperatures (aggregation needs HPHT annealing above ~1700 °C), so no annealing or NV formation is expected.

**What is missing or wrong:**
1. **5 ppb is a growth specification, not a device-failure threshold.** "Exceeds 5 ppb within 36 h" reads as "fails in 36 h". It does not mean that. Detector and optical grades with 10–1000 ppb N still collect charge. Replace with a µτ([N]) estimate, τ ≈ 1/(σ v_th [N_trap]), using cited capture cross-sections. Shimomura et al. (2018) give B electron capture σ = 1.3×10⁻¹⁴ cm² and N exciton capture σ = 3.1×10⁻¹⁴ cm². [Phys. Rev. Mater. 2:094601](https://arxiv.org/abs/1805.10117) Then push the result through the model's own τ dependence. My run: 40 µm in-lattice CCE goes from 79% at τ = 30 ns to 18% at τ = 1 ns. With σ ~10⁻¹⁵–10⁻¹⁴ cm², 1 ppm of traps gives τ ~ 0.03–0.3 ns, so the qualitative conclusion probably survives. Show it rather than assert it.
2. **Grown-in N is not a clean proxy for transmutation N.** Grown-in nitrogen arrives with NV, NVH, vacancy clusters and growth-sector and dislocation changes. Tarun et al. (2016) found CCE falling with NV concentration. [DRM 63:169](https://www.sciencedirect.com/science/article/abs/pii/S0925963515300315) Transmutation creates isolated N_s with no vacancies, so it could be *less* harmful than the same amount of grown-in N. Secroun et al. (2007) show photoconduction controlled by lattice N even at light doping, which supports the paper's direction; cite both. ["Photoconductive properties of lightly N-doped scCVD diamond", DRM 16:953](https://doi.org/10.1016/j.diamond.2006.12.052) A critic will raise this first.
3. **Charge state.** Right after β⁻ decay the daughter has Z+1 and the old electron count, so it is N_s⁺, isoelectronic with C. It becomes P1 (N_s⁰) only after capturing an electron. N_s is a 1.7 eV deep donor; thermal emission at 300 K takes effectively forever. Its charge state is therefore set by capture of β-generated carriers and by compensation with B, not by equilibrium. Under continuous irradiation, trap filling ("priming", well known in diamond detectors) can make deep traps partly passive. Discuss this.
4. **The missed and likely dominant mechanism is space charge.** A zero-bias intrinsic layer of width W is screened by a net fixed charge N ≈ 2εV_bi/(qW²). For W = 20 µm and V_bi = 1.86 V, that is ≈ 3×10¹² cm⁻³, about 16 ppt. At 1% enrichment, N_s is created at ≈ 7×10⁹ cm⁻³ s⁻¹.
   - In the model's own PIM (N₂ = 10¹¹ B), N overcompensates the boron within about 15 s.
   - In real material (ppb B), overcompensation takes hours to days.
   - If even ~10⁻³ of the new N is charged, the built-in field collapses within days.
   - The model's own N₂ sensitivity confirms the scale: N₂ = 10¹⁵ cm⁻³ cuts 6 µm CCE from 99% to 78%.

   Add this as a mechanism. It probably dominates trapping.
5. **Displacement threshold.** The paper uses "≈30 eV" from a secondary arXiv citation. Primary sources are McLellan et al. (2016), 30 ± 4 eV with a 145 ± 15 keV electron threshold, and Koike et al. (1992), 37.5–47.6 eV depending on direction. [Koike, APL 60:1450](https://inis.iaea.org/records/1hhjs-7a004); [arXiv:2509.06517](https://arxiv.org/pdf/2509.06517) Note a self-consistency point: a 156 keV C-14 β can transfer up to 33 eV to a carbon atom. At the paper's 30 eV, the ~0.08% of C-14 betas above 145 keV (my integration of the allowed spectrum) can displace carbon. The vacancy yield is negligible (≲10⁻⁸ per decay), so it does not change the conclusion. State it, because it shows that no NV is formed.
6. **Engage the Bristol claim** that build-up takes "hundreds of years" to matter. It applies to the encapsulated geometry, which the paper agrees with. Say so explicitly.

**Suggested abstract wording for finding 3:**
> "C-14 dissolved in the converter lattice transmutes to substitutional nitrogen at 1.2 ppm per year per 1% enrichment (no displacement: the 7 eV recoil is below the 30–48 eV threshold), as noted previously [Bristol 2016; Li 2023]. Using literature capture cross-sections, this reduces the carrier lifetime below ~1 ns within months at 1–10% enrichment, and ionised nitrogen at the ppt level can screen the built-in field of a thick zero-bias converter sooner. Whether transmutation nitrogen traps as strongly as grown-in nitrogen, which is accompanied by vacancy complexes, is untested. We therefore recommend separating the source from the converter, as in the Bristol design."

### M3. Delfaure "barrier fit": φ_B is determined in the model's V_oc ≤ V_bi clamp regime, and FF is an artifact of that regime
- `DEV.iv` sweeps V_j only up to V_bi. At the Delfaure operating point (J_sc ≈ 725 µA/cm² for the assumed 0.01 cm²), the current is still positive at V_j = V_bi. The code then sets V_oc to the last terminal voltage, and `vocCapped` is true in my run.
- The fit therefore sets **V_bi = V_oc + 0.01 V**. It does not determine φ_B. φ_B = V_bi + (E_F − E_V) of the "intrinsic" layer, and that layer is modelled as p-type with an arbitrary N₂ = 10¹¹. Changing N₂ to 10⁹ or 10¹³ moves φ_B from 2.46 to 2.28 eV.
- Physically, the built-in potential of a metal/i/p⁺ structure is set by the metal and the p⁺ Fermi level, not by the i-layer. Real "intrinsic" scCVD has ppb N and B, with E_F pinned near one of them.
- **The FF of 0.831** is produced by the Hecht term as the field (V_bi − V)/W → 0. Collection falls from 0.99 to 0.65, with a non-monotonic glitch at the ψ = 10⁻³ floor. There is no diffusion in the depletion region. FF is a consequence of the clamp, not a diode-physics prediction.
- At isotope currents (J_sc ≈ 22 nA/cm², 4.5 decades lower), V_oc = 1.63 V comes from a pure thermionic diode: n = 1.1, A** = 90, J₀ = 2.5×10⁻³³ A/cm², R_sh = 10¹⁵ Ω·cm², SRH negligible because n_i ~ 10⁻²⁷ cm⁻³. None of this regime is tested.
- For comparison, the 2.2–2.5 eV range is consistent with unannealed metal/O-terminated diamond (Muret et al. 2015), but annealing lowers it to ~1 eV. [arXiv:1501.04790](https://arxiv.org/abs/1501.04790v3) Measured isotope-driven diamond Schottky V_oc values are ≈1.0–1.1 V (Bormashov 2018). The Bristol FAQ says "close to 1.9 V" for its Ni-63 device, but that is not peer reviewed.
- 1.6 V is plausible, but it sits at the optimistic end, and the conversion factor scales linearly with it. Leakage dominates at nA/cm²: R_sh = 10⁸ Ω·cm² cuts η from 2.88% to 1.05%.

**Required changes:**
- Remove the V_bi clamp, or extend the sweep and document it.
- Re-label φ_B as an effective V_bi parameter.
- Add diffusion in the space-charge region, or use a 1D drift-diffusion solver.
- Show V_oc and η bands for leakage (R_sh 10⁸–10¹²), n_TE 1.0–2.0 with J₀ refitted, and φ_B ±0.2 eV.
- State that the model's V_oc of about 1.6 V exceeds every peer-reviewed isotope-driven diamond V_oc.

### M4. The NIMS diode at isotope currents is an extrapolation artifact, so the Sec. 3.1 comparison is not resolvable
- n = 5 means V_oc falls by n·kT·ln10 ≈ 0.30 V per decade. The extrapolation spans about four decades.
- The Shimaoka beam current was never recovered (`benchmarks.json`: "not recovered"); 1 nA is assumed. `refit.js` itself shows NIMS Ni-63 V_oc of 2.44–3.04 V and η of 2.58–3.32% across 10–0.1 nA. The "2.94% vs 2.89%" tie and the sentence "the membrane's lower voltage cancels its collection advantage" sit inside this ±12% band, before any uncertainty in n or leakage is added.
- The fitted NIMS residuals belong in Table 1 as "fitted" rows: Pout/Pbeam −12% at 15 keV and −38% at 5 keV; FF +9% at 5 keV; V_oc −6.5% at 5 keV. They bound the model error.

**Suggested wording:**
> "At Ni-63 current densities the NIMS diode's V_oc is an extrapolation of an n = 5 fit over ~4 decades and depends on the unrecovered beam current (2.4–3.0 V for 10–0.1 nA). Within this uncertainty the PIM and p-n cells give the same total efficiency (2.6–3.3%)."

### M5. "Collection is not the bottleneck" holds only for thin, long-lifetime PIM membranes in this model
- It rests on τ = 30 ns. That value is not measured for any modelled device, and it is applied to both carriers and to the quasi-neutral regions.
- At τ = 3 / 1 / 0.3 ns, CCE_mpp is 93 / 82 / 62%.
- Published scCVD values reach this range: Hirano et al. (2018), µτ_e = 1.8×10⁻⁵ cm²/V, so τ_e ≈ 9 ns. [pss(a) 215:1800333](https://onlinelibrary.wiley.com/doi/full/10.1002/pssa.201800333)
- The paper's own runs contradict the general statement: encapsulated C-14 with 30 µm converters gives CCE 85–87%; in-lattice gives 79–94%; NIMS gives 74%.
- Design rule 1 ("optimise the source before the converter") conflicts with the paper's own decomposition. The voltage factor (11.4%) is a larger loss than f_diamond (25%). It also has demonstrated headroom: 28% for the NIMS diode under e-beam, a factor of ~2.5.

**Suggested wording:**
> "For ≤6 µm PIM membranes with carrier lifetimes ≥10 ns, collection exceeds 97% and is not the limiting factor (cf. Bormashov 2018). For thicker converters (≥20 µm) or τ ≤ 3 ns, collection losses of 10–40% reappear."

Rewrite design rule 1 so that the source and the junction voltage are treated as comparable levers.

### M6. The validation headline ("6 of 8 untuned predictions within 10%") is not a fair summary
- **Four of the eight are transport backscatter checks**, not device checks. Two of them are the *same simulated number* (C at 20 keV, 5.5%) compared with two datasets that disagree with each other by 12% (Joy 5.7%, Neubert 6.4%). The comparison passes one and fails the other. Browning's cross-section was itself fitted to Mott cross-sections and benchmarked on backscatter, so agreement is partly built in.
- **Monte Carlo noise is not reported.** Ni backscatter is 30.0% in Table 1 and 28.6% in `npm test`. The "0%" error is luck.
- **Delfaure I_sc and CCE are one measurement counted twice.** CCE = I_sc/(I_beam·gain_ideal). Both mainly test ε = 13 eV (literature 12.8–13.6 eV, ±3%) and backscatter. They do not test the device model.
- **Delfaure FF depends on the fitted, clamped barrier (M3).** Area, Pt thickness (10 nm), membrane thickness (15 µm) and τ (30 ns) are all assumed. The Delfaure abstract gives neither thickness nor metal. [OSTI 22590816](https://www.osti.gov/biblio/22590816)
- **Shimaoka (2024) published only "drops significantly below 100 K".** The "efficiency halves" criterion is the authors' own. The model also under-predicts the 150 K efficiency (14.7% against a measured 18–24% band). The 2024 beam energy is marked "NOT VERIFIED" in `benchmarks.json`.
- **There is no isotope-driven validation at all,** although the only two measured isotope-driven diamond devices are in `benchmarks.json`. My run of the paper's PIM model on a Bormashov-2015-like stack gives 7.5 nW/cm² and η 1.45%, against a measured 3 nW/cm² and 0.6%. That is a factor of 2.5, with V_oc 1.59 V against ~1.0–1.1 V measured. My run uses the paper's PIM converter, not Bormashov's 60 µm Schottky. The authors should redo it with that converter's parameters, but the burden is on them to show agreement before claiming it.
- **Sec. 5's "Our numbers agree with the measured record: 0.6% … for Bormashov's 2015 Schottky cell" is unsupported,** and the model's own output contradicts it.

**Required changes:**
- Split Table 1 into "transport" (4 rows) and "device" (Delfaure I_sc only, as truly independent), and add the fitted-row residuals.
- Add MC 1σ for every simulated entry.
- Add Bormashov 2015 and 2018 isotope comparisons, whatever the outcome.

**Suggested abstract wording:**
> "The transport engine reproduces 3 of 4 backscatter measurements within 10% and the ESTAR CSDA range within 1%. The device model, after fitting, reproduces e-beam V_oc and FF of two diamond diodes. Its one independent device check (Delfaure I_sc, +2%) mainly tests the pair energy. Against the only isotope-driven diamond measurement we could simulate (Bormashov 2015) it over-predicts power by ~2.5×, which we attribute mainly to V_oc."

Also drop "validated" from the title, or qualify it ("transport-validated").

### M7. f_diamond, called "the bottleneck", is itself unvalidated and may be biased low
- The paper's Limitations section admits a ~2× gap to Belghachi's saturated emission (3.28 µW/cm² per face, Ni-backed; the model gives ≈1.5 µW/cm² per face at 4 µm). This is waved off because Belghachi is "itself a simulation". But Liu (2018, 3.24 µW/cm² saturation, as cited by Belghachi) and Alam (2017, MCNP: 28.5% self-absorption at 0.4 µm) also show less self-absorption than this model (≈38–43% loss at 0.3–0.5 µm).
- The transport uses CSDA with no energy straggling and no secondaries. That is known to misplace energy deposition near the range end, which is exactly where thickness optima live.

**Required change:** benchmark the same Ni-63/Pt/diamond stack against Geant4 (Livermore/Penelope physics), PENELOPE or MCNP6, or against measured emission data. Show f_diamond(t_s) with an uncertainty band. Until then, state that the efficiency values in Fig. 1 may be low by up to 2× at saturation.

### M8. System-level numbers: one inconsistency, one misattribution and one omission that changes the conclusion
- **Inconsistency and misattribution.** The abstract says the harvester IC "draws more quiescent power than ≈55 cm² of cell produces"; Sec. 3.4 says 57 cm². Both come from `scenario.js`, whose load is BQ25570 Iq (488 nA × 3 V) **plus** SX1276 sleep (0.2 µA) **plus** the RTC, divided by an assumed 60% conversion efficiency. The IC alone needs 1.46 µW, which is ≈23 cm² without conversion loss and ≈38 cm² with it. (The smoke-test label "1 cm² cannot run a BQ25570" is also misleading.)
- **Omission.** The BQ25570 cannot start at all from this source. The datasheet gives cold-start V_IN ≥ 600 mV and a **minimum cold-start input power of 15 µW typical** (≈230 cm² of this cell). Normal charging needs ≥5 µW input (≈77 cm²). [TI BQ25570 datasheet](https://ti.com/lit/gpn/BQ25570) This, not quiescent current, is the binding constraint.
- **Overgeneral rule.** "Off-the-shelf harvester ICs do not meet this" is too broad. Off-the-shelf nano-Iq regulators exist, for example the TI TPS7A02 LDO: 25 nA Iq, 1.5–6 V input. [TI TPS7A02](https://www.ti.com/product/TPS7A02) Design rule 4 should say "boost harvester ICs", and list LDO and direct-drive options.
- **Direct drive of the RTC (≥1.1 V)** depends on the unvalidated 1.5 V V_mp (M3). At the measured ~1.0 V Schottky V_oc, direct drive fails. Give a sensitivity.

---

## Minor comments
1. **SEC sentence (Intro).** Make it precise: "The SEC alleged that NDB's 25 August 2020 press release falsely claimed tests at two laboratories and two signed beta customers; NDB and its CEO consented to final judgments, entered 9 June 2025, without admitting or denying the allegations." [SEC LR-26323](https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323)
2. **Numbers that differ between sections for the same configuration** (2 µm Ni-63, 6 µm PIM): f_diamond is 25.5% (Sec. 3.1), 25.1% (Sec. 3.2) and 25.2% in my rerun; µW/cm³ is 234 vs 237. Quote one run and give its 1σ.
3. **Sec. 3.3: "beats any separate-source design at the same thickness"** is not computed anywhere. The printed results show encapsulated 1 µm C-14 at η 8.07%, above in-lattice at 6.85–7.33%. Remove it or support it.
4. **Sec. 3.3 omits CCE values** (in-lattice 79–94%, encapsulated 85–87%). They contradict finding 1 as stated and must be reported.
5. **Stack density.** 237 µW/cm³ assumes free-standing 6 µm membranes, zero packaging, 100% Ni-63 and 10 nm Pt. State this next to Bormashov's measured 10 µW/cm³ (24% Ni-63, 15 µm cells, packaged). The model's equivalent ideal stack is 25 µW/cm³.
6. **Recoil.** State that 7.1 eV is the *maximum* (the mean is much lower). Use the N-14 daughter mass; the code uses the C-14 mass, which makes a negligible difference but is cleaner.
7. **Pair energy.** ε = 13 eV is used as exact. Propagate 12.8–13.6 eV into CCE and the conversion factor.
8. **Ni-63 spectrum.** "Allowed shape + Fermi function" omits screening and exchange corrections, which matter below ~5 keV and so for thin-layer deposition. Compare with a BetaShape spectrum.
9. **Hecht with average field.** For the p-n diode the field is triangular, not uniform. In all cases diffusion inside the space-charge region is neglected. Say so in Sec. 2, not only implicitly.
10. **Fig. 1** needs MC error bars. 15,000 electrons gives ~1–2% noise, comparable to the differences between the 2 µm and 3 µm points that set the stack optimum.
11. **Ref. 10** is a secondary citation; cite McLellan 2016 and Koike 1992 directly. Add Bristol FAQ 2016, Li 2023, Bormashov 2018 (decomposition), Alam 2017, Tarun 2016, Secroun 2007, Shimomura 2018 and Muret 2015.
12. **Delfaure efficiency.** The abstract quotes 9.4%, but P_max / (20 keV × 5.19 nA) = 10.1%. Note the inconsistency. Add the model's P_max (1.85 V × 7.25 µA × 0.831 = 11.1 µW, +6%) as a fitted-dependent check.
13. **"Table 1. Independent predictions (never tuned)"** includes rows that depend on fitted φ_B and assumed τ, Pt thickness and area. Re-title it, or move those rows.
14. **100% enriched C-14 diamond** (Sec. 3.3, encapsulated) is far beyond any demonstrated growth. Lead with the 1–10% cases.
15. **Conclusion.** "Diamond betavoltaics are a microwatt technology" should read "nanowatt per cm², microwatt per cm³". The paper's own numbers are 0.03–0.36 µW/cm² at 100% enrichment.

## What the authors should keep
The explicit fitted/predicted/consistency labelling, energy conservation to 10⁻¹⁴, the open tests and the honest Limitations section are better than most published betavoltaic modelling papers. With the changes above, a defensible version of this paper is an open, partially validated accounting tool. It shows that the source and the junction voltage, not collection, limit thin-membrane cells, and that C-14 must not be dissolved in the converter. That version would be publishable.
