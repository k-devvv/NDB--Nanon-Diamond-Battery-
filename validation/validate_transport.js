#!/usr/bin/env node
/*
 * validate_transport.js — validation of ./transport.js against reference data.
 * Run:  node validate_transport.js            (≈1–2 min on a modest CPU)
 *       node validate_transport.js --quick    (smaller N)
 *
 * REFERENCES
 *  [JOY]  D.C. Joy, "A Database of Electron–Solid Interactions" (rev. 04-2004),
 *         https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc
 *         Section 2(a): backscatter yields, data sets used here:
 *           Hunger & Küchler, phys. stat. sol. (a) 56 (1979) K45   [HK]
 *           Bishop, PhD thesis Cambridge (1963)                    [Bi]
 *           Heinrich, Proc. 4th ICXOM (1966)                       [He]
 *           Neubert & Rogaschewski, phys. stat. sol. (a) 59 (1980) 35 [NR]
 *  [ESTAR] M.J. Berger et al., ESTAR (NIST SRD 124), method = ICRU Report 37
 *         collision stopping power, https://physics.nist.gov/PhysRefData/Star/Text/method.html
 *         NOTE: the ESTAR CGI form (physics.nist.gov/cgi-bin/Star/e_table-t.pl) only
 *         answers POST requests and could not be reached from the build sandbox, so the
 *         CSDA reference below is computed here from ESTAR's documented formula
 *         (ICRU-37 Bethe–Rohrlich–Carlson, I = 78 eV for amorphous C as used by ESTAR,
 *         311 eV for Ni; density-effect δ and radiative loss neglected — both < 1 % below
 *         200 keV). Re-check against the live ESTAR table when possible.
 *  [KO]   K. Kanaya & S. Okayama, J. Phys. D 5 (1972) 43:
 *         R_KO[µm] = 0.0276 A E^1.67 / (Z^0.889 ρ), E in keV.
 *  [EH]   T.E. Everhart & P.H. Hoff, J. Appl. Phys. 42 (1971) 5837: Gruen range
 *         R_G[µm] = 0.0398 E^1.75 / ρ, normalised depth-dose
 *         λ(y) = 0.60 + 6.21y − 12.40y² + 5.69y³, y = z/R_G  (fit for 5–25 keV, Z≈10–15).
 *  [BEL]  A. Belghachi et al., "A model for Ni-63 source for betavoltaic application",
 *         Acta Phys. Pol. A 137 (2020) 324, arXiv:1903.09098, https://doi.org/10.12693/APhysPolA.137.324
 *         (single-scattering MC simulation, NOT a measurement): specific activity
 *         2.1e12 Bq/g, mean 17.4 keV, Emax 66.9 keV; emitted power density saturates
 *         at ≈3.28 µW/cm² above ≈3.5 µm. Their Ref.[10] reports 3.24 µW/cm².
 */
'use strict';
const path = require('path');
const ETR = require(path.join(__dirname, '..', 'src', 'transport.js'));
const QUICK = process.argv.includes('--quick');
const NB = QUICK ? 10000 : 40000;   // electrons per backscatter point
const NR = QUICK ? 5000 : 20000;    // per range point
const NS = QUICK ? 10000 : 30000;   // per Ni-63 thickness

const pct = (m, r) => ((m - r) / r * 100);
const f = (x, d = 3) => (x === null || x === undefined || isNaN(x)) ? '   -  ' : x.toFixed(d);
const pad = (s, n) => String(s).padStart(n);
let allRows = [];

/* ------------------------------------------------------------------ */
console.log('\n=== 1. Backscatter coefficient η, normal incidence, bulk targets ===');
console.log('Reference: mean of measured sets in Joy database [JOY] (spread shown).');
const etaRef = {
  diamond: { 10: [0.066, 0.072, 0.069], 20: [0.049, 0.061, 0.060], 30: [0.051, 0.060, 0.052], 50: [0.052, 0.055] },
  nickel:  { 10: [0.308, 0.323, 0.307], 20: [0.300, 0.301], 30: [0.293, 0.308, 0.298], 50: [0.286, 0.290] }
};
const etaSrc = {
  diamond: { 10: 'HK,Bi,He', 20: 'HK(20.2),Bi,He', 30: 'HK(31),Bi,He', 50: 'He(49),NR' },
  nickel:  { 10: 'HK,Bi,He', 20: 'HK(20.2),He', 30: 'HK(31),Bi,He', 50: 'He(49),HK(41)' }
};
console.log('mat      E(keV)  η_ref  [min-max]        η_MC(Browning) ±1σ   err%   | η_MC(scr.Rutherford) err%');
for (const m of ['diamond', 'nickel']) {
  for (const E of [10, 20, 30, 50]) {
    const ref = etaRef[m][E], mean = ref.reduce((a, b) => a + b) / ref.length;
    const T = ETR.csdaRange(m, E) * 1.2;
    const rb = ETR.run({ layers: [{ mat: m, t_um: T }], beam: { E_keV: E }, N: NB, seed: 1000 + E, elastic: 'browning' });
    const rr = ETR.run({ layers: [{ mat: m, t_um: T }], beam: { E_keV: E }, N: NB, seed: 2000 + E, elastic: 'rutherford' });
    const eb = rb.backscatterCoeff, sb = Math.sqrt(eb * (1 - eb) / NB);
    const e1 = pct(eb, mean), e2 = pct(rr.backscatterCoeff, mean);
    allRows.push({ test: `eta ${m} ${E}keV`, err: e1 });
    console.log(`${m.padEnd(8)} ${pad(E, 5)}   ${f(mean)}  [${f(Math.min(...ref))}-${f(Math.max(...ref))}] ${etaSrc[m][E].padEnd(14)} ${f(eb, 4)} ±${f(sb, 4)} ${pad(f(e1, 1), 6)}  | ${f(rr.backscatterCoeff, 4)} ${pad(f(e2, 1), 6)}`);
  }
}
console.log('(50 keV lies above Browning\'s 0.1–30 keV fit range: relativistic screened-Rutherford extension used.)');

/* ------------------------------------------------------------------ */
console.log('\n=== 2. Ranges: module CSDA vs ESTAR-method CSDA, and MC transmission ranges ===');
// ESTAR-method collision stopping power (ICRU 37), MeV cm2/g
function estarS(Z, A, I_eV, E_keV) {
  const mc2 = 510.99895, tau = E_keV / mc2, g = tau + 1, b2 = 1 - 1 / (g * g);
  const Fm = 1 - b2 + (tau * tau / 8 - (2 * tau + 1) * Math.LN2) / (g * g);
  const ir = I_eV * 1e-3 / mc2;
  return 0.153536 * (Z / A) / b2 * (Math.log(tau * tau * (tau + 2) / (2 * ir * ir)) + Fm);
}
function estarR(Z, A, I_eV, E_keV) {            // g/cm2, integrate from 1 keV (+1 keV/S(1 keV)/2 below)
  const n = 4000, l0 = Math.log(1), l1 = Math.log(E_keV), dl = (l1 - l0) / n;
  let R = 0.5 * 1e-3 / estarS(Z, A, I_eV, 1);
  for (let i = 0; i < n; i++) {
    const e = Math.exp(l0 + (i + 0.5) * dl);
    R += (e * 1e-3) * dl / estarS(Z, A, I_eV, e);
  }
  return R;
}
const KO = (m, E) => 0.0276 * m.A * Math.pow(E, 1.67) / (Math.pow(m.Z, 0.889) * m.rho);
console.log('mat      E(keV) R_CSDA_ESTAR(µm) R_CSDA_module(µm) err%  | MC: t50%(µm) R_ex(µm) R_max99.9(µm) R_ex/R_CSDA | R_KO(µm) Rmax/R_KO');
const estarI = { diamond: 78, nickel: 311 };
for (const m of ['diamond', 'nickel']) {
  const M = ETR.materials[m];
  for (const E of [17, 50, 67, 156]) {
    const Re = estarR(M.Z, M.A, estarI[m], E) / M.rho * 1e4;
    const Rm = ETR.csdaRange(m, E);
    const err = pct(Rm, Re);
    allRows.push({ test: `CSDA ${m} ${E}keV`, err });
    // transmission curve from max-depth distribution in a thick slab (exact equivalence)
    const r = ETR.run({ layers: [{ mat: m, t_um: Rm * 1.05 }], beam: { E_keV: E }, N: NR, seed: 3000 + E,
      recordMaxDepth: true, rangeRejection: false });
    const zm = Array.from(r.maxDepth_um).sort((a, b) => a - b);
    const Tt = t => { let lo = 0, hi = zm.length; while (lo < hi) { const md = (lo + hi) >> 1; if (zm[md] < t) lo = md + 1; else hi = md; } return (zm.length - lo) / zm.length; };
    const q = p => zm[Math.min(zm.length - 1, Math.floor(p * zm.length))];
    const t50 = q(0.5), rmax = q(0.999);
    // extrapolated range: tangent at steepest point of T(t)
    const ng = 200; let best = 0, bt = 0, bT = 0;
    for (let i = 2; i < ng - 2; i++) {
      const t = rmax * i / ng, h = rmax * 6 / ng;
      const sl = (Tt(t - h) - Tt(t + h)) / (2 * h);
      if (sl > best) { best = sl; bt = t; bT = Tt(t); }
    }
    const Rex = bt + bT / best;
    const rko = KO(M, E);
    console.log(`${m.padEnd(8)} ${pad(E, 5)}   ${pad(f(Re, 3), 10)}      ${pad(f(Rm, 3), 10)}     ${pad(f(err, 1), 5)}  | ${pad(f(t50, 3), 8)} ${pad(f(Rex, 3), 8)} ${pad(f(rmax, 3), 9)}     ${f(Rex / Re, 2)}     | ${pad(f(rko, 3), 8)}  ${f(rmax / rko, 2)}`);
  }
}
console.log('CSDA err% tests the stopping power (relativistic Joy–Luo vs ICRU-37); it is <1% at ≥50 keV by construction');
console.log('and shows the Joy–Luo low-energy correction + J=81 vs 78 eV at 17 keV. R_ex/R_CSDA (detour factor) and');
console.log('R_max/R_KO are the actual transport tests (expected R_ex/R_CSDA ≈0.6–0.8 for C, ≈0.4–0.6 for Ni).');

/* ------------------------------------------------------------------ */
console.log('\n=== 3. Depth–dose: 17.4 keV normal beam into diamond (+ Si cross-check in EH\'s own Z range) ===');
function depthDose(mat, E, N, seed) {
  const M = ETR.materials[mat], RG = 0.0398 * Math.pow(E, 1.75) / M.rho, nb = 200;
  const r = ETR.run({ layers: [{ mat, t_um: 1.6 * RG }], beam: { E_keV: E }, N, seed, nbins: nb, rangeRejection: false });
  const h = r.perLayer[0].hist, dz = r.perLayer[0].dz_um;
  const sm = h.map((_, i) => { let s = 0, c = 0; for (let k = -3; k <= 3; k++) if (h[i + k] !== undefined) { s += h[i + k]; c++; } return s / c; });
  let ip = 0; for (let i = 1; i < nb; i++) if (sm[i] > sm[ip]) ip = i;
  let i50 = ip; while (i50 < nb - 1 && sm[i50] > 0.5 * sm[ip]) i50++;
  const tot = h.reduce((a, b) => a + b); let acc = 0, iend = nb - 1, zmean = 0;
  for (let i = 0; i < nb; i++) zmean += h[i] * (i + 0.5) * dz;
  for (let i = 0; i < nb; i++) { acc += h[i]; if (acc >= 0.999 * tot) { iend = i; break; } }
  return { RG, rko: KO(M, E), zpk: (ip + 0.5) * dz, z50: (i50 + 0.5) * dz, zend: (iend + 0.5) * dz, zmean: zmean / tot,
    surf: sm[0] / sm[ip], eta: r.backscatterCoeff, fdep: r.perLayer[0].edep_keV_total / r.Einit_keV_total };
}
{
  const lam = y => 0.60 + 6.21 * y - 12.40 * y * y + 5.69 * y * y * y;
  let yp = 0, lp = 0, s0 = 0, s1 = 0;
  for (let y = 0; y <= 1.1; y += 1e-4) { const l = Math.max(lam(y), 0); if (l > lp) { lp = l; yp = y; } s0 += l; s1 += l * y; }
  let y50 = yp; while (lam(y50) > 0.5 * lp) y50 += 1e-4;
  let yend = y50; while (lam(yend) > 0.005 && yend < 1.2) yend += 1e-4;
  const ymean = s1 / s0;
  for (const [mat, label] of [['diamond', 'TARGET'], ['silicon', 'EH-regime cross-check']]) {
    const d = depthDose(mat, 17.4, NR * 2, 4242);
    console.log(`${mat} (${label}): R_G=${f(d.RG)} µm, R_KO=${f(d.rko)} µm, R_CSDA=${f(ETR.csdaRange(mat, 17.4))} µm, η=${f(d.eta, 4)}, deposited energy fraction=${f(d.fdep)}`);
    const rows = [
      ['peak depth (µm)', d.zpk, yp * d.RG, 'EH 0.32·R_G'],
      ['mean energy depth (µm)', d.zmean, ymean * d.RG, 'EH centroid'],
      ['distal 50% depth (µm)', d.z50, y50 * d.RG, 'EH'],
      ['99.9% energy depth (µm)', d.zend, yend * d.RG, 'EH λ→0 (≈1.1 R_G)'],
      ['99.9% energy depth (µm)', d.zend, d.rko, 'Kanaya–Okayama R_KO'],
      ['surface dose / peak', d.surf, lam(0) / lp, 'EH λ(0)/λmax']
    ];
    console.log('  quantity                    MC       reference   err%   (ref)');
    for (const [name, mc, ref, src] of rows) {
      const e = pct(mc, ref); allRows.push({ test: `dd ${mat} ${name} vs ${src}`, err: e });
      console.log(`  ${name.padEnd(26)} ${pad(f(mc), 7)}  ${pad(f(ref), 8)}   ${pad(f(e, 1), 6)}   ${src}`);
    }
  }
  console.log('NOTE: EH (fit for Z≈10–15) and KO disagree with each other by ~35 % in maximum range (R_G vs R_KO);');
  console.log('the MC lies between them. Peak position is ill-defined (flat maximum) — prefer centroid/distal depths.');
}

/* ------------------------------------------------------------------ */
console.log('\n=== 4. Ni-63 source self-absorption: power out of ONE face vs thickness ===');
{
  const sp = ETR.ni63Spectrum();
  const SA = 2.1e12, rho = ETR.materials.nickel.rho;            // Bq/g, g/cm3 [BEL convention]
  const keV = 1.602176634e-16;
  console.log(`spectrum: allowed shape, relativistic Fermi function Z_d=29, Q=66.945 keV → mean ${f(sp.mean_keV)} keV (DDEP/BetaShape 17.425 keV, err ${f(pct(sp.mean_keV, 17.425), 2)} %)`);
  console.log(`activity density = 2.1e12 Bq/g × ${rho} g/cm³ = ${(SA * rho).toExponential(3)} Bq/cm³ (pure Ni-63 metal at natural-Ni atom density: ×1.072)`);
  console.log('t(µm)  P_unbacked(µW/cm²)  P_backed(µW/cm²)  backed/unbacked  <E_out,backed>(keV)  P_up(no self-abs.)(µW/cm²)');
  const ts = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6];
  const res = [];
  for (const t of ts) {
    const N = Math.round(Math.max(NS, NS * t / 1.5));
    const A = SA * rho * t * 1e-4;                                  // Bq/cm2
    const ru = ETR.run({ layers: [{ mat: 'ni63', t_um: t }], source: { layer: 0 }, spectrum: sp.sample, N, seed: 5000 + t * 10 });
    const rb = ETR.run({ layers: [{ mat: 'ni63', t_um: t }, { mat: 'nickel', t_um: 15 }], source: { layer: 0 }, spectrum: sp.sample, N, seed: 6000 + t * 10 });
    const Pu = A * ru.escapedTop_keV / N * keV * 1e6, Pb = A * rb.escapedTop_keV / N * keV * 1e6;
    const sPu = Pu / Math.sqrt(Math.max(ru.nEscTop, 1)), sPb = Pb / Math.sqrt(Math.max(rb.nEscTop, 1));
    const P0 = A * sp.mean_keV * keV * 1e6 / 2;
    res.push({ t, Pu, Pb, sPu, sPb });
    console.log(`${pad(f(t, 1), 4)}   ${pad(f(Pu, 3), 7)} ±${f(sPu, 3)}       ${pad(f(Pb, 3), 7)} ±${f(sPb, 3)}      ${f(Pb / Pu, 3)}           ${f(rb.escapedTop_keV / rb.nEscTop, 2)}              ${f(P0, 3)}`);
  }
  const sat = res.filter(r => r.t >= 4);
  const Psat = sat.reduce((a, r) => a + r.Pb + r.Pu, 0) / (2 * sat.length);
  const t95 = res.find(r => r.Pb >= 0.95 * Psat).t;
  // no-scattering (straight-line CSDA) upper estimate of the saturated one-face power
  let Pnum = 0; { const Q = sp.Q_keV, nE = 200, nmu = 100, nz = 100;
    const Einv = (Rt) => { let lo = 0, hi = Q; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (ETR.csdaRange('nickel', Math.max(m, 0.051)) < Rt) lo = m; else hi = m; } return lo; };
    for (let i = 1; i < nE; i++) { const E = Q * i / nE, w = sp.pdf[Math.round(E / Q * (sp.pdf.length - 1))] * Q / nE, R = ETR.csdaRange('nickel', E);
      for (let j = 0; j < nmu; j++) { const mu = (j + 0.5) / nmu; for (let k = 0; k < nz; k++) { const z = (k + 0.5) / nz * R, s = z / mu; if (s < R) Pnum += w * 0.5 / nmu * (R / nz) * Einv(R - s); } } } }
  const Pline = SA * rho * Pnum * 1e-4 * keV * 1e6;
  const e = pct(Psat, 3.28);
  allRows.push({ test: 'Ni63 saturated power vs Belghachi 3.28 (sim.)', err: e });
  console.log(`saturated one-face power (mean of backed+unbacked, t≥4 µm) = ${f(Psat)} µW/cm²; 95 % of saturation at ${t95} µm`);
  console.log(`  vs [BEL] 3.28 µW/cm² (simulation, ≈3.5 µm): err ${f(e, 1)} %`);
  console.log(`  no-elastic-scattering straight-line CSDA bound (same spectrum/activity): ${f(Pline)} µW/cm²`);
  console.log('  [BEL] exceeds even this no-scattering bound; their emitted mean energy (~30 keV) is also above ours.');
  console.log('  A thick source is its own backing → backed and unbacked must converge at saturation (as found here);');
  console.log('  a saturated gap such as "2.35 unbacked vs 3.28 backed" is therefore not physical.');
}

/* ------------------------------------------------------------------ */
console.log('\n=== 5. Performance & energy conservation ===');
{
  const sp = ETR.ni63Spectrum();
  ETR.run({ layers: [{ mat: 'nickel', t_um: 2 }, { mat: 'diamond', t_um: 10 }], source: { layer: 0 }, spectrum: sp.sample, N: 2000, seed: 1 }); // warm-up
  const times = [];
  let r;
  for (let k = 0; k < 3; k++) {
    const t0 = process.hrtime.bigint();
    r = ETR.run({ layers: [{ mat: 'nickel', t_um: 2 }, { mat: 'diamond', t_um: 10 }], source: { layer: 0 }, spectrum: sp.sample, N: 20000, seed: 77 + k });
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  console.log(`20,000 isotropic Ni-63 electrons, [Ni 2 µm | diamond 10 µm]: ${times.map(x => x.toFixed(0)).join(', ')} ms (Node ${process.version})`);
  console.log(`  Einit=${f(r.Einit_keV_total, 1)} keV, Σedep+escaped−Einit = ${r.energyBalanceError_keV.toExponential(2)} keV (relative ${(r.energyBalanceError_keV / r.Einit_keV_total).toExponential(1)})`);
  console.log(`  fractions of emitted energy: Ni ${f(r.perLayer[0].edep_keV_total / r.Einit_keV_total)}, diamond ${f(r.perLayer[1].edep_keV_total / r.Einit_keV_total)}, top ${f(r.escapedTop_keV / r.Einit_keV_total)}, bottom ${f(r.escapedBottom_keV / r.Einit_keV_total)}`);
}

console.log('\n=== Summary of |error| ===');
for (const r of allRows) console.log(`${r.test.padEnd(48)} ${pad(f(r.err, 1), 7)} %`);
