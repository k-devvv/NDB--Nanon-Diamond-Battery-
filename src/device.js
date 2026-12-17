// Diamond betavoltaic device model v2 — physics-based, no fitted collection or voltage factors.
// Structure (depth x from the irradiated diamond surface):
//   pn:       [front dead layer t0 (n+ or p+)] [drift layer t2, net N2, type dt] [back layer t3, N3, opposite type]
//   schottky: metal (in transport) | [drift layer t2, N2 (p-type)] -> ohmic back
// Collection (Donolato reciprocity): Hecht two-carrier trapping with velocity saturation in the depletion region at
// the operating-point field; analytic minority-carrier collection probability with surface/interface recombination
// velocity in quasi-neutral regions; the dead front layer collects nothing.
// Voltage: Vbi from Fermi levels with incomplete ionisation of deep dopants (B 0.37 eV, P 0.57 eV);
// dark current from SRH depletion recombination + thermionic emission (Schottky) + shunt; series resistance from
// free-carrier freeze-out in the quasi-neutral layers plus contact resistivity.
(function (root) {
  const q = 1.602176634e-19, kB = 8.617333262e-5, EPS0 = 8.8541878128e-14;
  // Sources: materials.json (Eg 5.47 eV, dEg/dT −5.4e-5 eV/K, εr 5.7, Nc≈6.6e19, Nv≈1.8e19, EA(B)=0.37 eV, ED(P)=0.57 eV,
  // pair energy ≈13 eV, Ti contact resistivity 2.8e-7 Ω·cm², A** for p-diamond ~90 A/cm²K²)
  const M = { Eg300: 5.47, dEgdT: -5.4e-5, epsr: 5.7, Nc300: 6.6e19, Nv300: 1.8e19, EA_B: 0.37, ED_P: 0.57,
    pairE: 13.0, vsat_e: 1.5e7, vsat_h: 1.0e7, Arich: 90, rhoC: 2.8e-7 };
  const Eg = T => M.Eg300 + M.dEgdT * (T - 300);
  const Nc = T => M.Nc300 * Math.pow(T / 300, 1.5), Nv = T => M.Nv300 * Math.pow(T / 300, 1.5);
  const ni = T => Math.sqrt(Nc(T) * Nv(T)) * Math.exp(-Eg(T) / (2 * kB * T));
  // Boron acceptor energy falls with concentration (0.37 eV dilute → ~0.29 eV near 1e20); Pearson–Bardeen form
  const EAof = N => Math.max(0.05, M.EA_B - 1.72e-8 * Math.cbrt(N));   // 0.37 eV dilute → ≈0.29 eV at 1e20 (materials.json)
  const EDof = N => Math.max(0.05, M.ED_P - 1.72e-8 * Math.cbrt(N));   // same Pearson–Bardeen form assumed for P
  // lattice + impurity-limited mobility (Caughey–Thomas form around time-of-flight scCVD values)
  function mob(mu300, N, T, a) { const lat = mu300 * Math.pow(T / 300, -(a || 1.5)); return lat / (1 + Math.sqrt(N / 3e16)); }
  function holes(NA, ND, T) { // free holes in a p-layer (incomplete ionisation, compensation ND)
    const kt = kB * T, nv = Nv(T), EA = EAof(NA); let lo = -0.5, hi = Eg(T) / 2;
    for (let i = 0; i < 90; i++) { const e = (lo + hi) / 2, p = nv * Math.exp(-e / kt), NAm = NA / (1 + 4 * Math.exp((EA - e) / kt)); if (p + ND > NAm) lo = e; else hi = e; }
    const e = (lo + hi) / 2; return { e, c: nv * Math.exp(-e / kt) };
  }
  function electrons(ND, NA, T) {
    const kt = kB * T, nc = Nc(T), ED = EDof(ND); let lo = -0.5, hi = Eg(T) / 2;
    for (let i = 0; i < 90; i++) { const e = (lo + hi) / 2, n = nc * Math.exp(-e / kt), NDp = ND / (1 + 2 * Math.exp((ED - e) / kt)); if (n + NA > NDp) lo = e; else hi = e; }
    const e = (lo + hi) / 2; return { e, c: nc * Math.exp(-e / kt) };
  }
  const free = (type, N, T, comp) => type === 'p' ? holes(N, (comp || 0) * N, T) : electrons(N, (comp || 0) * N, T);
  const opp = t => (t === 'p' ? 'n' : 'p');

  function setup(s) {
    const T = s.T || 300, o = { s, T, kt: kB * T, eps: M.epsr * EPS0, ni: ni(T), Eg: Eg(T) };
    const dt = s.type === 'schottky' ? 'p' : (s.dt || 'n');
    o.dt = dt;
    const f2 = free(dt, s.N2, T, s.comp2), f3 = s.type === 'schottky' ? null : free(opp(dt), s.N3, T, s.comp3 || 0);
    o.f2 = f2; o.f3 = f3;
    o.Vbi = s.type === 'schottky' ? Math.max(0.05, s.phiB - f2.e) : Math.max(0.05, o.Eg - f2.e - f3.e);
    o.mue2 = mob(s.mue, s.N2, T, 1.5); o.muh2 = mob(s.muh, s.N2, T, 1.7);
    if (f3) { o.mue3 = mob(s.mue, s.N3, T, 1.5); o.muh3 = mob(s.muh, s.N3, T, 1.7); }
    return o;
  }
  function depletion(o, Vj) {
    const s = o.s, psi = Math.max(1e-3, o.Vbi - Vj), cm = 1e-4, eps = o.eps;
    if (s.type === 'schottky') {
      const t2 = s.t2 * cm, W = Math.min(t2, Math.sqrt(2 * eps * psi / (q * s.N2)));
      return { a: 0, b: W, Eavg: psi / W, psi };
    }
    const t0 = s.t0 * cm, t2 = s.t2 * cm, t3 = s.t3 * cm, N2 = s.N2 * (1 - (s.comp2 || 0)), N3 = s.N3;
    let x2 = Math.sqrt(2 * eps * psi * N3 / (q * N2 * (N2 + N3))), x3 = x2 * N2 / N3;
    if (x2 > t2) { // reach-through: drift layer fully depleted
      x2 = t2; const A = q * N3 / (2 * eps), B = q * N3 * t2 / eps, C = -(psi + q * N2 * t2 * t2 / (2 * eps));
      x3 = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
    }
    x3 = Math.min(x3, t3);
    const a = t0 + t2 - x2, b = t0 + t2 + x3;
    return { a, b, Eavg: psi / (b - a), psi, x2, x3 };
  }
  const vd = (mu, E, vs) => mu * E / (1 + mu * E / vs);
  const qnProb = (y, H, L, D, S) => { const Sd = S * L / D, c = Math.cosh(H / L) + Sd * Math.sinh(H / L); return (Math.cosh((H - y) / L) + Sd * Math.sinh((H - y) / L)) / c; };
  function collProb(o, d, x) {
    const s = o.s, cm = 1e-4, kt = o.kt;
    if (s.type !== 'schottky' && x < s.t0 * cm) return 0;
    if (x >= d.a && x <= d.b) {
      const W = d.b - d.a, tauE = (s.tauE || s.tau2) * 1e-9, tauH = (s.tauH || s.tau2) * 1e-9;
      const le = vd(o.mue2, d.Eavg, M.vsat_e) * tauE, lh = vd(o.muh2, d.Eavg, M.vsat_h) * tauH;
      // drift layer type n: holes go toward back (p side), electrons toward front; type p: opposite
      const frontCarrierIsE = s.type === 'schottky' ? true : o.dt === 'n'; // field drives minority electrons to the Schottky metal
      const dFront = x - d.a, dBack = d.b - x;
      const de = frontCarrierIsE ? dFront : dBack, dh = frontCarrierIsE ? dBack : dFront;
      return Math.min(1, le / W * (1 - Math.exp(-de / le)) + lh / W * (1 - Math.exp(-dh / lh)));
    }
    if (x < d.a) { // front quasi-neutral part of drift layer; minority = opposite of dt
      const mu = o.dt === 'n' ? o.muh2 : o.mue2, D = mu * kt, L = Math.sqrt(D * (s.tauQN || s.tau2) * 1e-9);
      const front = s.type === 'schottky' ? 0 : s.t0 * cm;
      return qnProb(d.a - x, d.a - front, L, D, s.Sf);
    }
    // back quasi-neutral region
    const end = s.type === 'schottky' ? s.t2 * cm : (s.t0 + s.t2 + s.t3) * cm;
    if (x > end) return 0;
    let mu, tau;
    if (s.type === 'schottky') { mu = o.mue2; tau = (s.tauQN || s.tau2); } else { mu = o.dt === 'n' ? o.mue3 : o.muh3; tau = s.tau3; }
    const D = mu * kt, L = Math.sqrt(D * tau * 1e-9);
    return qnProb(x - d.b, Math.max(1e-9, end - d.b), L, D, s.Sb);
  }
  function collectedFraction(o, gen, Vj) {
    const d = depletion(o, Vj); let g = 0, c = 0;
    for (let i = 0; i < gen.hist.length; i++) { const e = gen.hist[i]; if (!e) continue; g += e; c += e * collProb(o, d, (i + 0.5) * gen.dz_um * 1e-4); }
    return g ? c / g : 0;
  }
  // Ω·cm²: contacts + vertical undepleted layers (drift layer conductivity-modulated by excess carriers
  // Δn = G·τ under irradiation) + lateral sheet resistance of the back layer for pseudo-vertical mesas.
  function seriesR(o, Vj, Jg) {
    const s = o.s, d = depletion(o, Vj), cm = 1e-4;
    const mu2 = o.dt === 'n' ? o.mue2 : o.muh2, t2qn = s.type === 'schottky' ? Math.max(0, s.t2 * cm - d.b) : Math.max(0, s.t2 * cm - (d.x2 || 0));
    const dn = Jg && t2qn > 0 ? Jg / q / Math.max(t2qn, 1e-5) * (s.tauQN || s.tau2) * 1e-9 : 0;
    let R = 2 * M.rhoC + (s.Rx || 0) + t2qn / (q * (o.f2.c + dn) * mu2);
    if (s.type !== 'schottky') {
      const mu3 = o.dt === 'n' ? o.muh3 : o.mue3, t3qn = Math.max(1e-7, s.t3 * cm - (d.x3 || 0)), rho3 = 1 / (q * o.f3.c * mu3);
      R += t3qn * rho3;
      if (s.squares && s.area) R += rho3 / t3qn * s.squares * s.area;   // lateral path in the back layer
    }
    return R;
  }
  function darkJ(o, Vj) {
    const s = o.s, kt = o.kt, d = depletion(o, Vj), W = d.b - d.a, tau = Math.max(1e-13, (s.tauSRH || s.tau2) * 1e-9);
    let J = q * o.ni * W / (2 * tau) * (Math.exp(Vj / (2 * kt)) - 1);
    if (s.J0x) { const nx = s.nx || 2, J0T = s.J0x * Math.pow(o.T / 300, 3 / nx) * Math.exp(-o.Eg / (nx * kB) * (1 / o.T - 1 / 300)); J += J0T * (Math.exp(Vj / (nx * kt)) - 1); } // extracted from dark/forward I-V
    if (s.type === 'schottky') J += M.Arich * o.T * o.T * Math.exp(-s.phiB / kt) * (Math.exp(Vj / ((s.nTE || 1.1) * kt)) - 1);
    return J + Vj / (s.Rsh || 1e15);
  }
  // gen: {hist keV/bin per primary in the device diamond, dz_um, Edep_keV (per primary), rate primaries/s/cm2}
  function iv(o, gen, opts) {
    const s = o.s, Jg = q * gen.rate * gen.Edep_keV * 1e3 / M.pairE, n = (opts && opts.n) || 240, Vmax = o.Vbi, raw = []; let past = 0;
    for (let k = 0; k <= n; k++) {
      const Vj = Vmax * k / n, J = Jg * collectedFraction(o, gen, Vj) - darkJ(o, Vj);
      raw.push([Vj - J * seriesR(o, Vj, Jg), J]);
      if (J <= 0 && ++past > 3) break;
    }
    // terminal-voltage curve: Isc at V=0, Voc at J=0, Pmax over V>=0
    let Isc = 0, Voc = 0, Pm = 0, Vm = 0, Jm = 0; const pts = [];
    for (let i = 0; i < raw.length; i++) {
      const [V, J] = raw[i], p = raw[i - 1];
      if (p && p[0] < 0 && V >= 0) Isc = p[1] + (J - p[1]) * (0 - p[0]) / (V - p[0]);
      if (i === 0 && V >= 0) Isc = J;
      if (V >= 0) { pts.push([V, J]); if (J > 0 && V * J > Pm) { Pm = V * J; Vm = V; Jm = J; } }
      if (p && p[1] > 0 && J <= 0 && !Voc) Voc = Math.max(0, p[0] + (V - p[0]) * p[1] / (p[1] - J));
      if (i === raw.length - 1 && J > 0 && !Voc) { Voc = Math.max(0, V); o.vocCapped = true; }
    }
    const FF = Isc > 0 && Voc > 0 ? Pm / (Isc * Voc) : 0;
    const vjm = raw.reduce((a, r, i) => (r[0] === Vm ? Vmax * i / n : a), 0);
    return { pts, Isc, Voc, FF, Pm, Vm, Jm, Jg, cce: collectedFraction(o, gen, 0), cceOp: collectedFraction(o, gen, vjm),
      Vbi: o.Vbi, ni: o.ni, Rs: seriesR(o, 0, Jg), etaConv: Voc * FF / M.pairE };
  }
  const Jnet = (o, gen, Vj) => q * gen.rate * gen.Edep_keV * 1e3 / M.pairE * collectedFraction(o, gen, Vj) - darkJ(o, Vj);
  const length = s => s.type === 'schottky' ? s.t2 : s.t0 + s.t2 + s.t3;
  root.DEV = { Jnet, M, setup, depletion, collProb, collectedFraction, iv, darkJ, seriesR, length, holes, electrons, ni, q, kB };
})(typeof window !== 'undefined' ? window : globalThis);
