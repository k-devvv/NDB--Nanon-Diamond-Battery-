# Real-world scenarios: what can a diamond betavoltaic cell actually run?

The lab's **Field test** station runs the validated cell models against real, purchasable low-power parts. Every part figure comes from its manufacturer's datasheet. Anything that isn't from a datasheet is a labelled assumption and a slider in the app. Reproduce the numbers with `npm run validate:scenarios`.

**Cells used:** a 2 µm, 20%-enriched Ni-63 source (21.7 mCi/cm²) between two diamond cells. Areas are cm² of source; both faces are used.

| Design | Power at 25 °C | Max-power voltage | Current at max power |
|---|---|---|---|
| PIM membrane 6 µm | 64.7 nW/cm² | 1.52 V | 42.5 nA/cm² |
| NIMS p-n diode | 66.6 nW/cm² | 2.38 V | 28.0 nA/cm² |

## The parts

| Part | Datasheet figure used | Source |
|---|---|---|
| Micro Crystal RV-3028-C7 real-time clock | 45 nA at 3 V; runs from 1.1 to 5.5 V; −40 to +85 °C | [Micro Crystal](https://www.microcrystal.com/en/products/real-time-clock-rtc-modules/rv-3028-c7/) |
| Semtech SX1276 LoRa transceiver | 0.2 µA sleep (1 µA max); 29 mA transmitting at +13 dBm, 3.3 V; −40 to +85 °C | [Semtech](https://www.semtech.com/products/wireless-rf/lora-transceivers/SX1276), datasheet Rev. 7 |
| TI BQ25570 harvester power manager | 488 nA quiescent (typical, at 2.1 V); cold start needs 0.6 V **and 15 µW** | [TI datasheet](https://www.ti.com/lit/ds/symlink/bq25570.pdf) |
| Cymbet EnerChip CBC050 thin-film battery (discontinued) | 50 µAh at 3.8 V; 2.5% + 1.5% per year self-discharge; 300 µA pulse limit; −20 to +70 °C | [Datasheet](https://docs.rs-online.com/b286/0900766b810d31ce.pdf) |
| LoRa time on air | Semtech AN1200.13 formula: 41 ms at SF7, 1.16 s at SF12 (12-byte payload, 125 kHz) | Computed in `src/scenario.js` |

## Results (PIM membrane, 25 °C)

| Scenario | Result | Why |
|---|---|---|
| **Real-time clock, powered directly** | **Works from ≈1.06 cm².** 1.5 cm² keeps it running for 50 years of Ni-63 decay | The cell's ≈1.5 V sits inside the clock's 1.1–5.5 V range, so no power chip is needed |
| **Off-the-shelf harvester chip (BQ25570)** | **The chip alone equals ≈16 cm² of cell; with a sleeping radio, the clock and 60% conversion, ≈58 cm²; cold start needs ≈230 cm²** | Its 15 µW cold-start requirement means it only works from pre-charged storage |
| **Power-gated LoRa sensor** | **Needs ≈6 cm² before it can send anything.** 10 cm² gives **0 to ≈3.3 messages a day** (baseline 2.8) | Standby (clock + gated path + capacitor leakage + battery self-discharge) is ≈226 nW; each message costs ≈4.9 mJ. See the sensitivity table below |
| **Cold site, −40 °C** | Cell power **rises** to 75 nW/cm²; the thin-film battery is out of its rating | Diamond's voltage rises in the cold. Storage, not the cell, sets the low-temperature limit |
| **Hot site, +85 °C** | Cell power falls to 55 nW/cm² (membrane) or 49 nW/cm² (p-n) | Higher dark current lowers voltage |
| **Radio burst** | Needs a ≈2.4 mF low-leakage capacitor | 29 mA for 41 ms is about 97× the thin-film battery's 300 µA pulse limit. The capacitor's leakage is as decisive as the power path |

## What this means in real life

1. **The cell is a trickle charger, not a power supply.** It suits loads that sleep almost all the time: clocks, memory retention, tamper and event loggers, and sensors that report a few times a day.
2. **The power electronics matter as much as the diamond.** Common harvester chips burn 20–30× the cell's output in quiescent current alone. A working product needs either direct drive, like the clock, or a power path with quiescent current in the tens of nanoamps. That last figure is a design target, not a datasheet value.
3. **Storage is the second bottleneck.** The buffer must hold millijoules for radio bursts while leaking far less than about 20 nA per cm² of cell.
4. **Decay is predictable.** Ni-63 loses about 0.7% of its output per year, so a 50-year design oversizes the cell by ≈1.4×.
5. **Temperature favours the cell.** Diamond keeps working across the parts' full −40 to +85 °C range; batteries and capacitors are what limit extreme sites.

## Sensitivity: messages per day for 10 cm² (one input changed at a time)

| Input changed | Messages/day |
|---|---|
| Baseline: 20 nA gated path, 10 nA capacitor leakage, 60% conversion, 12-byte raw packet | 2.8 |
| Capacitor leakage 1 nA | 3.3 |
| Capacitor leakage 100 nA | 0 |
| 47 nA gated path ([TPL5111](https://www.ti.com/product/TPL5111) timer + [TPS22860](https://www.ti.com/product/TPS22860) switch) | 1.4 |
| 30% conversion | 0 |
| LoRaWAN framing (25-byte payload) | 2.0 |
| SF12 | 0.1 |

## Practical constraints

- A 10 cm² node holds ≈217 mCi of Ni-63: about $870 of isotope at ≈$4000/Ci, and about 21,700× the US exempt quantity (10 µCi, [10 CFR 30.71](https://www.ecfr.gov/current/title-10/chapter-I/part-30/subject-group-ECFR8cbc956477c3ceb/section-30.71)). It needs a licence.
- Real isotope-driven diamond cells measured so far run at ≈1.0–1.1 V and deliver about 2.5× less than this model (see [docs/paper](paper/paper.md)). Scale every result here down accordingly until a cell is measured.

## Assumptions (all exposed as sliders in the app)

- **Converter efficiency of 60% at nanowatt input.** Shown in research chips ([Jung et al., ISSCC 2014](https://ieeexplore.ieee.org/document/6757486/)), not available off the shelf.
- **20 nA quiescent for the power-gated path.** A target. A TPS22860 switch plus the clock's interrupt gets close; a timer or comparator adds 35–75 nA.
- **10 nA burst-capacitor leakage.** Achievable with selected parts; datasheet maximums are often µA.
- **1 mJ per message** for waking the microcontroller and reading a sensor.
- **The clock's 45 nA is taken at the cell's voltage.** The datasheet figure is at 3 V; the current is usually lower at lower voltage, which makes this conservative.

## What would confirm it in a real test

Build the 10 cm² clock-plus-LoRa node on the probe station, with the source assayed and the cell's I-V measured first. Then log messages per day and storage voltage for a month. The model predicts ≈2.8 messages a day at 25 °C with the baseline assumptions. A shortfall would most likely come from cell voltage, converter efficiency or storage leakage.
