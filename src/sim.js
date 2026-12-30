// Orchestration shared by the page and Node validation: transport → generation profile → device.
(function (root) {
  const ETR = root.ETR, DEV = root.DEV;
  // molybdenum for Ti/Mo/Au contacts (ICRU-37 I = 424 eV)
  if (!ETR.materials.molybdenum) ETR.materials.molybdenum = { name: 'molybdenum', Z: 42, A: 95.95, rho: 10.28, J_eV: 424, k: 0.734 * Math.pow(42, 0.037), note: 'ICRU-37 I' };
  const q = 1.602176634e-19, YR = 3.15576e7, NA = 6.02214076e23, CI = 3.7e10;
  const ISO = {
    ni63: { name: 'Nickel-63', half: 100.1, A: 62.93, mat: 'nickel', rho: 8.908 * 62.93 / 58.693, /* atom density of nickel, Ni-63 mass */ mean: 17.43, spectrum: () => ETR.ni63Spectrum() },
    c14: { name: 'Carbon-14', half: 5700, A: 14.003, mat: 'c14', rho: 3.51 * 14.0032 / 12.011, mean: 49.5, spectrum: () => ETR.betaSpectrum({ Q_keV: 156.48, Z_daughter: 7, A: 14 }) },
  };
  const specAct = iso => Math.log(2) / (ISO[iso].half * YR) * NA / ISO[iso].A; // Bq/g of pure isotope
  // areal activity of a source layer (Bq/cm²)
  const activity = (iso, t_um, enrich) => specAct(iso) * ISO[iso].rho * t_um * 1e-4 * enrich;
  const spCache = {};
  const spec = iso => (spCache[iso] = spCache[iso] || ISO[iso].spectrum());

  // Accumulating Monte Carlo: call step() repeatedly; result() gives the generation profile so far.
  function Accum(cfg) {
    this.cfg = cfg; this.N = 0; this.layers = null; this.escTop = 0; this.escBot = 0; this.Einit = 0; this.nBack = 0; this.tracks = [];
  }
  Accum.prototype.step = function (n, wantTracks) {
    const c = this.cfg, r = ETR.run(Object.assign({}, c.run, { N: n, seed: 1000 + this.N * 7 + (c.seed || 0), track: wantTracks || 0,
      spectrum: c.iso ? spec(c.iso).sample : undefined }));
    if (!this.layers) this.layers = r.perLayer.map(L => ({ hist: new Float64Array(L.hist.length), dz_um: L.dz_um, e: 0, mat: L.mat }));
    r.perLayer.forEach((L, i) => { const A = this.layers[i]; A.e += L.edep_keV_total; for (let k = 0; k < L.hist.length; k++) A.hist[k] += L.hist[k]; });
    this.escTop += r.escapedTop_keV; this.escBot += r.escapedBottom_keV; this.Einit += r.Einit_keV_total; this.N += n;
    if (r.backscatterCoeff != null) this.nBack += r.backscatterCoeff * n;
    if (r.tracks) this.tracks = r.tracks;
    return r;
  };
  // generation profile for converter layer i (optionally mirrored so x=0 faces the source)
  Accum.prototype.gen = function (idxs, rate, mirror) {
    const ls = idxs.map(i => this.layers[i]), nb = ls[0].hist.length, h = new Float64Array(nb); let e = 0;
    ls.forEach((L, j) => { for (let k = 0; k < nb; k++) h[k] += (mirror && mirror[j] ? L.hist[nb - 1 - k] : L.hist[k]) / this.N / ls.length; e += L.e / this.N / ls.length; });
    return { hist: h, dz_um: ls[0].dz_um, Edep_keV: e, rate };
  };

  // ---------- configurations ----------
  // e-beam on a device: optional metal contact, device diamond, substrate
  function beamCfg(E, dev, metal, subs) {
    const layers = [];
    // metals are listed from the diamond outward; the beam meets the outermost first
    [].concat(metal || []).slice().reverse().forEach(m => { if (m && m.t_um > 0) layers.push({ mat: m.mat, t_um: m.t_um }); });
    const di = layers.length; layers.push({ mat: 'diamond', t_um: DEV.length(dev) });
    if (subs > 0) layers.push({ mat: 'diamond', t_um: subs });
    return { run: { layers, beam: { E_keV: E, normal: true }, nbins: 160 }, dev: di };
  }
  // isotope cell. sandwich: converter | contact | source | contact | converter ; else backing | source | contact | converter
  // metals listed from the diamond outward (e.g. Ti, Mo, Au)
  function isoCfg(o) {
    const L = [], dt = DEV.length(o.dev), ms = [].concat(o.metal || []).filter(m => m && m.t_um > 0);
    const out = () => ms.forEach(m => L.push({ mat: m.mat, t_um: m.t_um }));                 // diamond → outward
    const inn = () => ms.slice().reverse().forEach(m => L.push({ mat: m.mat, t_um: m.t_um })); // outward → diamond
    if (o.sandwich) {
      L.push({ mat: 'diamond', t_um: dt }); out();
      const si = L.length; L.push({ mat: ISO[o.iso].mat, t_um: o.ts });
      inn(); L.push({ mat: 'diamond', t_um: dt });
      return { iso: o.iso, run: { layers: L, source: { layer: si, uniform: true }, nbins: 160 }, dev: [0, L.length - 1], mirror: [true, false], faces: 2, src: si };
    }
    if (o.backing > 0) L.push({ mat: 'nickel', t_um: o.backing });
    const si = L.length; L.push({ mat: ISO[o.iso].mat, t_um: o.ts });
    inn(); L.push({ mat: 'diamond', t_um: dt });
    return { iso: o.iso, run: { layers: L, source: { layer: si, uniform: true }, nbins: 160 }, dev: [L.length - 1], mirror: [false], faces: 1, src: si };
  }
  // temperature (K) where maximum power falls to half its 300 K value on the cold side; bisection to under 1 K
  function halfPowerT(s, gen) {
    const P = T => DEV.iv(DEV.setup(Object.assign({}, s, { T })), gen).Pm, half = P(300) / 2; let lo = 80, hi = 300;
    if (P(lo) >= half) return NaN; // no collapse inside the range
    while (hi - lo > 0.5) { const m = (lo + hi) / 2; if (P(m) < half) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  root.SIM = { halfPowerT, ISO, specAct, activity, Accum, beamCfg, isoCfg, CI, q };
})(typeof window !== 'undefined' ? window : globalThis);
