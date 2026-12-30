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
| Semtech SX1276 LoRa transceiver | 0.2 µA sleep; ≈28 mA transmitting at +13 dBm; −40 to +85 °C | [Semtech](https://www.semtech.com/products/wireless-rf/lora-transceivers/SX1276), datasheet Rev. 7 |
| TI BQ25570 harvester power manager | 488 nA quiescent (typical); cold start needs 0.6 V and 15 µW (typical) | [TI](https://www.ti.com/product/BQ25570) |
| Cymbet EnerChip CBC050 thin-film battery (discontinued) | 50 µAh at 3.8 V; 2.5% + 1.5% per year self-discharge; 300 µA pulse limit; −20 to +70 °C | [Datasheet](https://docs.rs-online.com/b286/0900766b810d31ce.pdf) |
| LoRa time on air | Semtech AN1200.13 formula: 41 ms at SF7, 1.16 s at SF12 (12-byte payload, 125 kHz) | Computed in `src/scenario.js` |

## Results (PIM membrane, 25 °C)

| Scenario | Result | Why |
|---|---|---|
| **Real-time clock, powered directly** | **Works from ≈1.06 cm².** 1.5 cm² keeps it running for 50 years of Ni-63 decay | The cell's ≈1.5 V sits inside the clock's 1.1–5.5 V range, so no power chip is needed |
| **Off-the-shelf harvester chip (BQ25570) + sleeping radio** | **Needs ≈57 cm² just to stay awake** | 488 nA quiescent plus 0.2 µA radio sleep is about 2 µW, roughly 30× what 1 cm² delivers. Starting from empty is harder: 15 µW at 0.6 V is 25 µA, or ≈590 cm², so the storage must be charged beforehand |
| **Power-gated LoRa sensor** | **Needs >5 cm² before it can send anything.** 10 cm² gives ≈3.7 messages a day; 25 cm² gives ≈15 | Standby (clock + gated path + battery self-discharge) is ≈196 nW; each message costs ≈4.5 mJ |
| **Cold site, −40 °C** | Cell power **rises** to 75 nW/cm²; the thin-film battery is out of its rating | Diamond's voltage rises in the cold. Storage, not the cell, sets the low-temperature limit |
| **Hot site, +85 °C** | Cell power falls to 55 nW/cm² (membrane) or 49 nW/cm² (p-n) | Higher dark current lowers voltage |
| **Radio burst** | Needs a ≈2.3 mF low-leakage capacitor | 28 mA for 41 ms is about 90× the thin-film battery's 300 µA pulse limit |

## What this means in real life

1. **The cell is a trickle charger, not a power supply.** It suits loads that sleep almost all the time: clocks, memory retention, tamper and event loggers, and sensors that report a few times a day.
2. **The power electronics matter as much as the diamond.** Common harvester chips burn 20–30× the cell's output in quiescent current alone. A working product needs either direct drive, like the clock, or a power path with quiescent current in the tens of nanoamps. That last figure is a design target, not a datasheet value.
3. **Storage is the second bottleneck.** The buffer must hold millijoules for radio bursts while leaking far less than about 20 nA per cm² of cell.
4. **Decay is predictable.** Ni-63 loses about 0.7% of its output per year, so a 50-year design oversizes the cell by ≈1.4×.
5. **Temperature favours the cell.** Diamond keeps working across the parts' full −40 to +85 °C range; batteries and capacitors are what limit extreme sites.

## Assumptions (all exposed as sliders in the app)

- **Boost-converter efficiency of 60% at nanowatt input.** No datasheet in this repo covers efficiency this far below the rated range.
- **20 nA quiescent for the power-gated path.** A target, not a measured part.
- **1 mJ per message** for waking the microcontroller and reading a sensor.
- **The clock's 45 nA is taken at the cell's voltage.** The datasheet figure is at 3 V; the current is usually lower at lower voltage, which makes this conservative.

## What would confirm it in a real test

Build the 10 cm² clock-plus-LoRa node on the probe station, with the source assayed and the cell's I-V measured first. Then log messages per day and storage voltage for a month. The model predicts ≈3.7 messages a day at 25 °C. A large shortfall would most likely come from converter efficiency or storage leakage, the two inputs not covered by datasheets.
