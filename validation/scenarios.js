// Real-world scenarios: runs the validated cell models through datasheet loads (src/scenario.js).
const path = require('path');
for (const f of ['transport', 'device', 'sim', 'scenario']) require(path.join(__dirname, '..', 'src', f + '.js'));
const { ETR, DEV, SIM, SCN } = globalThis;
const PIM6 = { type: 'schottky', t2: 6, N2: 1e11, mue: 2000, muh: 1800, tau2: 30, tauQN: 30, Sb: 1e7, Sf: 1e4, Rsh: 1e15, phiB: 2.352, nTE: 1.1 };
const NIMS = { type: 'pn', dt: 'n', t0: 0.05, t2: 2.4, N2: 1e16, comp2: 0.13, comp3: 0, t3: 2.1, N3: 3e19, mue: 2000, muh: 1800, tau2: 1, tau3: 0.3, tauQN: 17.8, Sf: 1e4, Sb: 1e7, Rsh: 1e15, J0x: 9.226e-18, nx: 5, squares: 0.5, area: 4.5e-4 };
const designs = { 'PIM 6 µm': [PIM6, [{ mat: 'platinum', t_um: 0.01 }]], 'NIMS p-n': [NIMS, [{ mat: 'titanium', t_um: 0.01 }, { mat: 'molybdenum', t_um: 0.01 }, { mat: 'gold', t_um: 0.012 }]] };
const out = {};
for (const [name, [s, metal]] of Object.entries(designs)) {
  const cfg = SIM.isoCfg({ iso: 'ni63', ts: 2, dev: s, metal, backing: 0, sandwich: true }), A = new SIM.Accum(cfg); A.step(20000);
  const g = A.gen(cfg.dev, SIM.activity('ni63', 2, 0.2), cfg.mirror);
  out[name] = {};
  for (const Tc of [-40, 25, 85]) {
    const r = DEV.iv(DEV.setup(Object.assign({}, s, { T: Tc + 273.15 })), g);
    out[name][Tc] = { P: r.Pm * 2, Vm: r.Vm, Im: r.Jm * 2 };
  }
}
for (const [name, byT] of Object.entries(out)) {
  console.log(`\n== ${name} (Ni-63, 2 µm, 20% enriched, two cells) ==`);
  for (const Tc of [-40, 25, 85]) { const c = byT[Tc]; console.log(`  ${Tc} °C: ${(c.P * 1e9).toFixed(1)} nW/cm², Vm ${c.Vm.toFixed(2)} V, Im ${(c.Im * 1e9).toFixed(1)} nA/cm²`); }
  const c = byT[25];
  for (const yrs of [0, 25, 50]) {
    const e = SCN.evaluate(c, { area: 1, years: yrs, half: 100.1, T: 25, sf: 7, payload: 12 });
    console.log(`  year ${yrs}: clock needs ${e.clock.areaNeeded.toFixed(2)} cm² (volt ok ${e.clock.voltOK}); standard harvester chip needs ${e.standard.areaNeeded.toFixed(1)} cm²`);
  }
  for (const area of [1, 5, 10, 25]) {
    const e = SCN.evaluate(c, { area, years: 0, half: 100.1, T: 25, sf: 7, payload: 12 });
    console.log(`  ${area} cm²: gated LoRa node → ${e.gated.perDay.toFixed(2)} messages/day (one every ${e.gated.interval === Infinity ? '∞' : (e.gated.interval / 3600).toFixed(1) + ' h'}), standby ${(e.gated.standby * 1e9).toFixed(0)} nW`);
  }
}
const e = SCN.evaluate(out['PIM 6 µm'][25], { area: 10, years: 0, half: 100.1, T: 25, sf: 7, payload: 12 });
console.log(`\nLoRa SF7 12-byte airtime ${(e.gated.air * 1e3).toFixed(1)} ms; radio energy+overhead ${(e.gated.Emsg * 1e3).toFixed(2)} mJ; burst capacitor ${(e.gated.capF * 1e3).toFixed(2)} mF; thin-film battery pulse limit OK: ${e.gated.pulseOK}; storage self-discharge ${(e.gated.leak * 1e9).toFixed(2)} nW`);
const sf12 = SCN.loraAirtime(12, 125e3, 12); console.log(`SF12 airtime ${(sf12 * 1e3).toFixed(0)} ms`);

// Sensitivity (added after review 2): the message rate is a range, not a point.
const cell = out['PIM 6 µm'][25];
const base = { area: 10, years: 0, half: 100.1, T: 25, sf: 7, payload: 12 };
const st = SCN.evaluate(cell, base).standard;
console.log(`\nBQ25570 alone (488 nA at its 2.1 V test condition): output of ${st.pmicOnlyArea.toFixed(0)} cm² of cell; cold start (15 µW): ${st.coldStartArea.toFixed(0)} cm²; with radio sleep, clock and 60% conversion: ${st.areaNeeded.toFixed(0)} cm²`);
console.log('Messages/day for a 10 cm² gated node (each row changes one input from the baseline):');
for (const [label, o] of [['baseline (20 nA path, 10 nA capacitor leak, 60% conversion, 12-byte raw packet)', {}],
  ['capacitor leakage 1 nA', { capLeak: 1e-9 }], ['capacitor leakage 100 nA', { capLeak: 100e-9 }],
  ['gated path 47 nA (TPL5111 timer + TPS22860 switch)', { gatedQ: 47e-9 }], ['conversion 30%', { boostEff: 0.3 }],
  ['LoRaWAN framing (25-byte PHY payload)', { payload: 25 }], ['SF12 (long range)', { sf: 12 }]]) {
  const g = SCN.evaluate(cell, Object.assign({}, base, o)).gated; console.log(`  ${label}: ${g.perDay.toFixed(2)}`);
}
let lo = 1, hi = 50; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (SCN.evaluate(cell, Object.assign({}, base, { area: m })).gated.perDay > 0) hi = m; else lo = m; }
console.log(`Break-even area (any messages at all, baseline inputs): ${hi.toFixed(1)} cm²`);
