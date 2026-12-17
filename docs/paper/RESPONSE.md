# Response to reviewers (v0.1 → v0.2)

Two independent AI reviewers attacked draft v0.1 without seeing each other's reports:
- **Reviewer 1:** device physics and diamond defects. [Full report](reviews/review-1-device-physics.md)
- **Reviewer 2:** radiation transport, isotope supply and nanowatt electronics. [Full report](reviews/review-2-transport-systems.md)

Both recommended **major revision**. A separate audit rated every cited source ([SOURCE_AUDIT.md](../SOURCE_AUDIT.md)).

Every major comment was accepted. Where a criticism changed a number, the number was recomputed, not reworded.

## What changed, by comment

| # | Criticism | Verdict | Change in v0.2 |
|---|---|---|---|
| R1-M1 | Novelty overclaimed: the η split, the thickness optimum and C-14→N transmutation are all published | Accepted | New "What is and is not new" paragraph; prior work cited (Bormashov 2018, Alam 2017, Maximenko 2019, Belghachi 2020, Rahastama 2021, Yakimov 2016, Bristol 2016 FAQ, Li 2023). Title changed from "validated" to "partially validated". Contributions narrowed to four specific items |
| R1-M2 | Transmutation: 5 ppb is a growth spec, not a failure limit; grown-in N is a poor proxy; space charge missed; primary displacement-threshold citations needed | Accepted | 5 ppb relabelled. Lifetime estimate from capture cross-sections added (τ ≈ 0.06–0.6 ns at 1 ppm). Space-charge threshold added (≈16 ppt). Tarun 2016 caveat added. McLellan 2016 and Koike 1992 cited directly. Conclusion softened to "the effect is unmeasured" |
| R1-M3 | The barrier fit sits where the model caps V_oc at V_bi; FF is an artefact of that; isotope V_oc assumes no leakage | Accepted | Explained in Methods. Shunt sensitivity added (10⁸ Ω·cm² → η 1.02%). The FF row is relabelled "consistency" |
| R1-M4 | NIMS isotope-current comparison is unresolvable | Accepted | Reported as a 2.6–3.3% range; "cancels" replaced by "comparable" |
| R1-M5 | "Collection is not the bottleneck" holds only at τ = 30 ns; the voltage factor is the bigger loss | Accepted | Lifetime sensitivity table added. Finding 1 now names the voltage factor as the largest and least certain loss. Design check 1 is now "measure voltage first" |
| R1-M6 / R2-M4 | "6 of 8 within 10%" is unfair; no isotope-driven check; the Bormashov 2015 "agreement" was a fit | Accepted | Table 1 split by role. Two isotope comparisons added, and **both fail by ≈2.5×**; this is reported in the abstract. The Shimaoka temperature row is moved to text. Depth–dose mismatch (+33%) added. The Discussion's "agreement" sentence removed |
| R1-M7 / R2-M3b | f_diamond unvalidated; saturated emission 2–3× below two published simulations | Accepted (open) | Discrepancy stated with both values. Straight-line bound (2.52 µW/cm²) given. Geant4/PENELOPE benchmark listed as required (ROADMAP priority 2) |
| R1-M8 / R2-M5a | Abstract 55 cm² vs body 57 cm²; both misattributed to the harvester IC alone | Accepted | IC alone ≈16 cm²; with radio, clock and conversion ≈58 cm². Same numbers now in code, paper, docs and test labels |
| R1-M8 / R2-M5b | BQ25570 15 µW cold start omitted | Accepted | Added (≈230 cm²); `scenario.js` now returns `coldStartArea` |
| R2-M1 | Stack densities used vacuum boundaries, not a periodic stack | Accepted | Periodic-stack transport (9 units) added to `design_study.js`. Densities recomputed for 1, 2, 6 and 15 µm converters. The optimum moved to 1–1.5 µm for thin converters, and densities rose up to 2× |
| R2-M2 | 100% Ni-63 doesn't exist; cost, licensing and C-14 supply missing | Accepted | All headline numbers at 20%, with 100% as a bound. Cost (≈$870 per 10 cm² node), exempt-quantity comparison, C-14 supply and Betavolt claim test added |
| R2-M3a | Quantify the CSDA approximation | Accepted | Reviewer 2's δ-ray, elastic and stopping-power sensitivity cited in Methods and Limitations |
| R2-M3d | Single seed; no error bars | Accepted | Four seeds per stack point; 1σ shown in Fig. 1 and Table 3.3 |
| R2-M5c,d | One chip used as a straw man; 20 nA path needs a parts list | Accepted | Nano-Iq LDO, research-IC 60% converter, and TPL5111 + TPS22860 path cited; design check 5 narrowed to boost ICs |
| R2-M5e | Burst-capacitor leakage omitted | Accepted | `capLeak` input added to `scenario.js` (default 10 nA, stated assumption); sensitivity table shows 100 nA → 0 messages/day |
| R2-M5f | SX1276 is 29 mA at +13 dBm, not 28 mA at +14 dBm | Accepted | Corrected in code, docs and web app |
| R2-M5g | 10 cm² node: licensing, yield and tiling caveats | Accepted | Added to Section 3.5 |
| R2-M7 | C-14 section contradicts itself ("beats any separate-source design") | Accepted | Sentence removed. Like-for-like table added; fresh efficiencies are similar (7–8%) |
| R2-m2 | `design_study.js` overwrites results for any N | Accepted | Output path is now an argument |
| R1/R2 minor: SEC wording | "By consent, without admitting or denying" | Accepted | Paper, EVIDENCE.md |
| R2-m4 | Third-party mirror links | Accepted | Every flagged mirror or preprint link replaced with its DOI or official page across the repo (source audit) |

## What we did not change, and why

- **The device model was not re-tuned to hit the isotope measurements.** Fitting the barrier or shunt to Bormashov's cells would erase the only two independent isotope comparisons the project has. They stay as reported misses until new data allow an out-of-sample test.
- **Reviewer 1's Bormashov 2015 estimate is quoted as a reviewer estimate.** It used a PIM converter in place of Bormashov's Schottky geometry. A run with their exact converter is on the roadmap.

## Remaining disagreements

None. Both reviewers' central points stand: the device voltage and the source emission are the two places where the model is least trustworthy, and the paper now says so in its abstract.
