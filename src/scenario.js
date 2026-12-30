// Real-world application scenarios: can a diamond betavoltaic cell run real low-power parts?
// Part figures come from manufacturer datasheets (URLs below). Anything not from a datasheet is marked
// as an assumption and exposed as an input. Works in Node (require) and the browser (globalThis.SCN).
(function (root) {
  const YR = 3.15576e7;
  const PARTS = {
    rtc: { name: 'Micro Crystal RV-3028-C7 real-time clock', I: 45e-9, Vref: 3.0, Vmin: 1.1, Vmax: 5.5, Tmin: -40, Tmax: 85,
      src: 'https://www.microcrystal.com/en/products/real-time-clock-rtc-modules/rv-3028-c7/' },
    radio: { name: 'Semtech SX1276 LoRa transceiver', Isleep: 0.2e-6, Itx: 28e-3, V: 3.0, Vmin: 1.8, Tmin: -40, Tmax: 85, dBm: 13, // LoRa transmit, 28 mA at +13 dBm on the RFO pin (datasheet Rev. 7, IDDT_L)
      src: 'https://www.semtech.com/products/wireless-rf/lora-transceivers/SX1276' },
    pmic: { name: 'TI BQ25570 harvester power manager', Iq: 488e-9, Vcold: 0.6, Pcold: 15e-6, Vstor: 3.0, // cold start: VIN(CS) 0.6 V and PIN(CS) 15 µW typical (SLUSBH2G)
      src: 'https://www.ti.com/product/BQ25570' },
    store: { name: 'Cymbet EnerChip CBC050 thin-film battery (discontinued)', uAh: 50, V: 3.8, selfPerYr: 0.04, Ipulse: 300e-6, Tmin: -20, Tmax: 70,
      src: 'https://docs.rs-online.com/b286/0900766b810d31ce.pdf' },
  };
  // LoRa time on air (Semtech AN1200.13 formula), seconds
  function loraAirtime(sf, bwHz, payload, cr, preamble, crc, header) {
    cr = cr || 1; preamble = preamble == null ? 8 : preamble; crc = crc == null ? true : crc; header = header == null ? true : header;
    const Ts = Math.pow(2, sf) / bwHz, de = Ts > 0.016 ? 1 : 0, ih = header ? 0 : 1;
    const nPay = 8 + Math.max(Math.ceil((8 * payload - 4 * sf + 28 + 16 * (crc ? 1 : 0) - 20 * ih) / (4 * (sf - 2 * de))) * (cr + 4), 0);
    return (preamble + 4.25) * Ts + nPay * Ts;
  }
  // cell: { P: max power per cm² of source (W), Vm: maximum-power voltage (V), Im: current per cm² at Vm (A) }
  // opts: { area (cm² of source), years, half (isotope half-life, years), T (°C), sf, payload, overhead_mJ (assumption),
  //         boostEff (assumption), gatedQ (A, assumed quiescent of a power-gated nanopower path) }
  function evaluate(cell, o) {
    const decay = Math.pow(2, -(o.years || 0) / o.half), Pcell = cell.P * o.area * decay, Icell = cell.Im * o.area * decay;
    const out = { Pcell, decay, notes: [] };
    const tempOK = (p) => o.T >= p.Tmin && o.T <= p.Tmax;
    // A) Clock powered directly by the cell (no power manager)
    const rtc = PARTS.rtc, rtcOK = cell.Vm >= rtc.Vmin && cell.Vm <= rtc.Vmax;
    out.clock = { ok: rtcOK && Icell >= rtc.I && tempOK(rtc), margin: Icell / rtc.I, areaNeeded: rtc.I / (cell.Im * decay), voltOK: rtcOK, tempOK: tempOK(rtc) };
    // B) Off-the-shelf harvester chip + radio kept in sleep
    const pm = PARTS.pmic, rad = PARTS.radio;
    const loadB = pm.Iq * pm.Vstor + rad.Isleep * rad.V + rtc.I * rtc.Vref;
    out.standard = { load: loadB, ok: Pcell * (o.boostEff || 0.6) > loadB, areaNeeded: loadB / ((o.boostEff || 0.6) * cell.P * decay), coldVoltOK: cell.Vm >= pm.Vcold };
    // During cold start the chip clamps its input to Vcold, so the cell must supply Pcold / Vcold of current (25 µA)
    const Icold = pm.Pcold / pm.Vcold; out.standard.coldAreaNeeded = Icold / (cell.Im * decay); out.standard.coldStartOK = out.standard.coldVoltOK && Icell >= Icold;
    // C) Power-gated radio + nanopower path; radio fully off between messages
    const air = loraAirtime(o.sf || 7, 125e3, o.payload || 12), Emsg = rad.Itx * rad.V * air + (o.overhead_mJ == null ? 1 : o.overhead_mJ) * 1e-3;
    const st = PARTS.store, leak = st.uAh * 1e-6 * 3600 * st.V * st.selfPerYr / YR; // W, average self-discharge
    const standby = rtc.I * rtc.Vref + (o.gatedQ == null ? 20e-9 : o.gatedQ) * 3.0 + leak;
    const avail = Pcell * (o.boostEff || 0.6) - standby;
    const capF = rad.Itx * air / 0.5; // capacitor to carry the TX burst with a 0.5 V droop
    out.gated = { air, Emsg, standby, avail, interval: avail > 0 ? Emsg / avail : Infinity, perDay: avail > 0 ? 86400 * avail / Emsg : 0, capF,
      pulseOK: rad.Itx <= st.Ipulse, storeTempOK: tempOK(st), leak };
    return out;
  }
  root.SCN = { PARTS, loraAirtime, evaluate };
  if (typeof module !== 'undefined') module.exports = root.SCN;
})(typeof window !== 'undefined' ? window : globalThis);
