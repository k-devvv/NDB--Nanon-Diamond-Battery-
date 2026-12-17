# Status and roadmap

## Fixed so far

| Version | What was wrong | What changed |
|---|---|---|
| v1 → v2.0 | Straight-line electrons with a 0.62 depth factor and a 1.6× nickel stretch | Single-scattering Monte Carlo; backscatter within a few % of Joy's database |
| v1 → v2.0 | Made-up surface-loss curve | Analytic collection with a measurable interface recombination velocity, fitted to NIMS EBIC-style data |
| v1 → v2.0 | Voltage forced to 95% of built-in voltage | Built-in voltage from Fermi levels with incomplete ionisation; dark current from SRH, thermionic emission and a fitted diode term |
| v1 → v2.0 | No temperature, instruments, validation or realistic yield | Freeze-out physics, datasheet-limited virtual instruments, live validation, defect-limited yield |
| Red team 2 | Schottky carriers drifted the wrong way | Fixed |
| Red team 2 | Fill-factor loss wrongly forced into series resistance by an arbitrary 2% compensation | Removed; ideality fitted to measured fill factors |
| Red team 2 | "Fully depleted" membrane wasn't depleted | Intrinsic-grade doping |
| Red team 2 | "11 of 16 predictions" overstated | Rows labelled; headline counts only independent predictions (6 of 8) |
| v2.0.1 | No tests, CI, contributor guide or citation | 18 physics and scenario tests in CI, contributor files, CITATION.cff |
| v2.1 | No real-world check | Field-test station against datasheet loads; evidence map |
| v2.2 | No governance, source audit or paper; stack density used isolated cells; one-number field results; web flaws table never rendered | GOVERNANCE.md; source audit with DOIs; paper revised after two adversarial reviews; periodic stacks; sensitivity ranges; duplicate-id bug fixed |

## Still to fix

Ordered by how much each item limits trust in the results.

| Priority | Gap | Why it matters | What would fix it |
|---|---|---|---|
| 1 | **Model over-predicts real Ni-63 cells ≈2.5×** (V_oc ≈1.6 V vs ≈1.0–1.1 V measured) | Every absolute power number inherits it | Dark I-V and isotope-driven V_oc of one well-characterised converter; then test leakage or barrier-inhomogeneity models out of sample |
| 2 | Ni-63 saturated emission 2–3× below two published simulations | f_diamond is the second-largest loss | Code-to-code benchmark against Geant4 or PENELOPE on a bare Ni-63 slab, with definitions tabulated; or a calibrated emission measurement |
| 3 | No dark I-V for any diamond p-n diode; NIMS beam current unknown | p-n vs membrane ranking stays unresolved (2.6–3.3%) | Find or measure them |
| 4 | Effect of transmuted nitrogen unmeasured (trapping vs space charge) | The C-14 design check rests on it | Lifetime and field measurements on C-14-doped or nitrogen-implanted converters under beta flux |
| 5 | Bormashov 2015 compared only with a stand-in converter | Second isotope check is rough | Re-run with their exact Schottky geometry |
| 6 | Missing hopping conduction | Low-temperature collapse predicted ≈25 K too warm | Impurity-band conduction model |
| 7 | Some instrument specs rest on third-party copies (Keithley 4200A, 6430, B2980A, CR-110, ZEISS) | Virtual-instrument noise floors may be off | Re-read official datasheets (source audit list) |
| 8 | Four benchmark values relayed through reviews | Not checked against primaries | Check each against its DOI; exclude from scoring until then |
| 9 | Converter efficiency, gated-path current, capacitor leakage at nanowatt input | Field-test message rate spans 0–3.3/day | Bench measurement of one power path |
| 10 | No tritium source | The only generally licensed betavoltaic fuel | Add H-3 spectrum and a published benchmark |
| 11 | Repository settings (Pages, description, topics, Discussions) | The live-lab link 404s until Pages is on | Maintainer: Settings → Pages; About ⚙️; Settings → General → Features |

## Out of scope

Isotope production, enrichment, extraction or handling procedures; investment or commercial advice.
