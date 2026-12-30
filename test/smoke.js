// Physics smoke tests: fast checks that the engines still obey conservation laws and
// reproduce the headline validation numbers. Run with `npm test` (Node 18+, no dependencies).
'use strict';
const path = require('path');
require(path.join(__dirname, '..', 'src', 'transport.js'));
require(path.join(__dirname, '..', 'src', 'device.js'));
require(path.join(__dirname, '..', 'src', 'sim.js'));
const { ETR, DEV, SIM } = globalThis;
const q = 1.602176634e-19;
let fails = 0, passes = 0;
function check(name, ok, detail) {
  if (ok) { passes++; console.log(`  ok   ${name}  ${detail || ''}`); }
  else { fails++; console.log(`  FAIL ${name}  ${detail || ''}`); }
}
const within = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
const t0 = Date.now();

console.log('Transport');
{
  const cfg = SIM.isoCfg({ iso: 'ni63', ts: 2, dev: { type: 'schottky', t2: 6 }, metal: [{ mat: 'platinum', t_um: 0.01 }], backing: 0, sandwich: true });
  const r = ETR.run(Object.assign({}, cfg.run, { N: 2000, seed: 3, spectrum: ETR.ni63Spectrum().sample }));
  const dep = r.perLayer.reduce((s, L) => s + L.edep_keV_total, 0), tot = dep + r.escapedTop_keV + r.escapedBottom_keV;
  check('energy conserved (Ni-63 sandwich)', Math.abs(tot / r.Einit_keV_total - 1) < 1e-9, `rel err ${(tot / r.Einit_keV_total - 1).toExponential(1)}`);
  const etaC = ETR.run({ layers: [{ mat: 'diamond', t_um: 40 }], beam: { E_keV: 20, normal: true }, N: 6000, seed: 5 }).backscatterCoeff;
  check('carbon backscatter 20 keV (Joy 5.7%, Neubert 6.4%)', within(etaC, 0.045, 0.07), (etaC * 100).toFixed(1) + '%');
  const etaNi = ETR.run({ layers: [{ mat: 'nickel', t_um: 20 }], beam: { E_keV: 20, normal: true }, N: 4000, seed: 5 }).backscatterCoeff;
  check('nickel backscatter 20 keV (Joy 30%)', within(etaNi, 0.26, 0.34), (etaNi * 100).toFixed(1) + '%');
  const R = ETR.csdaRange('diamond', 20);
  check('CSDA range diamond 20 keV (ESTAR 2.75 µm)', Math.abs(R / 2.75 - 1) < 0.02, R.toFixed(3) + ' µm');
  const mean = ETR.ni63Spectrum().mean_keV;
  check('Ni-63 mean beta energy (17.43 keV)', Math.abs(mean / 17.43 - 1) < 0.01, mean.toFixed(2) + ' keV');
}

console.log('Device');
const NIMS = { type: 'pn', dt: 'n', t0: 0.05, t2: 2.4, N2: 1e16, comp2: 0.13, comp3: 0, t3: 2.1, N3: 3e19, mue: 2000, muh: 1800, tau2: 1, tau3: 0.3, tauQN: 17.8, Sf: 1e4, Sb: 1e7, Rsh: 1e15, J0x: 9.226e-18, nx: 5, squares: 0.5, area: 4.5e-4 };
const NIMS_METAL = [{ mat: 'titanium', t_um: 0.01 }, { mat: 'molybdenum', t_um: 0.01 }, { mat: 'gold', t_um: 0.012 }];
const PIM6 = { type: 'schottky', t2: 6, N2: 1e11, mue: 2000, muh: 1800, tau2: 30, tauQN: 30, Sb: 1e7, Sf: 1e4, Rsh: 1e15, phiB: 2.352, nTE: 1.1 };
{
  const o = DEV.setup(NIMS);
  check('NIMS built-in voltage below band gap', o.Vbi > 4 && o.Vbi < 5.47, o.Vbi.toFixed(2) + ' V');
  const c = SIM.beamCfg(15, NIMS, NIMS_METAL, 20), A = new SIM.Accum(c); A.step(5000);
  const g = A.gen([c.dev], 1e-9 / q / NIMS.area), r = DEV.iv(o, g);
  check('NIMS Voc at 15 keV, 1 nA (Shimaoka 4.26 V)', Math.abs(r.Voc - 4.26) < 0.12, r.Voc.toFixed(2) + ' V');
  check('NIMS fill factor at 15 keV (Shimaoka 0.848)', Math.abs(r.FF - 0.848) < 0.04, r.FF.toFixed(3));
  const Th = SIM.halfPowerT(NIMS, g);
  check('NIMS power halves near 145 K (known miss: measured below 100 K)', within(Th, 135, 155), Th.toFixed(0) + ' K');
  check('Voc never exceeds built-in voltage', r.Voc <= o.Vbi + 1e-9, `${r.Voc.toFixed(2)} ≤ ${o.Vbi.toFixed(2)} V`);
}
{
  const C = Object.assign({}, PIM6, { t2: 15 }), c = SIM.beamCfg(20, C, [{ mat: 'platinum', t_um: 0.01 }], 5), A = new SIM.Accum(c); A.step(6000);
  const g = A.gen([c.dev], 5.19e-9 / q / 0.01), r = DEV.iv(DEV.setup(C), g);
  check('CEA PIM short-circuit current (Delfaure 7.12 µA)', Math.abs(r.Isc * 0.01 / 7.12e-6 - 1) < 0.1, (r.Isc * 0.01 * 1e6).toFixed(2) + ' µA');
}
{
  const cfg = SIM.isoCfg({ iso: 'ni63', ts: 2, dev: PIM6, metal: [{ mat: 'platinum', t_um: 0.01 }], backing: 0, sandwich: true }), A = new SIM.Accum(cfg); A.step(8000);
  const act = SIM.activity('ni63', 2, 0.2), g = A.gen(cfg.dev, act, cfg.mirror), r = DEV.iv(DEV.setup(PIM6), g);
  const eta = r.Pm * 2 / (act * SIM.ISO.ni63.mean * 1e3 * q);
  check('PIM 6 µm collects ≥97% at maximum power', r.cceOp >= 0.97, (r.cceOp * 100).toFixed(1) + '%');
  check('PIM 6 µm total efficiency 2–4%', within(eta, 0.02, 0.04), (eta * 100).toFixed(2) + '%');
  check('power below decay-power bound', r.Pm * 2 < act * SIM.ISO.ni63.mean * 1e3 * q, (r.Pm * 2e9).toFixed(1) + ' nW/cm²');
  const eff = ts => { const c2 = SIM.isoCfg({ iso: 'ni63', ts, dev: PIM6, metal: [{ mat: 'platinum', t_um: 0.01 }], backing: 0, sandwich: true }), A2 = new SIM.Accum(c2); A2.step(4000); const a2 = SIM.activity('ni63', ts, 0.2), r2 = DEV.iv(DEV.setup(PIM6), A2.gen(c2.dev, a2, c2.mirror)); return [r2.Pm * 2 / (a2 * SIM.ISO.ni63.mean * 1e3 * q), r2.Pm * 2e9]; };
  const [eT, pT] = eff(0.2);
  check('0.2 µm source: more efficient than 2 µm, less power', eT > 2 * eta && pT < r.Pm * 2e9 / 2, `${(eT * 100).toFixed(1)}% but ${pT.toFixed(0)} nW/cm²`);
  let bad = 0;
  for (const T of [100, 300, 420]) for (const t2 of [2, 6, 20]) for (const N2 of [1e11, 1e15, 1e17]) {
    const x = DEV.iv(DEV.setup(Object.assign({}, PIM6, { T, t2, N2 })), g, { n: 60 });
    if (![x.Isc, x.Voc, x.FF, x.Pm, x.cce].every(Number.isFinite)) bad++;
  }
  check('no NaN/Infinity across a 27-point parameter grid', bad === 0, `${bad} bad`);
}

console.log('Field scenarios');
{
  require(path.join(__dirname, '..', 'src', 'scenario.js'));
  const { SCN } = globalThis;
  const a7 = SCN.loraAirtime(7, 125e3, 12), a12 = SCN.loraAirtime(12, 125e3, 12);
  check('LoRa airtime grows ~2^5 from SF7 to SF12', a12 / a7 > 20 && a12 / a7 < 35, `${(a7 * 1e3).toFixed(1)} → ${(a12 * 1e3).toFixed(0)} ms`);
  const cell = { P: 64.7e-9, Vm: 1.52, Im: 42.5e-9 };
  const e = SCN.evaluate(cell, { area: 10, years: 0, half: 100.1, T: 25, sf: 7, payload: 12 });
  check('1 cm² cannot run a BQ25570 (488 nA quiescent)', e.standard.areaNeeded > 20, e.standard.areaNeeded.toFixed(0) + ' cm² needed');
  check('BQ25570 cold start needs hundreds of cm² (15 µW at 0.6 V)', !e.standard.coldStartOK && within(e.standard.coldAreaNeeded, 400, 800), e.standard.coldAreaNeeded.toFixed(0) + ' cm²');
  check('clock runs directly from ~1 cm²', e.clock.areaNeeded > 0.5 && e.clock.areaNeeded < 2, e.clock.areaNeeded.toFixed(2) + ' cm²');
  check('10 cm² power-gated node sends a few messages a day', e.gated.perDay > 1 && e.gated.perDay < 10, e.gated.perDay.toFixed(1) + '/day');
}

console.log('Page');
{
  const fs = require('fs'), rd = f => fs.readFileSync(path.join(__dirname, '..', 'web', f), 'utf8');
  const html = rd('index.html'), app = rd('app.js'), ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i), used = [...new Set([...app.matchAll(/\$\('([\w-]+)'\)/g)].map(m => m[1]))], missing = used.filter(x => !ids.includes(x));
  check('every element id is unique', dup.length === 0, dup.join(', ') || `${ids.length} ids`);
  check('every id the app looks up exists in the page', missing.length === 0, missing.join(', ') || `${used.length} lookups`);
}

console.log(`\n${passes} passed, ${fails} failed in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(fails ? 1 : 0);
