// Design study for docs/paper/paper.md (v0.2, revised after two adversarial reviews).
// Usage: node validation/design_study.js [N=15000] [seeds=4] [out=validation/design_study_results.json]
// Changes vs v0.1: periodic-stack boundary conditions, seed-to-seed error bars, realistic enrichment,
// out-of-sample stack check (Bormashov 2018), lifetime / dark-current sensitivity, honest C-14 comparison.
const path = require('path');
for (const f of ['transport', 'device', 'sim']) require(path.join(__dirname, '..', 'src', f + '.js'));
const { ETR, DEV, SIM } = globalThis; const q = 1.602176634e-19;
const N = +(process.argv[2] || 15000), SEEDS = +(process.argv[3] || 4);
const OUT = process.argv[4] || path.join(__dirname, 'design_study_results.json');
const PIM = (t2, tau = 30, Rsh = 1e15) => ({ type: 'schottky', t2, N2: 1e11, mue: 2000, muh: 1800, tau2: tau, tauQN: 30, Sb: 1e7, Sf: 1e4, Rsh, phiB: 2.352, nTE: 1.1 });
const PT = [{ mat: 'platinum', t_um: 0.01 }];
const sp = ETR.ni63Spectrum().sample;
const stat = a => { const m = a.reduce((s, x) => s + x, 0) / a.length; const sd = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); return { m, sd }; };
const pct = (x, d = 1) => (x * 100).toFixed(d);
const out = { version: '0.2', N, seeds: SEEDS };

// Isolated sandwich (Pt|diamond on both faces of the source). Returns device conversion per deposited energy.
function sandwich(ts, t2, tau = 30, enrich = 1, Rsh = 1e15) {
  const dev = PIM(t2, tau, Rsh), cfg = SIM.isoCfg({ iso: 'ni63', ts, dev, metal: PT, backing: 0, sandwich: true }), A = new SIM.Accum(cfg); A.step(N);
  const act = SIM.activity('ni63', ts, enrich), g = A.gen(cfg.dev, act, cfg.mirror), r = DEV.iv(DEV.setup(dev), g);
  const Pdec = act * SIM.ISO.ni63.mean * 1e3 * q, fdia = cfg.dev.reduce((s, i) => s + A.layers[i].e, 0) / A.Einit, P = r.Pm * 2;
  return { act, Pdec, fdia, cce: r.cceOp, Voc: r.Voc, FF: r.FF, P, eta: P / Pdec, convDep: P / (Pdec * fdia) };
}
// Periodic stack: K repeated units (diamond|Pt|Ni|Pt|diamond), source in the middle unit; all diamond deposition counted.
// By superposition this equals the deposition per unit of an infinite stack (K large enough that the ends escape nothing).
function periodicF(ts, t2, seed, K = 9) {
  const unit = [{ mat: 'diamond', t_um: t2 }, { mat: 'platinum', t_um: 0.01 }, { mat: 'ni63', t_um: ts }, { mat: 'platinum', t_um: 0.01 }, { mat: 'diamond', t_um: t2 }];
  let L = []; for (let k = 0; k < K; k++) L = L.concat(unit);
  const r = ETR.run({ layers: L, source: { layer: ((K - 1) / 2) * 5 + 2 }, N, seed, spectrum: sp, nbins: 4 });
  let e = 0; r.perLayer.forEach(p => { if (p.mat === 'diamond') e += p.edep_keV_total; });
  return e / r.Einit_keV_total;
}
const periodic = (ts, t2) => stat(Array.from({ length: SEEDS }, (_, s) => periodicF(ts, t2, 101 + 17 * s)));

console.log(`N = ${N} electrons per run, ${SEEDS} seeds for periodic-stack points (mean ± 1σ)\n`);
console.log('A. Ni-63 (100% enriched) between two 6 µm PIM membranes: efficiency vs source thickness (isolated cell)');
console.log('ts µm | mCi/cm² | f_diamond | CCE | Voc·FF/ε | η_total | µW/cm² | µW per Ci');
out.A = [];
for (const ts of [0.05, 0.1, 0.2, 0.5, 1, 1.5, 2, 3, 4]) {
  const r = sandwich(ts, 6); out.A.push({ ts, ...r });
  console.log([ts, (r.act / 3.7e7).toFixed(1), pct(r.fdia) + '%', pct(r.cce) + '%', pct(r.Voc * r.FF / 13) + '%', pct(r.eta, 2) + '%', (r.P * 1e6).toFixed(3), (r.P / (r.act / 3.7e10) * 1e6).toFixed(1)].join(' | '));
}

console.log('\nB. Periodic stack power density, µW/cm³ (f from periodic transport × device conversion of the isolated cell)');
out.B = [];
const conv6 = sandwich(1.5, 6).convDep;
for (const t2 of [1, 2, 6, 15]) {
  const conv = t2 === 6 ? conv6 : sandwich(1.5, t2).convDep; let line = `t2 ${String(t2).padStart(2)} µm:`;
  for (const ts of [0.25, 0.5, 1, 1.5, 2, 3]) {
    const f = periodic(ts, t2), act = SIM.activity('ni63', ts, 1), Pdec = act * SIM.ISO.ni63.mean * 1e3 * q, pitch = (ts + 2 * (t2 + 0.01)) * 1e-4;
    const d = Pdec * f.m * conv / pitch * 1e6, dsd = Pdec * f.sd * conv / pitch * 1e6; out.B.push({ t2, ts, f: f.m, f_sd: f.sd, conv, uW_cm3_100: d, sd: dsd });
    line += ` ts ${ts}: ${d.toFixed(0)}±${dsd.toFixed(0)} (f ${pct(f.m, 0)}%) |`;
  }
  console.log(line);
}
const best6 = Math.max(...out.B.filter(r => r.t2 === 6).map(r => r.uW_cm3_100));
console.log(`Enrichment scaling (6 µm converters, best point ${best6.toFixed(0)} µW/cm³ at 100%): 20% → ${(best6 * 0.2).toFixed(0)}, 80% → ${(best6 * 0.8).toFixed(0)} µW/cm³`);

console.log('\nC. Out-of-sample stack check: Bormashov et al. 2018 (2 µm foils, 24% Ni-63, 15 µm converters; measured ≈10 µW/cm³ packaged)');
{ const f = periodic(2, 15), act = SIM.activity('ni63', 2, 0.24), Pdec = act * SIM.ISO.ni63.mean * 1e3 * q, pitch = (2 + 30.02) * 1e-4;
  const model = sandwich(2, 15, 30, 0.24); const Pm = Pdec * f.m * model.convDep, Pmeas = Pdec * f.m * 0.95 * 0.06;
  out.C = { f: f.m, f_sd: f.sd, model_uW_cm3: Pm / pitch * 1e6, measConv_uW_cm3: Pmeas / pitch * 1e6, modelVoc: model.Voc };
  console.log(`f (periodic) ${pct(f.m)} ± ${pct(f.sd)}%; full model (Voc ${model.Voc.toFixed(2)} V) → ${(Pm / pitch * 1e6).toFixed(1)} µW/cm³ active stack; with their measured ≈6% conversion and CCE 0.95 → ${(Pmeas / pitch * 1e6).toFixed(1)} µW/cm³`); }

console.log('\nD. Sensitivity of "collection is not the bottleneck": 6 µm PIM, 2 µm 20% Ni-63 sandwich, CCE and η vs carrier lifetime');
out.D = [];
for (const tau of [1, 3, 10, 30]) { const r = sandwich(2, 6, tau, 0.2); out.D.push({ tau, cce: r.cce, eta: r.eta, nW: r.P * 1e9 }); console.log(`τ ${tau} ns: CCE ${pct(r.cce)}%, η ${pct(r.eta, 2)}%, ${(r.P * 1e9).toFixed(1)} nW/cm²`); }

console.log('Shunt leakage (τ 30 ns): ' + [1e15, 1e10, 1e9, 1e8].map(R => { const r = sandwich(2, 6, 30, 0.2, R); (out.D2 = out.D2 || []).push({ Rsh: R, Voc: r.Voc, FF: r.FF, eta: r.eta }); return `R_sh ${R.toExponential(0)} Ω·cm²: Voc ${r.Voc.toFixed(2)} V, FF ${r.FF.toFixed(2)}, η ${pct(r.eta, 2)}%`; }).join('; '));

console.log('\nE. Carbon-14: encapsulated source vs in-lattice converter (fresh crystal; compare at similar total diamond thickness)');
out.E = [];
for (const [ts, e] of [[1, 1], [3, 1], [3, 0.1]]) {
  const dev = PIM(30), cfg = SIM.isoCfg({ iso: 'c14', ts, dev, metal: PT, backing: 0, sandwich: true }), A = new SIM.Accum(cfg); A.step(N);
  const act = SIM.activity('c14', ts, e), g = A.gen(cfg.dev, act, cfg.mirror), r = DEV.iv(DEV.setup(dev), g), Pdec = act * 49.5e3 * q;
  const row = { kind: 'encapsulated', ts, total_um: ts + 60, enrich: e, f: cfg.dev.reduce((s, i) => s + A.layers[i].e, 0) / A.Einit, cce: r.cceOp, eta: r.Pm * 2 / Pdec, nW: r.Pm * 2e9 }; out.E.push(row);
  console.log(`encapsulated ${ts} µm C-14 (${e * 100}%) between 30 µm converters (61–63 µm total): f ${pct(row.f)}%, CCE ${pct(row.cce)}%, η ${pct(row.eta, 2)}%, ${row.nW.toFixed(1)} nW/cm²`);
}
for (const [t, e] of [[20, 0.1], [40, 0.1], [60, 0.1]]) {
  const dev = PIM(t), L = [{ mat: 'platinum', t_um: 0.01 }, { mat: 'c14', t_um: t }];
  const cfg = { iso: 'c14', run: { layers: L, source: { layer: 1, uniform: true }, nbins: 160 }, dev: [1], mirror: [false], faces: 1, src: 1 }, A = new SIM.Accum(cfg); A.step(N);
  const act = SIM.activity('c14', t, e), g = A.gen([1], act), r = DEV.iv(DEV.setup(dev), g), Pdec = act * 49.5e3 * q;
  const row = { kind: 'in-lattice', t, enrich: e, f: A.layers[1].e / A.Einit, cce: r.cceOp, eta: r.Pm / Pdec, nW: r.Pm * 1e9 }; out.E.push(row);
  console.log(`in-lattice ${t} µm (${e * 100}%), fresh: f ${pct(row.f)}%, CCE ${pct(row.cce)}%, η ${pct(row.eta, 2)}%, ${row.nW.toFixed(1)} nW/cm²`);
}

console.log('\nF. Transmutation in in-lattice C-14 diamond: C-14 → N-14');
const nC = 1.763e23, lam = Math.LN2 / 5700, ppb = nC * 1e-9; out.F = [];
for (const e of [4e-7, 0.001, 0.01, 0.1]) {
  const rate = lam * e * nC, t5 = 5 * ppb / rate, t1 = 1000 * ppb / rate; out.F.push({ enrich: e, ppb_per_yr: rate / ppb, years_to_5ppb: t5, years_to_1ppm: t1 });
  console.log(`x(C-14) ${e < 1e-4 ? (e * 1e6).toFixed(1) + ' ppm (reactor graphite)' : e * 100 + '%'}: +${(rate / ppb).toPrecision(3)} ppb N/yr → 5 ppb after ${t5 * 365 < 2 ? (t5 * 8766).toFixed(0) + ' h' : t5 < 2 ? (t5 * 365).toFixed(0) + ' d' : t5.toFixed(0) + ' yr'}, 1 ppm after ${t1 < 2 ? (t1 * 365).toFixed(0) + ' d' : t1.toFixed(0) + ' yr'}`);
}
const E = 0.15648, mc2 = 0.511, Mc2 = 14.003242 * 931.494; out.recoil_eV = (E * E + 2 * E * mc2) / (2 * Mc2) * 1e6;
console.log(`max recoil ${out.recoil_eV.toFixed(1)} eV (< ≈30–45 eV displacement threshold): the N-14 stays on the lattice site`);
require('fs').writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('\nwrote ' + path.relative(process.cwd(), OUT));
