/*
 * ETR — Electron TRansport Monte Carlo for low-energy electrons (0.5–200 keV)
 * in 1-D multilayer slabs.  Plain JavaScript, no dependencies.
 * Works in Node (`const ETR = require('./transport.js')`) and in a browser
 * (`<script src="transport.js">` → `globalThis.ETR`).
 *
 * METHOD (CASINO / Joy "single-scattering" scheme)
 * ------------------------------------------------
 *  - Every elastic collision is simulated individually (no multiple-scattering
 *    approximation).  Free path s = -λ_el ln(R).
 *    Refs: D.C. Joy, "Monte Carlo Modeling for Electron Microscopy and
 *    Microanalysis", OUP 1995;  D. Drouin et al., "CASINO V2.42", Scanning 29
 *    (2007) 92, https://doi.org/10.1002/sca.20000
 *  - Energy loss between collisions: continuous slowing down (CSDA) with the
 *    Joy–Luo modified Bethe stopping power,
 *        dE/ds = -78500 (ρZ/AE) ln[1.166 (E + kJ)/J]   keV/cm (E in keV)
 *    D.C. Joy & S. Luo, Scanning 11 (1989) 176, https://doi.org/10.1002/sca.4950110404
 *    with k = 0.734 Z^0.037 (form quoted in https://www.globalsino.com/EM/page4422.html
 *    and used by Belghachi et al., arXiv:1903.09098).
 *    Relativistic extension (needed up to 200 keV, where the non-relativistic
 *    1/E prefactor under-estimates S by ~30 % at 156 keV):  we use the ICRU-37
 *    (Rohrlich–Carlson) collision formula
 *        S/ρ = 0.153536 (Z/A)/β² [ ln(τ²(τ+2)/(2 (J'/mc²)²)) + F⁻(τ) ]  MeV cm²/g,
 *        F⁻ = 1 - β² + [τ²/8 - (2τ+1) ln2]/(τ+1)²,
 *    with the Joy–Luo substitution J' = J / (1 + kJ/E).  For τ→0 this reduces
 *    EXACTLY to the Joy–Luo expression (2·ln(E/J') + 1 - ln2 = 2·ln(1.166 E/J')),
 *    so nothing is fitted: it is Joy–Luo at low E and ICRU-37/ESTAR at high E.
 *    ICRU Report 37 (1984); ESTAR method: https://physics.nist.gov/PhysRefData/Star/Text/method.html
 *  - Elastic scattering, two selectable models:
 *    'browning' (default): Mott-fitted empirical total cross-section
 *        σ = 3.0e-18 Z^1.7 / (E + 0.005 Z^1.7 √E + 0.0007 Z²/√E)  cm²  (E keV)
 *      R. Browning, T.Z. Li, B. Chui, J. Ye, R.F.W. Pease, Z. Czyzewski, D.C. Joy,
 *      J. Appl. Phys. 76 (1994) 2016; formula as reproduced in arXiv:1712.01104 Eq.(1);
 *      angular distribution = screened Rutherford with α = 7.0e-3/E plus an
 *      isotropic component, ratio σ_R/σ_iso = 300 E^(1-Z/2000)/Z + Z³/(3e5 E)
 *      (Browning et al. 1994 / DTIC ADA281046 & ADA265358; Joy 1995 ch.3).
 *      Valid 0.1–30 keV. Above 30 keV we keep Browning's Mott-calibrated value at
 *      30 keV and scale with the relativistic screened-Rutherford energy
 *      dependence (σ ∝ 1/(α (pv)²), α ∝ 1/p²) — documented extension.
 *    'rutherford': relativistic screened Rutherford with Nigam/Bishop screening
 *        α = 3.4e-3 Z^0.67 / E,
 *        σ = 5.21e-21 (Z²/E²) 4π/(α(1+α)) ((E+511)/(E+1024))²  cm²   (Joy 1995).
 *    Polar angle: cosθ = 1 - 2αR/(1+α-R); azimuth uniform.
 *
 * STEP-LIMITING / VARIANCE-FREE SPEED-UPS (documented trade-offs)
 *  - Energy loss along a free flight uses the tabulated CSDA range R(E):
 *    E_after = R⁻¹(R(E) - s).  This is exact CSDA for any step length.
 *  - A flight is capped at 0.2·R(E); at the cap the electron moves on
 *    without scattering (exponential free path is memoryless → unbiased apart
 *    from λ being evaluated at the flight start).
 *  - Range rejection (EGS-style): if the residual CSDA range is smaller than
 *    the distance to both faces of the current layer AND smaller than
 *    rrBins × (histogram bin width) of that layer, the electron cannot leave the
 *    layer, so its energy is deposited at its current position.  Escape
 *    fractions and per-layer totals are unaffected; only sub-bin dose
 *    placement is approximated.  Disable with {rangeRejection:false}.
 *  - Electrons below Ecut (default 0.5 keV) deposit their energy locally.
 *  Energy conservation is exact by construction: every energy decrement is
 *  added to exactly one tally (layer histogram or escape tally).
 *
 * API
 *  ETR.run({
 *    layers: [{mat:'nickel'|{Z,A,rho,J_eV}, t_um}],   // ordered along +z from z=0
 *    source: {layer: i, uniform: true}                  // isotropic, uniform in layer i
 *      | beam: {E_keV, normal: true, z0: 0, theta_deg?},// enters top surface going +z
 *    spectrum: rnd => E_keV,                            // default: ETR.ni63Spectrum().sample
 *    N, seed, nbins (100), track (0),                   // track: # trajectories returned as [[x,z],...] (≤40 pts)
 *    elastic: 'browning'|'rutherford', Ecut_keV (0.5), rangeRejection (true), rrBins (1),
 *    stepCapFrac (0.2), recordMaxDepth (false)
 *  }) → { perLayer:[{edep_keV_total, hist:Float64Array(nbins) keV/bin, dz_um, z_top_um, z_bot_um, mat}],
 *         escapedTop_keV, escapedBottom_keV, nEscTop, nEscBottom, backscatterCoeff (beam mode),
 *         transmissionCoeff, Einit_keV_total, energyBalanceError_keV, tracks, maxDepth_um, ms }
 *  Also: ETR.materials, ETR.mulberry32(seed), ETR.betaSpectrum({Q_keV,Z_daughter,A}),
 *        ETR.ni63Spectrum(), ETR.stoppingPower(mat,E) [keV/µm], ETR.csdaRange(mat,E) [µm],
 *        ETR.elasticMFP(mat,E) [µm], ETR.elasticCrossSection(mat,E,model).
 *  Validation: node validate_transport.js (see that file for references and results).
 */
(function (root, factory) {
  'use strict';
  var ETR = factory();
  if (typeof module === 'object' && module.exports) module.exports = ETR;
  var g = (typeof globalThis !== 'undefined') ? globalThis : root;
  if (g) g.ETR = ETR;
})(this, function () {
  'use strict';

  var NA = 6.02214076e23;
  var MC2 = 510.99895;           // keV
  var LN2 = Math.LN2;

  /* ------------------------------------------------------------------ */
  /* Materials. J (mean excitation energy) in eV: ICRU 37 / ESTAR values;  */
  /* carbon uses the ICRU-90 graphite value 81 eV (ESTAR amorphous C: 78). */
  /* ------------------------------------------------------------------ */
  function mat(name, Z, A, rho, J_eV, note) {
    return { name: name, Z: Z, A: A, rho: rho, J_eV: J_eV,
      k: 0.734 * Math.pow(Z, 0.037), note: note || '' };
  }
  var materials = {
    diamond: mat('diamond', 6, 12.011, 3.51, 81, 'ICRU-90 I(graphite)=81 eV'),
    // C-14 source in a diamond (or diamond-density) lattice: same atom density
    // as diamond → ρ = 3.51·14.0032/12.011; electron density identical.
    c14: mat('c14', 6, 14.0032, 3.51 * 14.0032 / 12.011, 81, 'C-14 at diamond atom density'),
    graphite_c14: mat('graphite_c14', 6, 14.0032, 3.51 * 14.0032 / 12.011, 81, 'alias of c14 (diamond density)'),
    nickel: mat('nickel', 28, 58.693, 8.908, 311),
    // isotopically pure Ni-63 at the atom density of natural Ni
    ni63: mat('ni63', 28, 62.9297, 8.908 * 62.9297 / 58.693, 311, 'pure Ni-63, natural-Ni atom density'),
    titanium: mat('titanium', 22, 47.867, 4.506, 233),
    gold: mat('gold', 79, 196.967, 19.32, 790),
    platinum: mat('platinum', 78, 195.084, 21.45, 790),
    silicon: mat('silicon', 14, 28.0855, 2.329, 173),
    aluminum: mat('aluminum', 13, 26.9815, 2.699, 166),
    copper: mat('copper', 29, 63.546, 8.96, 322)
  };

  /* ------------------------------------------------------------------ */
  /* Seedable PRNG: mulberry32 (public domain, T. Ettinger)               */
  /* ------------------------------------------------------------------ */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Physics                                                            */
  /* ------------------------------------------------------------------ */
  // Mass collision stopping power, MeV cm^2/g (relativistic Joy–Luo; see header)
  function stoppingMass(m, E) {
    var Jk = m.J_eV * 1e-3;                       // keV
    var Jp = Jk / (1 + m.k * Jk / E);             // Joy–Luo effective J
    var tau = E / MC2;
    var g = tau + 1, b2 = 1 - 1 / (g * g);
    var Fm = 1 - b2 + (tau * tau / 8 - (2 * tau + 1) * LN2) / (g * g);
    var jr = Jp / MC2;
    var br = Math.log(tau * tau * (tau + 2) / (2 * jr * jr)) + Fm;
    if (br < 1e-3) br = 1e-3;                      // guard far below validity
    return 0.153536 * (m.Z / m.A) / b2 * br;
  }
  // Linear stopping power keV/µm
  function stoppingPower(m, E) { return stoppingMass(m, E) * m.rho * 0.1; }

  // (pv)^2 ratio and p^2 helpers (keV units)
  function p2(E) { return E * (E + 2 * MC2); }

  // Relativistic screened Rutherford (Nigam/Bishop α), cm^2
  function rutherfordSigma(Z, E, alpha) {
    var a = (alpha !== undefined) ? alpha : 3.4e-3 * Math.pow(Z, 0.67) / E;
    var r = (E + 511) / (E + 1024);
    return 5.21e-21 * Z * Z / (E * E) * 4 * Math.PI / (a * (1 + a)) * r * r;
  }
  function browningSigmaRaw(Z, E) {
    var z17 = Math.pow(Z, 1.7), se = Math.sqrt(E);
    return 3.0e-18 * z17 / (E + 0.005 * z17 * se + 0.0007 * Z * Z / se);
  }
  var B_EMAX = 30;  // keV, upper validity of Browning fit
  // returns {sigma (cm^2), alpha, pR (probability that a collision is screened-Rutherford-like)}
  function elastic(m, E, model) {
    var Z = m.Z;
    if (model === 'rutherford') {
      var a = 3.4e-3 * Math.pow(Z, 0.67) / E;
      return { sigma: rutherfordSigma(Z, E, a), alpha: a, pR: 1 };
    }
    var sig, alpha;
    if (E <= B_EMAX) {
      sig = browningSigmaRaw(Z, E);
      alpha = 7.0e-3 / E;
    } else {
      // relativistic extension: α ∝ 1/p², σ ∝ 1/(α (pv)²) i.e. follow screened Rutherford
      alpha = 7.0e-3 / B_EMAX * p2(B_EMAX) / p2(E);
      var aN0 = 3.4e-3 * Math.pow(Z, 0.67) / B_EMAX * p2(B_EMAX) / p2(B_EMAX);
      var aN = 3.4e-3 * Math.pow(Z, 0.67) / B_EMAX * p2(B_EMAX) / p2(E);
      sig = browningSigmaRaw(Z, B_EMAX) * rutherfordSigma(Z, E, aN) / rutherfordSigma(Z, B_EMAX, aN0);
    }
    var ratio = 300 * Math.pow(E, 1 - Z / 2000) / Z + Z * Z * Z / (3e5 * E);
    return { sigma: sig, alpha: alpha, pR: ratio / (1 + ratio) };
  }

  /* ------------------------------------------------------------------ */
  /* Tables (log-energy grid), built lazily per (material, model)         */
  /* ------------------------------------------------------------------ */
  var T_EMIN = 0.05, T_EMAX = 400, T_N = 1200;
  var T_LMIN = Math.log(T_EMIN), T_DL = (Math.log(T_EMAX) - T_LMIN) / (T_N - 1), T_IDL = 1 / T_DL;
  var tableCache = {};
  function buildTables(m, model) {
    var key = m.name + '|' + m.Z + '|' + m.A + '|' + m.rho + '|' + m.J_eV + '|' + model;
    if (tableCache[key]) return tableCache[key];
    var E = new Float64Array(T_N), S = new Float64Array(T_N), lam = new Float64Array(T_N),
      alpha = new Float64Array(T_N), pR = new Float64Array(T_N), R = new Float64Array(T_N);
    var N = NA * m.rho / m.A;                                    // atoms / cm^3
    for (var i = 0; i < T_N; i++) {
      var e = Math.exp(T_LMIN + i * T_DL);
      E[i] = e;
      S[i] = stoppingPower(m, e);                                // keV/µm
      var el = elastic(m, e, model);
      lam[i] = 1e4 / (N * el.sigma);                             // µm
      alpha[i] = el.alpha; pR[i] = el.pR;
    }
    // CSDA range by trapezoid in ln E: dR = E/S dlnE ; R(Emin) ≈ Emin/S(Emin)/2 (S≈∝ rising)
    R[0] = 0.5 * E[0] / S[0];
    for (i = 1; i < T_N; i++) R[i] = R[i - 1] + 0.5 * T_DL * (E[i] / S[i] + E[i - 1] / S[i - 1]);
    var t = { E: E, S: S, lam: lam, alpha: alpha, pR: pR, R: R, mat: m, model: model };
    tableCache[key] = t;
    return t;
  }
  function interp(arr, E) {
    var x = (Math.log(E) - T_LMIN) * T_IDL;
    if (x <= 0) return arr[0];
    if (x >= T_N - 1) return arr[T_N - 1];
    var i = x | 0, f = x - i;
    return arr[i] + f * (arr[i + 1] - arr[i]);
  }
  // inverse range: energy with CSDA range Rt, starting search from index hint
  function invRange(t, Rt, i) {
    var R = t.R, E = t.E;
    if (Rt <= R[0]) return E[0] * Rt / R[0];
    if (i > T_N - 2) i = T_N - 2;
    while (i > 0 && R[i] > Rt) i--;
    while (i < T_N - 2 && R[i + 1] < Rt) i++;
    var f = (Rt - R[i]) / (R[i + 1] - R[i]);
    return E[i] + f * (E[i + 1] - E[i]);
  }

  function resolveMat(mm) {
    if (typeof mm === 'string') {
      if (!materials[mm]) throw new Error('ETR: unknown material ' + mm);
      return materials[mm];
    }
    if (!mm.k) mm.k = 0.734 * Math.pow(mm.Z, 0.037);
    if (!mm.name) mm.name = 'custom' + mm.Z;
    return mm;
  }

  /* ------------------------------------------------------------------ */
  /* Beta spectra (allowed shape) with Fermi function                    */
  /* ------------------------------------------------------------------ */
  // complex log-gamma (Lanczos, g=7) → returns [re, im]
  var LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7];
  function clgamma(xr, xi) {
    // valid for Re>0.5
    xr -= 1;
    var ar = LG[0], ai = 0;
    for (var k = 1; k < 9; k++) {
      var dr = xr + k, di = xi, d = dr * dr + di * di;
      ar += LG[k] * dr / d; ai -= LG[k] * di / d;
    }
    var tr = xr + 7.5, ti = xi;
    // log(sqrt(2π)) + (x+0.5) log t - t + log a
    var lt_r = 0.5 * Math.log(tr * tr + ti * ti), lt_i = Math.atan2(ti, tr);
    var la_r = 0.5 * Math.log(ar * ar + ai * ai), la_i = Math.atan2(ai, ar);
    var pr = xr + 0.5, pi = xi;
    var re = 0.9189385332046727 + (pr * lt_r - pi * lt_i) - tr + la_r;
    var im = (pr * lt_i + pi * lt_r) - ti + la_i;
    return [re, im];
  }
  function lgammaReal(x) { return clgamma(x, 0)[0]; }
  // Relativistic Fermi function F0 for β- emission, point-like nucleus
  // evaluated at nuclear radius R = 1.2 A^(1/3) fm  (e.g. Behrens & Jänecke; Huber 2011 Eq. 2)
  function fermiF(Zd, W, Ad) {
    var al = 1 / 137.035999;
    var p = Math.sqrt(W * W - 1);
    var aZ = al * Zd, gam = Math.sqrt(1 - aZ * aZ), eta = aZ * W / p;
    var Rn = 1.2 * Math.pow(Ad || 2.5 * Zd, 1 / 3) / 386.15927; // in ħ/mc
    var lg = clgamma(gam, eta)[0];
    var ln = Math.log(2 * (1 + gam)) + (2 * gam - 2) * Math.log(2 * p * Rn) + Math.PI * eta +
      2 * lg - 2 * lgammaReal(2 * gam + 1);
    return Math.exp(ln);
  }
  // returns {sample(rnd)->E_keV, mean_keV, Q_keV, E:Float64Array, pdf:Float64Array}
  function betaSpectrum(o) {
    o = o || {};
    var Q = o.Q_keV || 66.945, Zd = o.Z_daughter || 29, Ad = o.A || 63, n = o.n || 4000;
    var nonrel = o.fermi === 'nonrel';
    var E = new Float64Array(n + 1), pdf = new Float64Array(n + 1), cdf = new Float64Array(n + 1);
    var W0 = 1 + Q / MC2;
    for (var i = 0; i <= n; i++) {
      var e = Q * i / n; E[i] = e;
      if (i === 0 || i === n) { pdf[i] = 0; continue; }
      var W = 1 + e / MC2, p = Math.sqrt(W * W - 1), F;
      if (nonrel) { var eta = Zd / 137.036 * W / p, x = 2 * Math.PI * eta; F = x / (1 - Math.exp(-x)); }
      else F = fermiF(Zd, W, Ad);
      pdf[i] = p * W * (W0 - W) * (W0 - W) * F;
    }
    var sum = 0, sumE = 0;
    cdf[0] = 0;
    for (i = 1; i <= n; i++) {
      var a = 0.5 * (pdf[i] + pdf[i - 1]);
      sum += a; sumE += a * 0.5 * (E[i] + E[i - 1]);
      cdf[i] = sum;
    }
    for (i = 0; i <= n; i++) { cdf[i] /= sum; pdf[i] /= (sum * Q / n); }
    var mean = sumE / sum;
    function sample(rnd) {
      var u = rnd(), lo = 0, hi = n;
      while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid; else hi = mid; }
      var f = (u - cdf[lo]) / ((cdf[hi] - cdf[lo]) || 1);
      return E[lo] + f * (E[hi] - E[lo]);
    }
    return { sample: sample, mean_keV: mean, Q_keV: Q, E: E, pdf: pdf };
  }

  /* ------------------------------------------------------------------ */
  /* Transport                                                          */
  /* ------------------------------------------------------------------ */
  function run(opts) {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var layersIn = opts.layers;
    var nL = layersIn.length;
    var nb = opts.nbins || 100;
    var model = opts.elastic || 'browning';
    var Ecut = opts.Ecut_keV || 0.5;
    var rrOn = opts.rangeRejection !== false;
    var rrBins = opts.rrBins || 1;
    var stepCapFrac = opts.stepCapFrac || 0.2;
    var rnd = mulberry32(opts.seed === undefined ? 12345 : opts.seed);
    var N = opts.N || 10000;
    var nTrack = opts.track || 0;

    var zTop = new Float64Array(nL), zBot = new Float64Array(nL), dzs = new Float64Array(nL),
      idz = new Float64Array(nL), rrMax = new Float64Array(nL), RcutL = new Float64Array(nL), tabs = [], hists = [], edepL = new Float64Array(nL);
    var z = 0;
    for (var l = 0; l < nL; l++) {
      var th = layersIn[l].t_um;
      zTop[l] = z; z += th; zBot[l] = z;
      dzs[l] = th / nb; idz[l] = nb / th; rrMax[l] = rrBins * dzs[l];
      tabs.push(buildTables(resolveMat(layersIn[l].mat), model));
      hists.push(new Float64Array(nb));
      RcutL[l] = interp(tabs[l].R, Ecut);
    }
    var zTotal = z;

    var escTop = 0, escBot = 0, nEscTop = 0, nEscBot = 0, Einit = 0, nBack = 0;
    var tracks = [];
    var zmaxArr = opts.recordMaxDepth ? new Float64Array(N) : null;

    // deposit dE uniformly along z-interval [za, zb] inside layer L
    function deposit(L, za, zb, dE) {
      edepL[L] += dE;
      var h = hists[L], zt = zTop[L], s = idz[L];
      var fa = (za - zt) * s, fb = (zb - zt) * s;
      if (fa > fb) { var tmp = fa; fa = fb; fb = tmp; }
      if (fa < 0) fa = 0; if (fb > nb) fb = nb;
      if (fa > nb - 1e-12) fa = nb - 1e-12;
      if (fb < fa) fb = fa;
      var ia = fa | 0, ib = fb | 0;
      if (ib >= nb) ib = nb - 1;
      if (ia === ib) { h[ia] += dE; return; }
      var inv = dE / (fb - fa);
      h[ia] += (ia + 1 - fa) * inv;
      for (var k = ia + 1; k < ib; k++) h[k] += inv;
      h[ib] += (fb - ib) * inv;
    }

    var src = opts.source, beam = opts.beam;
    var spectrum = opts.spectrum;
    if (src && !spectrum) {
      var sp = betaSpectrum({}); spectrum = sp.sample;
    }
    var beamW = 1, beamU = 0;
    if (beam && beam.theta_deg) { var th0 = beam.theta_deg * Math.PI / 180; beamW = Math.cos(th0); beamU = Math.sin(th0); }

    for (var n = 0; n < N; n++) {
      var E, x = 0, zz, u, v, w, L;
      if (beam) {
        E = beam.E_keV; L = 0; zz = (beam.z0 || 0); u = beamU; v = 0; w = beamW;
        // find layer of z0
        while (L < nL - 1 && zz >= zBot[L]) L++;
      } else {
        L = src.layer;
        zz = zTop[L] + rnd() * (zBot[L] - zTop[L]);
        E = spectrum(rnd);
        w = 2 * rnd() - 1;
        var a1, b1, r2;
        do { a1 = 2 * rnd() - 1; b1 = 2 * rnd() - 1; r2 = a1 * a1 + b1 * b1; } while (r2 > 1 || r2 === 0);
        var st = Math.sqrt(1 - w * w);
        u = st * (a1 * a1 - b1 * b1) / r2; v = st * 2 * a1 * b1 / r2;
      }
      Einit += E;
      var rec = n < nTrack ? [x, zz] : null;
      var zmax = zz;
      if (E <= Ecut) { deposit(L, zz, zz, E); if (rec) tracks.push(decimate(rec)); continue; }

      var t = tabs[L];
      for (;;) {
        // --- table lookups at current energy
        var xg = (Math.log(E) - T_LMIN) * T_IDL, ig = xg | 0, fg = xg - ig;
        if (ig >= T_N - 1) { ig = T_N - 2; fg = 1; }
        var Rcur = t.R[ig] + fg * (t.R[ig + 1] - t.R[ig]);
        var dTop = zz - zTop[L], dBot = zBot[L] - zz;
        // --- range rejection
        if (rrOn && !rec && Rcur < dTop && Rcur < dBot && Rcur < rrMax[L]) {
          deposit(L, zz, zz, E); E = 0; break;
        }
        var lam = t.lam[ig] + fg * (t.lam[ig + 1] - t.lam[ig]);
        var s = -lam * Math.log(1 - rnd());
        var collide = true;
        var cap = stepCapFrac * Rcur;
        if (s > cap) { s = cap; collide = false; }
        var dist = w > 0 ? dBot / w : (w < 0 ? -dTop / w : Infinity);
        var cross = false;
        if (s >= dist) { s = dist; cross = true; collide = false; }
        // --- energy loss via CSDA range table
        var sStop = Rcur - RcutL[L];
        if (s >= sStop) {
          // electron reaches cutoff within this flight: deposit everything along the path
          var z2s = zz + sStop * w;
          deposit(L, zz, z2s, E);
          x += sStop * u; zz = z2s; E = 0;
          if (zz > zmax) zmax = zz;
          if (rec) rec.push(x, zz);
          break;
        }
        var Enew = invRange(t, Rcur - s, ig);
        if (Enew > E) Enew = E;
        var dE = E - Enew;
        var z2 = cross ? (w > 0 ? zBot[L] : zTop[L]) : zz + s * w;
        deposit(L, zz, z2, dE);
        E = Enew; x += s * u; zz = z2;
        if (zz > zmax) zmax = zz;
        if (rec) rec.push(x, zz);
        if (cross) {
          if (w > 0) {
            L++;
            if (L >= nL) { escBot += E; nEscBot++; E = 0; break; }
          } else {
            L--;
            if (L < 0) { escTop += E; nEscTop++; E = 0; break; }
          }
          t = tabs[L];
          continue;
        }
        if (!collide) continue;
        // --- elastic collision: sample polar angle
        var al = t.alpha[ig] + fg * (t.alpha[ig + 1] - t.alpha[ig]);
        var pRu = t.pR[ig] + fg * (t.pR[ig + 1] - t.pR[ig]);
        var ct;
        if (pRu >= 1 || rnd() < pRu) {
          var R1 = rnd();
          ct = 1 - 2 * al * R1 / (1 + al - R1);
        } else {
          ct = 2 * rnd() - 1;
        }
        if (ct > 1) ct = 1; else if (ct < -1) ct = -1;
        var stt = Math.sqrt(1 - ct * ct);
        var aa, bb, rr2;
        do { aa = 2 * rnd() - 1; bb = 2 * rnd() - 1; rr2 = aa * aa + bb * bb; } while (rr2 > 1 || rr2 === 0);
        var cph = (aa * aa - bb * bb) / rr2, sph = 2 * aa * bb / rr2;
        var ww = w * w;
        if (ww > 0.999999) {
          var sg = w > 0 ? 1 : -1;
          u = stt * cph; v = stt * sph; w = sg * ct;
        } else {
          var tq = Math.sqrt(1 - ww);
          var un = u * ct + stt * (u * w * cph - v * sph) / tq;
          var vn = v * ct + stt * (v * w * cph + u * sph) / tq;
          var wn = w * ct - tq * stt * cph;
          var nn = 1 / Math.sqrt(un * un + vn * vn + wn * wn);
          u = un * nn; v = vn * nn; w = wn * nn;
        }
      }
      if (zmaxArr) zmaxArr[n] = zmax;
      if (rec) tracks.push(decimate(rec));
    }

    var perLayer = [];
    var edepSum = 0;
    for (l = 0; l < nL; l++) {
      perLayer.push({ edep_keV_total: edepL[l], hist: hists[l], dz_um: dzs[l],
        z_top_um: zTop[l], z_bot_um: zBot[l], mat: tabs[l].mat.name });
      edepSum += edepL[l];
    }
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    return {
      perLayer: perLayer,
      escapedTop_keV: escTop, escapedBottom_keV: escBot,
      nEscTop: nEscTop, nEscBottom: nEscBot,
      backscatterCoeff: beam ? nEscTop / N : null,
      transmissionCoeff: nEscBot / N,
      Einit_keV_total: Einit,
      energyBalanceError_keV: Einit - edepSum - escTop - escBot,
      N: N, zTotal_um: zTotal, elastic: model,
      tracks: tracks,
      maxDepth_um: zmaxArr,
      ms: t1 - t0
    };
  }

  // keep ≤ 40 points of a flat [x0,z0,x1,z1,...] array, always keeping first & last
  function decimate(flat) {
    var np = flat.length / 2, out = [];
    var maxP = 40;
    if (np <= maxP) { for (var i = 0; i < np; i++) out.push([flat[2 * i], flat[2 * i + 1]]); return out; }
    for (var k = 0; k < maxP; k++) {
      var j = Math.round(k * (np - 1) / (maxP - 1));
      out.push([flat[2 * j], flat[2 * j + 1]]);
    }
    return out;
  }

  /* convenience accessors for validation / UI */
  function csdaRange(mm, E, model) { return interp(buildTables(resolveMat(mm), model || 'browning').R, E); }
  function elasticMFP(mm, E, model) { return interp(buildTables(resolveMat(mm), model || 'browning').lam, E); }

  return {
    version: '2.0.0',
    materials: materials,
    run: run,
    mulberry32: mulberry32,
    betaSpectrum: betaSpectrum,
    ni63Spectrum: function (o) { o = o || {}; o.Q_keV = 66.945; o.Z_daughter = 29; o.A = 63; return betaSpectrum(o); },
    stoppingPower: function (mm, E) { return stoppingPower(resolveMat(mm), E); },   // keV/µm
    stoppingMass: function (mm, E) { return stoppingMass(resolveMat(mm), E); },      // MeV cm2/g
    elasticCrossSection: function (mm, E, model) { return elastic(resolveMat(mm), E, model || 'browning'); },
    csdaRange: csdaRange,    // µm
    elasticMFP: elasticMFP,  // µm
    fermiF: fermiF
  };
});
