# Source credibility audit: NDB--Nanon-Diamond-Battery- (branch `repo-polish`)

*AI research-integrity audit, 2026-12-17. The repository was read and not changed.*

## Summary

The repo's files (README.md, docs/*.md, data/benchmarks.json, data/materials.json, data/lab.json, src/scenario.js, and the SRC and INSTR arrays in web/app.js) contain **91 unique external URLs**, not counting the repo's own badge, Actions and Pages links. They resolve to **84 distinct sources**. Four more works are cited by name only, through a review or another paper (Han 2024, Liu Am-241, Tsubota 2015, McLellan 2016), which gives **88 sources** in total.

Ratings:
- **High: 63.** Peer-reviewed papers, NIST, SEC, ISO and DOE records, and manufacturers' own datasheets.
- **Medium: 13.** Preprint or book chapter, compiled databases, distributor or reseller copies, withdrawn standard editions, university safety sheets, and one unidentified review-relayed paper.
- **Low: 12.** Wikipedia, news, a company website, an AI-generated summary page, and unverified third-party copies of datasheets.

**No retractions, expressions of concern or corrections were found.** I checked every DOI in Crossref (which carries Crossmark and Retraction Watch signals) and every PubMed or PMC item in Europe PMC.

Key problems:

1. **Primary copies are not linked.** Fourteen scholarly citations point to an index record, preprint or mirror instead of the DOI: ADS, OSTI, PubMed, KCI, arXiv, an INFN temp folder, KAERI and pubt.io. Four of the arXiv preprints have since been published in journals.
2. **Ni-63 decay constants are mis-sourced.** materials.json marks them "confidence: high", but sources them to a Monte Carlo model (Belghachi) and a GaAs device paper (Butera). Neither is a nuclear-data source.
3. **Some instrument specs shown in the web app rest only on Low sources:**
   - Keithley 4200A specs come from a university copy of the older 4200-SCS sheet.
   - The 6430 and B2980A sheets come from a hobbyist archive.
   - The CR-110 sheet is a TRIUMF wiki copy.
   - The ZEISS SEM specs come from a Liverpool facility page.
4. **Some links don't support the claim beside them:**
   - The Glovebox row links a Hidex wipe-test note. It gives neither the O₂/H₂O spec nor the SRM 4226d uncertainty.
   - "Radioactive material licence" links ISO 2919:1999, which is not a licensing document.
   - The Element Six substrate entry includes a Coherent datasheet. Coherent is a different supplier.
   - The two sealed-source standards cited are withdrawn editions.
5. **Two non-citable links:**
   - pofolia.com, an AI-generated summary page.
   - Wikipedia, which is in the web app's public reference list.
6. **Simulations and claims presented as evidence.**
   - Belghachi 2019 is a simulation. benchmarks.json labels it correctly.
   - Betavolt BV100 figures are company claims relayed by news. They are labelled correctly.
   - Review-relayed numbers (Han 2025: Han 2024, Liu Am-241, Pu-238; Shimaoka 2021: Tsubota 2015) should be checked against their primaries.

**Method and limits.** Direct HTTP from the sandbox was blocked for every host. I verified metadata through Crossref, Europe PMC and arXiv records, plus page fetches where they worked.

- **Opened in full:** the SEC release, the pubt.io copy, the NIST SRM 4226d certificate and Ni-63 page, the ESTAR page, ISO 14644-1, 2919 and 9978, WNN, phys.org, the Ioffe band-structure page, the Linkam page, the Hidex note, the two NIMS MDR pages, pofolia, the koreascience PDF, the NUAA PDF, the Torino manuscript, and five arXiv abstract pages.
- **Could not open:** hal.science (blocked by an Anubis challenge).
- **Not opened:** the remaining manufacturer pages, ndb.technology and the Cornell EBIC notes. They are rated by host and type, not by content.

**Rating convention.** The Rating column rates the *cited work*. A peer-reviewed paper linked through an unofficial copy stays High, and the "Repo link is primary?" column flags the link.

Legend: PR = peer-reviewed. "None (CR)" = no retraction or correction in Crossref. "None (CR+EPMC)" = checked in Crossref and Europe PMC. "n/c" = not checked (no DOI).

## Source table

### Device and benchmark literature

| Source | Type | Venue/year | DOI | PR | Primary URL | Repo link is primary? | Retractions | Rating | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Shimaoka et al., diamond pn betavoltaic | Journal article | Appl. Phys. Lett. 117, 103902 (2020) | 10.1063/5.0020135 | Yes | https://doi.org/10.1063/5.0020135 | No. hal.science deposit (not opened: Anubis block); url_alt has DOI plus pofolia | None (CR) | High | Main fit target. E-beam (SEM) measurement, not isotope. |
| Shimaoka et al., temperature dependence | Journal article (+ author draft and data) | IEEE EDL 45(1), 96–99 (2024) | 10.1109/LED.2023.3333803 (MDR: 10.48505/nims.4404) | Yes | https://doi.org/10.1109/LED.2023.3333803 | No. ADS abstract record; MDR draft is author-deposited (official NIMS repository) | None (CR) | High | MDR file is the pre-publication draft, © IEEE. |
| Delfaure et al., scCVD membranes | Journal article | Appl. Phys. Lett. 108, 252105 (2016) | 10.1063/1.4954013 | Yes | https://doi.org/10.1063/1.4954013 | No. OSTI/INIS bibliographic record | None (CR) | High | Repo author list leaves out **M. Pomorski** (Crossref has 5 authors). |
| Bormashov et al., Ni-63 Schottky microbattery | Journal article | phys. stat. sol. (a) 212(11), 2539–2547 (2015) | 10.1002/pssa.201532214 | Yes | https://doi.org/10.1002/pssa.201532214 | Yes (Wiley) | None (CR) | High | Fit is "not independent" (repo says so). Pu-238 alpha entry cites this paper via the Han review; check it in the primary. |
| Bormashov et al., 200-cell Ni-63 battery | Journal article | Diam. Relat. Mater. 84, 41–47 (2018) | 10.1016/j.diamond.2018.03.006 | Yes | https://doi.org/10.1016/j.diamond.2018.03.006 | Yes (ScienceDirect) | None (CR) | High | |
| Tarelkin et al., Schottky metals by EBIC | Journal article | phys. stat. sol. (a) 213(9), 2492–2497 (2016) | 10.1002/pssa.201533060 | Yes | https://doi.org/10.1002/pssa.201533060 | Yes | None (CR) | High | |
| Grushko et al., thin drift layer | Journal article | Appl. Radiat. Isot. 157, 109017 (2020) | 10.1016/j.apradiso.2019.109017 | Yes | https://doi.org/10.1016/j.apradiso.2019.109017 | No. PubMed | None (CR+EPMC) | High | Repo used the abstract only (it says so). |
| Han et al., review of diamond nuclear batteries | Review article | Functional Diamond 6(1) (online 2025-12-21) | 10.1080/26941112.2025.2601399 | Yes | https://doi.org/10.1080/26941112.2025.2601399 | Yes (T&F) | None (CR) | High | Repo calls it "Han 2026". Values taken from it are **secondary**. |
| Han et al., SBD converter at ~mA (cited only via review) | Journal article | ACS Appl. Electron. Mater. 6(12), 8849–8854 (2024) | 10.1021/acsaelm.4c01552 | Yes | https://doi.org/10.1021/acsaelm.4c01552 | n/a (no direct link) | None (CR) | High | Benchmark 7 rests on the review's summary; cite the primary. |
| Liu et al., Am-241 alphavoltaic (cited only via review, ref 35) | Unidentified | n/a | not found | ? | n/a | n/a | n/c | Medium (as relayed) | Primary not identified: no title, year or DOI in the repo. |
| Zhang et al., wide-bandgap betavoltaic | Journal article (OA) | Nanomaterials 15(9), 635 (2025) | 10.3390/nano15090635 | Yes | https://doi.org/10.3390/nano15090635 | PMC copy (authorised archive) | None (CR+EPMC) | High | |
| Krasnov et al., Si p-i-n with plated Ni-63 | Journal article (OA) | Nucl. Eng. Technol. 51(8), 1978–1982 (2019) | 10.1016/j.net.2019.06.003 | Yes | https://doi.org/10.1016/j.net.2019.06.003 | No. KCI index record | None (CR) | High | |
| Uhm et al., electroplated Ni-63 betavoltaic | Journal article (OA) | Nucl. Eng. Technol. 48(3), 773–777 (2016) | 10.1016/j.net.2016.01.010 | Yes | https://doi.org/10.1016/j.net.2016.01.010 | KoreaScience (KISTI) full text: legitimate OA copy | None (CR) | High | |
| Liu et al., planar source thickness | Journal article | J. Radioanal. Nucl. Chem. 304(2), 517–525 (2015) | 10.1007/s10967-014-3879-2 | Yes | https://doi.org/10.1007/s10967-014-3879-2 | No. PDF on an NUAA institute server (unverified copy of a Springer article) | None (CR) | High | Replace the link. |
| Belghachi et al., Ni-63 source model | Journal article (preprint linked) | Acta Phys. Pol. A 137(3), 324–331 (2020); arXiv:1903.09098 | 10.12693/APhysPolA.137.324 | Yes (published version) | https://doi.org/10.12693/APhysPolA.137.324 | No. arXiv preprint | None (CR) | High | **Monte Carlo model, not a measurement.** benchmarks.json labels it right, but materials.json uses it for Ni-63 decay constants at "confidence: high". |
| Betavolt BV100 (WNN) | News of company claims | World Nuclear News, 16 Jan 2024 | none | No | same | n/a | n/a | **Low** | 100 µW, 3 V, 15×15×5 mm, 50 y: company claims, no I-V or activity. Repo labels it a claim and a ceiling only (correct). |
| Phys.org story on Bormashov 2018 | Science news | 2018 | none | No | Use the DOI of Bormashov 2018 | n/a (url_alt) | n/a | **Low** | Secondary; drop or keep only as an alternate link. |
| Pofolia entry on Shimaoka 2020 | AI-generated summary (site's own label) | n/a | none | No | Use the DOI | n/a (url_alt) | n/a | **Low** | Not citable. Remove. |
| Wikipedia, "Betavoltaic device" | Encyclopedia | live page | none | No | n/a | n/a | n/a | **Low** | In the web app's public SRC list. Replace with Han 2025 review. |
| Wikipedia, "Diamond battery" | Encyclopedia | live page | none | No | n/a | n/a | n/a | **Low** | C-14 numbers actually come from the UMich sheet; drop. |

### Transport, ranges, backscatter, detectors

| Source | Type | Venue/year | DOI | PR | Primary URL | Repo link is primary? | Retractions | Rating | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Neubert & Rogaschewski, backscatter 15–60 keV | Journal article | phys. stat. sol. (a) 59(1), 35–41 (1980) | 10.1002/pssa.2210590104 | Yes | https://doi.org/10.1002/pssa.2210590104 | **No.** PDF in a `temp/` folder on an INFN Geant4 server: unofficial copy, link-rot risk | None (CR) | High | 5 and 10 keV columns are Bishop's data as tabulated (repo notes this). |
| Joy, *A Database of Electron–Solid Interactions* | Compiled database (+ PR description) | 2004 file; Scanning 17(5), 270–275 (1995) | 10.1002/sca.4950170501 (description paper) | Description yes; file no | https://doi.org/10.1002/sca.4950170501 | No. .doc in a personal Cornell CLASSE directory | n/c | Medium | Compilation of other groups' measurements. "Measured" is fair, but it is secondary and has no official host. |
| NIST ESTAR | Government database | NIST SRD 124 (ICRU 37 basis) | 10.18434/T4NC7P (confirm on NIST page) | Official | https://physics.nist.gov/PhysRefData/Star/Text/ESTAR.html | No. KAERI mirror of the 1992 ESTAR (`m=6`, `m=28`); official link only in url_alt | n/c | High | ESTAR has no diamond entry (graphite 1.7 g/cm³ or a user-defined material). The repo's density scaling is its own; say so. |
| Hirano et al., substrate effects | Journal article | phys. stat. sol. (a) 215(22), 1800333 (2018) | 10.1002/pssa.201800333 | Yes | https://doi.org/10.1002/pssa.201800333 | Yes | None (CR) | High | Repo shortens the title (full title adds "…and an 8 mm Square Radiation Energy Spectrometer"). |
| Shimaoka, Koizumi, Kaneko, radiation-detector review | Review article | Functional Diamond 1(1), 205–220 (2021) | 10.1080/26941112.2021.2017758 | Yes | https://doi.org/10.1080/26941112.2021.2017758 | Yes | None (CR) | High | Repo says "2022". Used for many µτ, Ed and vsat values: these are secondary. |
| Tsubota et al., high-T CCE (cited only via review) | Journal article | NIM A 789, 50–56 (2015) | 10.1016/j.nima.2015.04.002 | Yes | https://doi.org/10.1016/j.nima.2015.04.002 | n/a (review linked) | None (CR) | High | Cite the primary. |
| Sato et al., scCVD spectrometry | Journal article | EPL 108, 42001 (2014) | 10.1209/0295-5075/108/42001 | Yes | https://doi.org/10.1209/0295-5075/108/42001 | Yes (EPL site) | None (CR) | High | |
| Lo Giudice et al., lateral IBIC | Journal article (postprint linked) | pss RRL 5(2), 80–82 (2011) | 10.1002/pssr.201004488 | Yes | https://doi.org/10.1002/pssr.201004488 | Accepted manuscript in Univ. Torino IRIS (legitimate green OA) | None (CR) | High | Add the DOI next to it. |
| Newsom et al., 200 keV e⁻ irradiation of diamond | Journal article (preprint linked) | Phys. Rev. B 114(6) (2026); arXiv:2509.06517 | 10.1103/hls1-92jc | Yes (published) | https://doi.org/10.1103/hls1-92jc | No. arXiv PDF | None (CR) | High | Used only to cite McLellan 2016 second-hand. |
| McLellan et al., focused e⁻ irradiation (cited only via Newsom) | Journal article | Nano Lett. 16(4), 2450–2454 (2016) | 10.1021/acs.nanolett.5b05304 | Yes | https://doi.org/10.1021/acs.nanolett.5b05304 | n/a | None (CR) | High | Primary source for the ≈145 keV threshold. Cite directly. |
| Cornell "Introduction to EBIC" | Informal notes (Confluence attachment) | n/a | none | No | n/a | n/a | n/a | **Low** | Not opened. Use a textbook or review for the EBIC method. |

### Material constants

| Source | Type | Venue/year | DOI | PR | Primary URL | Repo link is primary? | Retractions | Rating | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Nebel, bulk/general properties of diamond | Book chapter (arXiv preprint linked) | *Nanodiamonds* (Elsevier, 2017) pp. 1–24; arXiv:2005.03884 | 10.1016/B978-0-32-343029-6.00001-5 | Editorial review only | https://doi.org/10.1016/B978-0-32-343029-6.00001-5 | No. arXiv v1 | None (CR) | Medium | arXiv title "Bulk electronic properties…" differs from the chapter title "General properties of diamond". The heaviest-used constants source (Eg, dopants, mobility, vsat); compiles others' data. |
| Ioffe NSM Archive, Diamond (basic.html, bandstr.html) | Compiled database | undated | none | No | same | Yes (Ioffe) | n/a | Medium | Basic-parameter table (Eg 5.46–5.6 eV, Nc/Nv, ni) has no on-page primary references. |
| Zhao et al., diamond power-device review | Review | Materials 17(14), 3437 (2024) | 10.3390/ma17143437 | Yes | https://doi.org/10.3390/ma17143437 | PMC copy | None (CR+EPMC) | High | Secondary for constants. |
| Ramos et al., polarization quenching | Journal article | Materials 15(1), 388 (2022) | 10.3390/ma15010388 | Yes | https://doi.org/10.3390/ma15010388 | PMC copy | None (CR+EPMC) | High | Repo uses it for Ed = 42–43 eV and pair energy (values quoted from others). |
| Isberg et al., high carrier mobility | Journal article | Science 297(5587), 1670–1672 (2002) | 10.1126/science.1074374 | Yes | https://doi.org/10.1126/science.1074374 | No. PubMed | None (CR+EPMC; only a Perspective comment is linked) | High | |
| Hasan et al., THz/high-power review | Review | Nanomaterials 14(5), 460 (2024) | 10.3390/nano14050460 | Yes | https://doi.org/10.3390/nano14050460 | PMC copy | None (CR+EPMC) | High | Secondary. |
| Pernot et al., Hall hole mobility | Journal article | Phys. Rev. B 81, 205203 (2010) | 10.1103/PhysRevB.81.205203 | Yes | same | Yes (DOI) | None (CR) | High | Repo marks it "NOT ACCESSED". Obtain it before fitting the p-layer, as the repo itself says. |
| Is-haqzai et al., mobility review and model | Journal article (preprint linked) | Diam. Relat. Mater. 164, 113558 (2026); arXiv:2601.10807 | 10.1016/j.diamond.2026.113558 | Yes | https://doi.org/10.1016/j.diamond.2026.113558 | No. arXiv | None (CR) | High | Published open access (CC BY); switch the link. |
| Konishi et al., exciton lifetime | Journal article (preprint linked) | Phys. Rev. B 102, 195204 (2020); arXiv:2009.14351 | 10.1103/PhysRevB.102.195204 | Yes | https://doi.org/10.1103/PhysRevB.102.195204 | No. arXiv | None (CR) | High | Published title adds "and quantum efficiency". |
| Kozák et al., free-exciton PL decay | Journal article | Opt. Lett. 37(11), 2049 (2012) | 10.1364/OL.37.002049 | Yes | https://doi.org/10.1364/OL.37.002049 | No. PubMed | None (CR+EPMC) | High | |
| Verona et al., portable diamond dosimetry | Journal article | Rev. Sci. Instrum. 95(11) (2024) | 10.1063/5.0235400 | Yes | https://doi.org/10.1063/5.0235400 | No. PubMed | None (CR+EPMC) | High | Secondary for the pair-creation energy. |
| Li et al., SBD edge-termination review | Review | Sensors 25(22), 6974 (2025) | 10.3390/s25226974 | Yes | https://doi.org/10.3390/s25226974 | PMC copy | None (CR+EPMC) | High | Secondary for barrier pinning and Ron. |
| Araujo et al., diamond for electronics | Review | Materials 14(22), 7081 (2021) | 10.3390/ma14227081 | Yes | https://doi.org/10.3390/ma14227081 | PMC copy | None (CR+EPMC) | High | |
| Weis, ohmic contact resistance review | Review | Materials 19(7), 1424 (2026) | 10.3390/ma19071424 | Yes | https://doi.org/10.3390/ma19071424 | PMC copy | None (CR+EPMC) | High | |
| Wang et al., Ir/H-diamond ohmic contact | Journal article | Sci. Rep. 7 (2017) | 10.1038/s41598-017-09380-1 | Yes | https://doi.org/10.1038/s41598-017-09380-1 | PMC copy | None (CR+EPMC) | High | |
| Butera et al., GaAs Ni-63 cell vs T | Journal article | Appl. Radiat. Isot. 125, 42–47 (2017) | 10.1016/j.apradiso.2017.04.002 | Yes | https://doi.org/10.1016/j.apradiso.2017.04.002 | No. PubMed | None (CR+EPMC) | High (as a paper) | **Misapplied**: a device paper used as the source for Ni-63 decay data. |

### Nuclear data, standards, safety, regulation

| Source | Type | Venue/year | DOI | PR | Primary URL | Repo link is primary? | Retractions | Rating | Notes |
|---|---|---|---|---|---|---|---|---|---|
| NIST SRM 4226d certificate (Ni-63) | Government certificate | NIST, 2011, rev. 2017 | none | Official | same | Yes | n/a | High | Checked: 85.94 kBq/g ± 0.84 % (k = 2); T½ = 101.1 ± 1.4 y. Matches the repo. |
| NIST Ni-63 primary standardization | Government web page (archive) | NIST, 2011 (updated 2025) | none | Official | same | Yes | n/a | High | Archive page; project ended 2010. |
| NIDC Nickel-63 product information | Government product sheet | DOE NIDC, 2025 | none | Official | same | Yes | n/a | High | |
| Oregon State EHS Ni-63 data sheet | University safety sheet | n/a | none | No | same | Yes | n/a | Medium | Secondary nuclear data; fine for handling guidance. |
| U-Michigan EHS C-14 sheet | University safety sheet | 2016 | none | No | same | Yes | n/a | Medium | Source of the C-14 numbers. Prefer NNDC for decay data. |
| ISO 14644-1:2015 cleanroom classes | International standard | ISO, 2015 | none | Standard | https://www.iso.org/standard/53394.html | Yes | n/a | High | Correctly matched to the cleanroom item. |
| ISO 2919:1999 sealed sources | International standard (withdrawn) | ISO, 1999 | none | Standard | https://www.iso.org/standard/54441.html (ISO 2919:2012, current) | No. Public.Resource.Org copy of the withdrawn edition | n/a | Medium | Linked from the "Radioactive material licence" row, which it doesn't support. |
| ISO 9978:1992 leak tests | International standard (withdrawn) | ISO, 1992 | none | Standard | https://www.iso.org/standard/70598.html (ISO 9978:2020, current) | No. Public.Resource.Org copy of the withdrawn edition | n/a | Medium | Update to the 2020 edition. |
| SEC Litigation Release No. 26323 (NDB, Inc.) | Government record | SEC, 11 Jun 2025 | none | Official | https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323 | **No.** pubt.io redistribution (it says unaltered, but doesn't link sec.gov) | n/a | High | Final judgments entered 9 Jun 2025 **by consent, without admitting or denying**. Judgment PDF: https://www.sec.gov/files/litigation/litreleases/2025/judg26323-ndb.pdf |
| NDB, Inc. website | Company site | live | none | No | same | Yes | n/a | **Low** | Fine only for "what the company says". Not opened in this audit. Archive a dated snapshot. |

### Instruments, materials, components

| Source | Type | Venue/year | DOI | PR | Primary URL | Repo link is primary? | Retractions | Rating | Notes |
|---|---|---|---|---|---|---|---|---|---|
| Keithley 4200-SCS Technical Data Rev. M | Datasheet (third-party copy) | Keithley, older model | none | No | https://www.tek.com/en/datasheet/4200a-scs-parameter-analyzer-datasheet | **No.** Univ. Utah nanofab copy | n/a | **Low** | **Model mismatch**: specs quoted for the 4200A-SCS (app.js INSTR, lab.json) come from the older 4200-SCS sheet. |
| Tek app note, low-current 4200A-SCS | Vendor application note | Tektronix | none | No | same | Yes | n/a | High | |
| Tek C-V testing applications guide | Vendor application note | Tektronix | none | No | same | Yes | n/a | High | |
| Keithley 4200A-CVIV datasheet | Datasheet (distributor copy) | Keithley | none | No | tek.com datasheet library (URL not verified) | No. Transcat | n/a | Medium | |
| Keithley 6430 specifications (Rev F, 2011) | Datasheet (archive copy) | Keithley, 2011 | none | No | https://www.tek.com/en/support/datasheets-manuals-software-downloads?model=6430 | **No.** xdevs.com hobbyist archive | n/a | **Low** | All 6430 specs in lab.json rest on this copy. |
| Keysight B2980B datasheet | Datasheet | Keysight | none | No | same (`/us/en/` path preferred) | Yes (jp/ja path) | n/a | High | |
| Keysight B2980A datasheet 5991-4878EN | Datasheet (archive copy) | Keysight, 2014 | none | No | https://www.keysight.com/us/en/assets/7018-04484/data-sheets/5991-4878.pdf | **No.** xdevs.com | n/a | **Low** | B2987 2 pA accuracy and 16 s settling come from the A-series sheet (lab.json says "uncertain"). |
| Lake Shore CRX-VF | Product page | Lake Shore | none | No | same | Yes | n/a | High | |
| Linkam HFS600E-PB4 | Product page | Linkam | none | No | https://www.linkam.co.uk/hfs600e-pb4-specifications | Linkam's own squarespace host (canonical is linkam.co.uk) | n/a | High | |
| ZEISS GeminiSEM 450 (Liverpool facility page) | University facility page | n/a | none | No | ZEISS GeminiSEM product page or datasheet (not verified) | **No** | n/a | **Low** | lab.json says "uncertain", but app.js INSTR shows "0.02–30 kV, 3 pA–40 nA" as a plain spec. |
| Kleindiek EBIC analog | Product page | Kleindiek | none | No | same | Yes | n/a | High | |
| Seki SDS6K catalogue | Manufacturer catalogue | Cornes Technologies, 2025 | none | No | same | Yes (Seki's parent/distributor) | n/a | High | |
| FZU SDS6K equipment page | Institute facility page | n/a | none | No | n/a | n/a (secondary) | n/a | Medium | |
| GEMaC Plassys BJS150 page | Lab facility page | n/a | none | No | same | Yes (for that lab's setup) | n/a | Medium | |
| Element Six ELSC datasheet | Datasheet (reseller copy) | Element Six | none | No | https://www.e6.com/products/semiconductors (no official PDF found) | No. diamondabrasivesaustralia.com.au | n/a | Medium | |
| Element Six CVD Diamond Handbook | Manufacturer handbook | Element Six | none | No | same | Yes | n/a | High | |
| Coherent electronic-grade SC diamond | Datasheet | Coherent | none | No | same | Yes | n/a | High | **Wrong supplier**: listed as url_tertiary for the Element Six ELSC substrate. |
| ORTEC AM-1, 672, EASY-MCA, 807 (4 pages) | Product pages | ORTEC/AMETEK | none | No | same | Yes | n/a | High (×4) | |
| Cremat CR-110 | Datasheet (third-party copy) | Cremat | none | No | Cremat's own site (URL not verified) | **No.** TRIUMF wiki copy | n/a | **Low** | CR-110 noise "200 e⁻ + 4 e⁻/pF" in app.js INSTR rests on this copy. |
| Amptek A250 | Product page | Amptek | none | No | same | Yes | n/a | High | |
| HORIBA LabRAM HR Evolution | Brochure | HORIBA | none | No | same | Yes | n/a | High | |
| Thermo RadEye B20 | Spec sheet | Thermo Fisher | none | No | same | Yes | n/a | High | |
| Hidex wipe-test note (420-002) | Vendor application note | Hidex | none | No | same | Yes | n/a | High | **Link mismatch** in app.js INSTR Glovebox row: it gives neither "<1 ppm O₂/H₂O" nor "SRM 4226d ±0.84 %". |
| MBRAUN LABmaster pro | Product page | MBRAUN | none | No | same | Yes | n/a | High | |
| Micro Crystal RV-3028-C7 | Product page/datasheet | Micro Crystal | none | No | same | Yes | n/a | High | |
| Semtech SX1276 | Product page/datasheet Rev. 7 | Semtech | none | No | same | Yes | n/a | High | |
| TI BQ25570 | Product page/datasheet | TI | none | No | same | Yes | n/a | High | |
| Cymbet EnerChip CBC050 | Datasheet (distributor copy) | Cymbet (discontinued) | none | No | no manufacturer copy found | No. RS Components | n/a | Medium | Acceptable; note the part is discontinued (the repo does). |

(The four ORTEC pages are counted as four sources in the totals.)

## Fixes recommended

### Replace links with primary copies (old → new)

- `https://pubt.io/view/D064540A7B2B643B0A1853B162DAD89A13D47AD5` → `https://www.sec.gov/enforcement-litigation/litigation-releases/lr-26323`. Also add the judgment PDF `https://www.sec.gov/files/litigation/litreleases/2025/judg26323-ndb.pdf`. Applies to README.md:184 and docs/EVIDENCE.md:60.
- `https://atom.kaeri.re.kr/cgi-bin/w3estar?m=6` and `?m=28` → `https://physics.nist.gov/PhysRefData/Star/Text/ESTAR.html`. Cite as NIST SRD 124, doi:10.18434/T4NC7P. Keep KAERI only as "mirror of the 1992 table actually used".
- `https://www.ge.infn.it/geant4/temp/mincheol/neubert_1980.pdf` → `https://doi.org/10.1002/pssa.2210590104`.
- `https://ui.adsabs.harvard.edu/abs/2024IEDL...45...96S/abstract` → `https://doi.org/10.1109/LED.2023.3333803`. Open copy: `https://doi.org/10.48505/nims.4404`.
- `https://www.osti.gov/biblio/22590816` → `https://doi.org/10.1063/1.4954013`. Also add M. Pomorski to the author list in benchmarks.json.
- `https://hal.science/hal-04094877v1/document` → `https://doi.org/10.1063/5.0020135` as the main link. Keep HAL as the open-access copy.
- `https://arxiv.org/abs/1903.09098` → `https://doi.org/10.12693/APhysPolA.137.324` (Acta Phys. Pol. A 137, 324, 2020).
- `https://arxiv.org/abs/2601.10807` → `https://doi.org/10.1016/j.diamond.2026.113558`.
- `https://arxiv.org/abs/2009.14351` → `https://doi.org/10.1103/PhysRevB.102.195204`.
- `https://arxiv.org/pdf/2509.06517` → cite McLellan 2016 directly, `https://doi.org/10.1021/acs.nanolett.5b05304`. Optionally add Newsom 2026, `https://doi.org/10.1103/hls1-92jc`.
- `https://arxiv.org/abs/2005.03884` → add `https://doi.org/10.1016/B978-0-32-343029-6.00001-5` (Nebel, *Nanodiamonds*, 2017). Note the title difference.
- PubMed links → DOIs:
  - 12215638 → `https://doi.org/10.1126/science.1074374`
  - 22660117 → `https://doi.org/10.1364/OL.37.002049`
  - 39540811 → `https://doi.org/10.1063/5.0235400`
  - 28407497 → `https://doi.org/10.1016/j.apradiso.2017.04.002`
  - 31889676 → `https://doi.org/10.1016/j.apradiso.2019.109017`
- `https://www.kci.go.kr/kciportal/landing/article.kci?arti_id=ART002530188` → `https://doi.org/10.1016/j.net.2019.06.003`.
- `https://iint.nuaa.edu.cn/_upload/.../f393de31-....pdf` → `https://doi.org/10.1007/s10967-014-3879-2`.
- PMC links may stay (authorised copies), but add DOIs (see the table).
- `https://xdevs.com/doc/Keithley/6430/SPEC-6430_F_Oct_2011.pdf` → `https://www.tek.com/en/support/datasheets-manuals-software-downloads?model=6430`.
- `https://xdevs.com/doc/HP_Agilent_Keysight/5991-4878EN…pdf` → `https://www.keysight.com/us/en/assets/7018-04484/data-sheets/5991-4878.pdf`.
- `https://www.nanofab.utah.edu/wp-content/uploads/2022/12/4200-SCS-TechDataSht_RevM.pdf.pdf` → `https://www.tek.com/en/datasheet/4200a-scs-parameter-analyzer-datasheet`. Then **re-read the 4200A-PA specs**: the current values came from the older 4200-SCS sheet.
- `https://linkamscientific.squarespace.com/hfs600e-pb4-specifications` → `https://www.linkam.co.uk/hfs600e-pb4-specifications`.
- `https://law.resource.org/pub/us/cfr/ibr/inc/iso/iso.2919.1999.pdf` → `https://www.iso.org/standard/54441.html` (ISO 2919:2012).
- `https://law.resource.org/pub/us/cfr/ibr/inc/iso/iso.9978.1992.pdf` → `https://www.iso.org/standard/70598.html` (ISO 9978:2020).

### Remove or replace weak sources

- Delete `https://pofolia.com/article/4671?lang=en` from benchmarks.json url_alt. The site labels it an AI-generated summary.
- web/app.js SRC: replace `https://en.wikipedia.org/wiki/Betavoltaic_device` with Han et al. 2025, `https://doi.org/10.1080/26941112.2025.2601399`.
- lab.json source_c14 and protocols[1]: drop `https://en.wikipedia.org/wiki/Diamond_battery`, or label it "background only".
- lab.json substrate_e6_elsc: remove the Coherent datasheet from url_tertiary, or relabel it as an alternative supplier.

### Fix mismatched evidence

- **app.js INSTR Glovebox row.** Link `https://www.mbraun.com/en/products/glovebox-workstations/articles/labmasterpro.html` for the "<1 ppm" spec and `https://tsapps.nist.gov/srmext/certificates/4226d.pdf` for "±0.84 %". Both are already in lab.json. The ±0.84 % figure was checked against the certificate.
- **lab.json facility "Radioactive material licence".** Link the regulator, not ISO 2919. For example, US NRC 10 CFR Part 30, or the national regulator where the lab would operate. No URL was verified in this audit.
- **materials.json isotope_Ni63** (mean 17.4 keV, Emax 66.9 keV, T½, specific activity, "confidence: high"). Re-source it to nuclear data: NNDC/ENSDF `https://www.nndc.bnl.gov/ensnds/63/Ni/beta_decay.pdf`, or BIPM Monographie 5, plus NIST SRM 4226d for T½. Keep Belghachi only for the source self-absorption model.

### Claims to soften or annotate

- docs/EVIDENCE.md, SEC row: add "final judgments entered **by consent, without admitting or denying** the allegations". "The SEC alleged" is already accurate.
- docs/EVIDENCE.md, "Ni-63 doesn't damage diamond": cite McLellan 2016 as the primary measured threshold. It is a threshold argument, not a radiation-damage measurement on a cell, so keep "Computed" for the conclusion.
- app.js INSTR rows for ZEISS (0.02–30 kV, 3 pA–40 nA), CR-110 noise and Keithley 4200A noise and accuracy: mark them "unverified (third-party copy)" until the official datasheets are read. lab.json already does this for the SEM.
- benchmarks.json entries relayed through reviews (Han2024_Schottky_ebeam, Alphavoltaic_Bormashov2015_Pu238, Alphavoltaic_Liu_Am241, CCE_alpha_Tsubota2015_highT): keep them "secondary" and exclude them from fit scoring until each is checked against its primary DOI. The Liu Am-241 primary has not been identified.
- Year labels: "Shimaoka 2022 review" → 2021 (Functional Diamond vol. 1); "Han 2026 review" → 2025 (online 21 Dec 2025).
- ESTAR note: diamond isn't an ESTAR material. State that CSDA ranges are graphite or amorphous-carbon mass ranges, rescaled by the repo.
