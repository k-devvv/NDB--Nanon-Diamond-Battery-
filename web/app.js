// Diamond battery lab — app layer. Engines: ETR (electron Monte Carlo), DEV (device physics), SIM (glue).
{
const $ = id => document.getElementById(id);
const q = 1.602176634e-19, CI = 3.7e10;
const fmt = (x, n = 1) => Number.isFinite(x) ? x.toFixed(n) : '–';
const pct = (x, n = 1) => fmt(x * 100, n) + '%';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function eng(x, unit, d = 3) { // engineering notation
  if (!Number.isFinite(x)) return '–'; const a = Math.abs(x); if (a === 0) return '0 ' + unit;
  const P = [[1e-15, 'f'], [1e-12, 'p'], [1e-9, 'n'], [1e-6, 'µ'], [1e-3, 'm'], [1, '']];
  let s = P[0]; for (const p of P) if (a >= p[0]) s = p; const v = x / s[0];
  return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(d > 2 ? 1 : 0) : v.toFixed(d > 2 ? 2 : 1)) + ' ' + s[1] + unit;
}
const wait = () => new Promise(r => setTimeout(r, 0));

// ---------------- device presets (fitted/assumed values documented in the flaws and validation tables)
const TIMO = [{ mat: 'titanium', t_um: 0.01 }, { mat: 'molybdenum', t_um: 0.01 }, { mat: 'gold', t_um: 0.012 }];
const DEVS = {
  nims: { s: { type: 'pn', dt: 'n', t0: 0.05, t2: 2.4, N2: 1e16, comp2: 0.13, comp3: 0, t3: 2.1, N3: 3e19, mue: 2000, muh: 1800, tau2: 1, tau3: 0.3, tauQN: 17.8, Sf: 1e4, Sb: 1e7, Rsh: 1e15, J0x: 9.226e-18, nx: 5, squares: 0.5, area: 4.5e-4 }, metal: TIMO, label: 'NIMS p-n' },
  pim6: { s: { type: 'schottky', t2: 6, N2: 1e11, mue: 2000, muh: 1800, tau2: 30, tauQN: 30, Sb: 1e7, Sf: 1e4, Rsh: 1e15, phiB: 2.352, nTE: 1.1 }, metal: [{ mat: 'platinum', t_um: 0.01 }], label: 'PIM 6 µm' },
  cea: { s: { type: 'schottky', t2: 15, N2: 1e11, mue: 2000, muh: 1800, tau2: 30, tauQN: 30, Sb: 1e7, Sf: 1e4, Rsh: 1e15, phiB: 2.352, nTE: 1.1 }, metal: [{ mat: 'platinum', t_um: 0.01 }], label: 'PIM membrane' },
  tisncm: { s: { type: 'schottky', t2: 15, N2: 1e16, mue: 2000, muh: 1800, tau2: 5, tauQN: 5, Sb: 1e7, Sf: 1e4, Rsh: 1e15, phiB: 1.8, nTE: 1.1 }, metal: [{ mat: 'platinum', t_um: 0.02 }], label: 'Pt Schottky' },
};
// NIMS dark current was fitted together with ideality n=5 so that Voc = 4.26 V at 15 keV, 1 nA. Changing n re-anchors J0 to the same point.
const J0C = 9.226e-18 * Math.exp(4.26 / (5 * 0.025852));
const STATIONS = [
  ['source', 'Glovebox'], ['diode', 'MPCVD reactor'], ['iv', 'Probe station'], ['ebic', 'SEM + EBIC'], ['alpha', 'Alpha chain'], ['prod', 'Production'], ['field', 'Field test'], ['valid', 'Validation']
];
const S = { station: 'source', accs: {}, acc: null, chunks: [], lastEval: 0, res: null, gen: null, cfg: null, busy: false, tracks: [] };

// ---------------- parameters
function devParams() {
  const k = $('dev').value, P = DEVS[k], s = Object.assign({}, P.s);
  s.t2 = +$('t2').value; s.N2 = Math.pow(10, +$('N2').value); s.tauQN = Math.pow(10, +$('tq').value);
  if (s.type === 'schottky') { s.tau2 = s.tauQN; s.nTE = +$('nx').value; s.phiB = +$('pb').value; } else { s.nx = +$('nx').value; s.J0x = J0C * Math.exp(-4.26 / (s.nx * 0.025852)); }
  if (s.type === 'pn') s.area = Math.pow(10, +$('area').value);
  s.Sf = Math.pow(10, +$('sf').value); s.T = +$('T').value;
  return { s, metal: P.metal, key: k };
}
function srcParams() { return { iso: $('iso').value, ts: +$('ts').value, enr: +$('enr').value / 100, geo: $('geo').value }; }
function setDevSliders(k) {
  const s = DEVS[k].s; $('t2').value = s.t2; $('N2').value = Math.log10(s.N2).toFixed(1); $('tq').value = Math.log10(s.tauQN).toFixed(2);
  $('sf').value = Math.log10(s.Sf).toFixed(1); $('nx').value = s.type === 'schottky' ? s.nTE : s.nx; if (s.phiB) $('pb').value = s.phiB;
  $('pbL').style.display = s.type === 'schottky' ? '' : 'none';
}
function labels() {
  const d = devParams().s, sp = srcParams();
  $('tsO').textContent = fmt(sp.ts) + ' µm'; $('enrO').textContent = Math.round(sp.enr * 100) + '%';
  $('t2O').textContent = fmt(d.t2) + ' µm'; $('N2O').textContent = d.N2.toExponential(0).replace('e+', '×10^') + ' cm⁻³';
  $('tqO').textContent = eng(d.tauQN * 1e-9, 's', 2); $('sfO').textContent = d.Sf.toExponential(0).replace('e+', '×10^') + ' cm/s';
  $('nxO').textContent = fmt(+$('nx').value, 1); $('pbO').textContent = fmt(+$('pb').value, 2) + ' eV'; $('TO').textContent = $('T').value + ' K';
  $('areaO').textContent = fmt(Math.pow(10, +$('area').value) * 100, 3) + ' mm²';
  $('ibO').textContent = eng(Math.pow(10, +$('ib').value), 'A', 2);
  $('dthO').textContent = $('dth').value + ' µm'; $('biasO').textContent = $('bias').value + ' V';
  $('mthO').textContent = Math.pow(10, +$('mth').value).toExponential(1) + ' cm²/V'; $('mteO').textContent = Math.pow(10, +$('mte').value).toExponential(1) + ' cm²/V';
  $('specO').textContent = fmt(+$('spec').value) + '%';
  $('faO').textContent = fmt(Math.pow(10, +$('fa').value), 1) + ' cm²'; $('fyO').textContent = $('fy').value + ' years'; $('ftO').textContent = $('ft').value + ' °C';
  $('fsfO').textContent = 'SF' + $('fsf').value; $('fovO').textContent = fmt(+$('fov').value, 1) + ' mJ'; $('d0O').textContent = fmt(Math.pow(10, +$('d0').value) - 1, 0) + ' per cm²';
  const act = SIM.activity(sp.iso, sp.ts, sp.enr);
  $('rAct').textContent = fmt(act / CI * 1e3, 1) + ' mCi/cm²';
  $('rPdec').textContent = eng(act * SIM.ISO[sp.iso].mean * 1e3 * q, 'W/cm²');
  const sp2 = devParams(), o = DEV.setup(sp2.s), dep = DEV.depletion(o, 0);
  $('rVbi').textContent = fmt(o.Vbi, 2) + ' V'; $('rW').textContent = fmt((dep.b - dep.a) * 1e4, 2) + ' µm';
}

// ---------------- live Monte Carlo
function isoConfig() {
  const sp = srcParams(), d = devParams();
  return SIM.isoCfg({ iso: sp.iso, ts: sp.ts, dev: d.s, metal: d.metal, backing: sp.geo === 'backed' ? 50 : 0, sandwich: sp.geo === 'sandwich' });
}
function accFor(cfg) {
  const key = JSON.stringify(cfg.run.layers) + cfg.iso;
  if (!S.accs[key]) { S.accs[key] = new SIM.Accum(cfg); S.accs[key].chunk = []; }
  return S.accs[key];
}
const TARGET = 30000;
function stepMC() {
  const cfg = isoConfig(), A = accFor(cfg); S.cfg = cfg; S.acc = A; S.tracks = A.paths || (A.paths = []); // paths belong to one geometry
  if (A.N < TARGET) {
    const before = A.layers ? cfg.dev.reduce((s, i) => s + A.layers[i].e, 0) : 0;
    const t0 = performance.now(), r = A.step(600, 5), dt = performance.now() - t0; S.rate = S.rate ? 0.8 * S.rate + 0.2 * (600 / dt * 1000) : 600 / dt * 1000; if (r.tracks) S.tracks = A.paths = r.tracks.concat(A.paths).slice(0, 60);
    const after = cfg.dev.reduce((s, i) => s + A.layers[i].e, 0); A.chunk.push((after - before) / 600);
    return true;
  }
  return false;
}
function genNow() {
  const sp = srcParams(), A = S.acc, cfg = S.cfg; if (!A || !A.N) return null;
  return A.gen(cfg.dev, SIM.activity(sp.iso, sp.ts, sp.enr), cfg.mirror);
}
function evaluate() {
  const g = genNow(); if (!g) return; const d = devParams(), o = DEV.setup(d.s), r = DEV.iv(o, g, { n: 160 }); S.gen = g; S.res = r; S.o = o;
  const sp = srcParams(), act = SIM.activity(sp.iso, sp.ts, sp.enr), Pdec = act * SIM.ISO[sp.iso].mean * 1e3 * q, faces = S.cfg.faces;
  const A = S.acc, ch = A.chunk, m = ch.reduce((a, b) => a + b, 0) / ch.length, sd = Math.sqrt(ch.reduce((a, b) => a + (b - m) * (b - m), 0) / Math.max(1, ch.length - 1)) / Math.sqrt(ch.length);
  const rel = m > 0 ? sd / m : 0;
  $('kC').textContent = pct(r.cceOp, 1); $('kCs').textContent = 'Short circuit ' + pct(r.cce, 1) + ' · deposited-energy statistics ±' + pct(rel, 1);
  $('kV').textContent = fmt(r.Voc, 2) + ' V'; $('kVs').textContent = 'Built-in ' + fmt(r.Vbi, 2) + ' V · ' + (d.s.type === 'pn' ? 'dark current and ideality fitted to NIMS data' : 'thermionic emission');
  $('kF').textContent = fmt(r.FF, 3); $('kFs').textContent = d.s.type === 'pn' ? 'Ideality ' + fmt(d.s.nx, 1) + ', fitted to NIMS fill factors' : 'Thermionic emission, ideality ' + fmt(d.s.nTE, 1);
  $('kP').textContent = eng(r.Pm * faces, 'W'); $('kPs').textContent = (faces === 2 ? 'Two cells, ' : 'One cell, ') + eng(r.Isc, 'A/cm²') + ' each';
  $('kE').textContent = pct(r.Pm * faces / Pdec, 2); $('kEs').textContent = 'Of ' + eng(Pdec, 'W/cm²') + ' decay power';
  $('mcN').textContent = A.N.toLocaleString() + ' electrons' + (A.N < TARGET ? ' · running at ' + fmt((S.rate || 0) / 1000, 0) + 'k electrons/s' : ' · converged ±' + pct(rel, 1) + ' · ' + fmt((S.rate || 0) / 1000, 0) + 'k electrons/s');
  budget(r, faces);
  if (S.station !== 'ebic' && S.station !== 'alpha' && !S.ivData) drawIV();
  if (S.station === 'field') runField(); else if (S.station !== 'ebic' && S.station !== 'alpha') drawDepth();
}
function budget(r, faces) {
  const A = S.acc, cfg = S.cfg, E = A.Einit, L = A.layers, src = cfg.src;
  const inSrc = L[src].e / E, dia = cfg.dev.reduce((s, i) => s + L[i].e, 0) / E;
  let metal = 0, back = 0; L.forEach((l, i) => { if (i !== src && !cfg.dev.includes(i)) { if (l.mat === 'nickel' && i < src) back += l.e / E; else metal += l.e / E; } });
  const esc = (A.escTop + A.escBot) / E, rec = dia * (1 - S.res.cceOp), el = r.Pm * faces / (SIM.activity(srcParams().iso, srcParams().ts, srcParams().enr) * SIM.ISO[srcParams().iso].mean * 1e3 * q);
  const rows = [['Absorbed inside the source', inSrc, ''], ['Absorbed in the backing foil', back, ''], ['Lost in metal contacts', metal, ''], ['Escaped the stack', esc, ''],
    ['Pairs recombined in diamond', rec, 'r'], ['Pair-creation and junction heat', Math.max(0, dia - rec - el), 'c'], ['Became electricity', el, 'e']];
  $('bud').innerHTML = rows.filter(x => x[1] > 0.0005 || x[2]).map(([n, v, c]) => `<div class="${c}"><span>${n}</span><i style="width:${Math.max(0.4, v * 100).toFixed(2)}%"></i><em>${pct(v, 1)}</em></div>`).join('');
}

// ---------------- SVG chart helper
function chart(svg, o) {
  const w = svg.clientWidth || 600, h = svg.clientHeight || 260; svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const L = 58, R = 14, T = 14, B = 38, iw = w - L - R, ih = h - T - B;
  const X = v => L + (o.xlog ? (Math.log10(v) - Math.log10(o.x0)) / (Math.log10(o.x1) - Math.log10(o.x0)) : (v - o.x0) / (o.x1 - o.x0)) * iw;
  const Y = v => T + ih - (o.ylog ? (Math.log10(Math.max(v, o.y0)) - Math.log10(o.y0)) / (Math.log10(o.y1) - Math.log10(o.y0)) : (v - o.y0) / (o.y1 - o.y0)) * ih;
  let s = '';
  (o.yt || []).forEach(v => { s += `<line x1="${L}" x2="${L + iw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${esc(o.yf(v))}</text>`; });
  (o.xt || []).forEach((v, i, a) => { s += `<text x="${X(v)}" y="${h - 14}" text-anchor="${i === 0 ? 'start' : i === a.length - 1 ? 'end' : 'middle'}" font-size="12" fill="var(--mute)">${esc(o.xf(v))}</text>`; });
  (o.bars || []).forEach(b => { s += `<rect x="${X(b.x0)}" y="${Y(b.y)}" width="${Math.max(1, X(b.x1) - X(b.x0) - 0.5)}" height="${Math.max(0, Y(o.y0) - Y(b.y))}" fill="${b.c || 'var(--ice)'}" opacity="${b.o || 0.55}"/>`; });
  (o.bands || []).forEach(b => { s += `<rect x="${X(b.x0)}" y="${T}" width="${Math.max(0, X(b.x1) - X(b.x0))}" height="${ih}" fill="var(--ice)" opacity=".08"/><line x1="${X(b.x0)}" x2="${X(b.x0)}" y1="${T}" y2="${T + ih}" stroke="var(--mute)" stroke-dasharray="4 4"/><line x1="${X(b.x1)}" x2="${X(b.x1)}" y1="${T}" y2="${T + ih}" stroke="var(--mute)" stroke-dasharray="4 4"/>`; });
  (o.lines || []).forEach(l => { if (!l.p.length) return; s += `<path d="${l.p.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${l.c}" stroke-width="${l.w || 2.2}" ${l.dash ? 'stroke-dasharray="5 4"' : ''}/>`; if (l.label) { const p = l.p[l.lx != null ? l.lx : l.p.length - 1]; s += `<text x="${Math.min(X(p[0]) + 6, L + iw - 4)}" y="${Y(p[1]) - 7}" text-anchor="${X(p[0]) > L + iw * 0.7 ? 'end' : 'start'}" font-size="12" font-weight="600" fill="${l.c}">${esc(l.label)}</text>`; } });
  (o.dots || []).forEach(d => { d.p.forEach(p => { s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${d.r || 3.2}" fill="${d.c}" stroke="${d.stroke || 'none'}"/>`; }); if (d.label && d.p.length) { const p = d.p[d.p.length - 1]; s += `<text x="${X(p[0]) - 6}" y="${Y(p[1]) + 18}" text-anchor="end" font-size="12" font-weight="600" fill="${d.c}">${esc(d.label)}</text>`; } });
  s += `<line x1="${L}" x2="${L + iw}" y1="${T + ih}" y2="${T + ih}" stroke="var(--mute)" opacity=".5"/>`;
  if (o.xl) s += `<text x="${L + iw / 2}" y="${h - 1}" text-anchor="middle" font-size="12" fill="var(--mute)">${esc(o.xl)}</text>`;
  svg.innerHTML = s;
}
const ticks = (a, b, n = 4) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

const IV0 = { h: $('ivH').textContent, n: $('ivN').textContent };
function clearIV() { // a finished sweep describes one cell and one instrument: drop its dots, heading and readouts together
  if (!S.ivData) return; S.ivData = null; $('ivH').textContent = IV0.h; $('ivN').textContent = IV0.n; ['mIsc', 'mVoc', 'mFF', 'mT'].forEach(id => { $(id).textContent = '–'; });
}
function drawIV() {
  const r = S.res; if (!r) return; const svg = $('ivc'), area = Math.pow(10, +$('area').value);
  const pts = r.pts.map(p => [p[0], p[1] * area]), Im = Math.max(...pts.map(p => p[1]), 1e-30), Vx = Math.max(r.Voc * 1.08, 0.5);
  const dots = S.ivData ? [{ p: S.ivData.pts, c: 'var(--acc)', r: 3 }] : [];
  chart(svg, { x0: 0, x1: Vx, y0: 0, y1: Im * 1.15, xt: ticks(0, Vx), xf: v => fmt(v, 1) + ' V', yt: ticks(0, Im * 1.15, 3), yf: v => eng(v, 'A', 2),
    lines: [{ p: pts, c: 'var(--ice)', label: 'model' }, { p: [[r.Vm, 0], [r.Vm, r.Jm * area]], c: 'var(--mute)', w: 1, dash: true }], dots, xl: 'Voltage across one cell of ' + fmt(area * 100, 3) + ' mm²' });
}
function drawDepth() {
  const g = S.gen, o = S.o; if (!g || !o) return; const svg = $('sxc'), r = S.res, d = DEV.depletion(o, Math.max(0, r.Vm));
  const len = DEV.length(o.s), nb = g.hist.length, dz = g.dz_um, mx = Math.max(...g.hist) || 1, bars = [];
  for (let i = 0; i < nb; i++) { const x0 = i * dz; if (x0 > len) break; bars.push({ x0, x1: x0 + dz, y: g.hist[i] / mx }); }
  const cp = []; for (let i = 0; i <= 200; i++) { const x = len * i / 200; cp.push([x, DEV.collProb(o, d, x * 1e-4)]); }
  $('sxH').textContent = 'Collection by depth'; $('sxN').textContent = 'Bars: where electron-hole pairs are made. Line: chance each pair is collected at the maximum-power voltage. Shaded: depleted region.';
  chart(svg, { x0: 0, x1: len, y0: 0, y1: 1.05, xt: ticks(0, len), xf: v => fmt(v, len < 10 ? 1 : 0) + ' µm', yt: [0, 0.5, 1], yf: v => (v * 100) + '%', bars, bands: [{ x0: d.a * 1e4, x1: Math.min(len, d.b * 1e4) }], lines: [{ p: cp, c: 'var(--acc)', label: 'collection chance', lx: 120 }], xl: 'Depth below the contact' });
}

// ---------------- instruments
function smuMeasure(I, kind, rnd) { // returns measured current, range used
  const ranges = kind === 'b2987' ? [2e-12, 2e-11, 2e-10, 2e-9, 2e-8, 2e-7, 2e-6, 2e-5] : [1e-12, 1e-11, 1e-10, 1e-9, 1e-8, 1e-7, 1e-6, 1e-5];
  const rg = ranges.find(x => x >= Math.abs(I) * 1.05) || ranges[ranges.length - 1];
  let off, gain, noise;
  if (kind === 'b2987') { off = 3e-15; gain = rg <= 2e-12 ? 0.01 : 0.005; noise = 1.4e-16 * Math.max(1, rg / 2e-12); }
  else { const t = { 1e-12: [10e-15, 0.01], 1e-11: [15e-15, 0.005], 1e-10: [30e-15, 0.001] }[rg] || [rg * 3e-4, 0.001]; off = t[0]; gain = t[1]; noise = 0.002 * rg / 6; }
  const gn = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  return { I: I * (1 + S.gainErr * gain) + S.offErr * off + noise * gn(), rg };
}
async function runIV() {
  if (!S.res) return; busy(true, 'Sweeping…'); const area = Math.pow(10, +$('area').value), kind = $('smu').value, rnd = ETR.mulberry32(Date.now() & 0xffff);
  S.gainErr = 2 * rnd() - 1; S.offErr = 2 * rnd() - 1;
  const r = S.res, o = S.o, g = S.gen, Vx = r.Voc * 1.06, n = 40, pts = []; let time = 0;
  for (let i = 0; i <= n; i++) {
    const V = Vx * i / n; // invert model curve: find J at terminal V
    let J = 0; for (let k = 1; k < r.pts.length; k++) if (r.pts[k][0] >= V) { const a = r.pts[k - 1], b = r.pts[k]; J = a[1] + (b[1] - a[1]) * (V - a[0]) / ((b[0] - a[0]) || 1); break; }
    if (V > r.pts[r.pts.length - 1][0]) J = DEV.Jnet(o, g, V); const m = smuMeasure(J * area, kind, rnd); pts.push([V, m.I]);
    time += kind === 'b2987' ? (m.rg <= 2e-12 ? 16 : m.rg <= 2e-11 ? 1.4 : 0.2) : (m.rg <= 1e-11 ? 10 : m.rg <= 1e-10 ? 2 : 0.2);
    if (i % 4 === 0) { S.ivData = { pts: pts.slice() }; drawIV(); await wait(); }
  }
  S.ivData = { pts };
  // extract like a lab would: Isc at V=0, Voc by interpolation, Pmax from data
  const Isc = pts[0][1]; let Voc = NaN; for (let i = 1; i < pts.length; i++) if (pts[i - 1][1] > 0 && pts[i][1] <= 0) { Voc = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * pts[i - 1][1] / (pts[i - 1][1] - pts[i][1]); break; }
  const Pm = Math.max(...pts.map(p => p[0] * p[1])), FF = Pm / (Isc * Voc);
  $('mIsc').textContent = eng(Isc, 'A'); $('mVoc').textContent = fmt(Voc, 2) + ' V'; $('mFF').textContent = fmt(FF, 3); $('mT').textContent = time < 120 ? fmt(time, 0) + ' s' : fmt(time / 60, 1) + ' min';
  $('ivH').textContent = 'I-V on the ' + (kind === 'b2987' ? 'B2987B' : '4200A-SCS') + ': Isc ' + eng(Isc, 'A');
  $('ivN').textContent = `Line: device model. Dots: instrument readings with ${kind === 'b2987' ? '±3 fA offset and 0.14 fA rms noise on the 2 pA range' : '10–30 fA offset, 0.1–1% gain error and noise of 0.2% of range peak-to-peak'}. Error in the extracted fill factor: ${pct(Math.abs(FF / r.FF - 1), 1)}.`;
  drawIV(); busy(false, `Sweep done in ${$('mT').textContent} of instrument time (settling-limited).`);
}
async function runEBIC() {
  busy(true, 'E-beam sweep…'); const d = devParams(), o = DEV.setup(d.s), Ib = Math.pow(10, +$('ib').value), area = d.s.area || 4.5e-4;
  const Es = [2, 4, 5, 7, 10, 12.5, 15, 17.5, 20, 25, 30], Q = [], P = [];
  for (const E of Es) {
    $('status').textContent = `Beam at ${E} keV…`; await wait();
    const c = SIM.beamCfg(E, d.s, d.metal, 30), A = new SIM.Accum(c); A.step(5000); const eta = A.nBack / A.N;
    const g = A.gen([c.dev], Ib / q / area), r = DEV.iv(o, g, { n: 120 });
    Q.push([E, g.Edep_keV * DEV.collectedFraction(o, g, 0) / (E * (1 - eta))]); P.push([E, r.Pm / (Ib / area * E * 1e3)]);
  }
  const ref = d.key === 'nims' ? [[5, 0.25], [10, 0.73], [15, 0.95], [20, 0.93]] : [];
  const refP = d.key === 'nims' ? [[5, 0.058], [10, 0.19], [15, 0.24], [20, 0.23]] : [];
  $('sxH').textContent = 'EBIC: collection and output vs beam energy';
  $('sxN').textContent = 'Lines: simulation. Dots: Shimaoka et al. 2020 (NIMS diode only). Collection is normalised as in the paper, to energy entering after backscatter.';
  chart($('sxc'), { x0: 0, x1: 30, y0: 0, y1: 1.05, xt: [0, 10, 20, 30], xf: v => v + ' keV', yt: [0, 0.5, 1], yf: v => v * 100 + '%',
    lines: [{ p: Q, c: 'var(--ice)', label: 'collection' }, { p: P, c: 'var(--acc)', label: 'output ÷ beam power', lx: 6 }],
    dots: [{ p: ref, c: 'var(--ice)', stroke: 'var(--ink)', r: 4.5 }, { p: refP, c: 'var(--acc)', stroke: 'var(--ink)', r: 4.5 }], xl: 'Beam energy' });
  busy(false, `EBIC sweep done at ${eng(Ib, 'A')}. EBIC amplifier floor 15 fA; signal here ≈ ${eng(Ib * 1300, 'A')}.`);
}
function alphaDet() {
  const th = +$('dth').value, mth = Math.pow(10, +$('mth').value), mte = Math.pow(10, +$('mte').value);
  return { type: 'schottky', T: 300, t2: th, N2: 1e11, mue: 2000, muh: 1800, tauE: mte / 2000 * 1e9, tauH: mth / 1800 * 1e9, tau2: 10, tauQN: 10, Sb: 1e7, Sf: 1e4, Rsh: 1e15, phiB: 2.0, nTE: 1.1 };
}
function alphaGen(th) { // Bragg–Kleeman (R ∝ E^1.75) depth profile; range ≈12.5 µm (approximate, SRIM-like)
  const R = 12.5, nb = 400, dz = th / nb, h = new Float64Array(nb), E0 = 5486;
  for (let i = 0; i < nb; i++) { const x0 = i * dz, x1 = x0 + dz; const e = x => x >= R ? 0 : E0 * Math.pow((R - x) / R, 1 / 1.75); h[i] = e(x0) - e(x1); }
  return { hist: h, dz_um: dz, Edep_keV: E0, rate: 1 };
}
function alphaCCE(bias) { const s = alphaDet(), o = DEV.setup(s), g = alphaGen(s.t2); return DEV.collectedFraction(o, g, -bias); }
async function runAlpha() {
  busy(true, 'Acquiring…'); await wait();
  const bias = +$('bias').value, c = alphaCCE(bias), pairs = 5486e3 / 13, enc = 200 + 4 * (5.7 * 8.854e-14 * 0.1 / (+$('dth').value * 1e-4) * 1e12);
  const rnd = ETR.mulberry32(42), N = 3000, ch = 512, lo = Math.max(0, Math.min(0.6, c - 0.1)), bins = new Array(ch).fill(0);
  const gn = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
  for (let i = 0; i < N; i++) { const E = rnd() < 0.85 ? 5486 : 5443; const v = (E / 5486) * c + gn() * enc / pairs + (rnd() < 0.03 ? -rnd() * 0.02 : 0); const k = Math.floor((v - lo) / (1.02 - lo) * ch); if (k >= 0 && k < ch) bins[k]++; }
  const mx = Math.max(1, ...bins), bw = (1.02 - lo) / ch, bars = bins.map((v, i) => ({ x0: lo + i * bw, x1: lo + (i + 1) * bw, y: v / mx, c: 'var(--acc)', o: 0.85 }));
  $('sxH').textContent = 'Am-241 pulse-height spectrum: CCE ' + pct(c, 1);
  $('sxN').textContent = `Peak position ÷ ${Math.round(pairs).toLocaleString()} pairs gives the collection efficiency. CR-110 noise ≈ ${Math.round(enc)} e⁻ rms; the 5.443 MeV line sits 0.8% below the main peak.`;
  chart($('sxc'), { x0: Math.max(lo, c - 0.08), x1: Math.min(1.02, c + 0.04), y0: 0, y1: 1.05, xt: ticks(Math.max(lo, c - 0.08), Math.min(1.02, c + 0.04), 3), xf: v => pct(v, 1), yt: [0, 0.5, 1], yf: v => v ? (v * 100).toFixed(0) + '%' : '0', bars, xl: 'Collected charge ÷ charge created' });
  busy(false, `Spectrum acquired: ${N.toLocaleString()} alphas.`);
}
async function runHecht() {
  busy(true, 'Bias scan…'); await wait(); const pts = []; for (let b = 2; b <= 500; b += b < 40 ? 2 : 10) pts.push([b, alphaCCE(b)]);
  $('sxH').textContent = 'Hecht curve: collection vs bias';
  $('sxN').textContent = 'Fitting this curve with the Hecht equation is how labs extract µτ; the plateau height shows trapping.';
  chart($('sxc'), { x0: 0, x1: 500, y0: Math.min(...pts.map(p => p[1])) * 0.98, y1: 1.005, xt: [0, 100, 200, 300, 400, 500], xf: v => v + ' V', yt: ticks(Math.min(...pts.map(p => p[1])) * 0.98, 1, 3), yf: v => pct(v, 1), lines: [{ p: pts, c: 'var(--acc)' }], xl: 'Bias voltage' });
  busy(false, 'Bias scan done.');
}
function gn(rnd) { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
async function runBatch() {
  if (!S.gen) return; busy(true, 'Testing 500 cells…'); await wait();
  const d = devParams(), base = DEV.iv(DEV.setup(d.s), S.gen, { n: 90 }), spec = +$('spec').value / 100, D0 = Math.pow(10, +$('d0').value) - 1, area = Math.pow(10, +$('area').value);
  const rnd = ETR.mulberry32(77 + (S.batchN = (S.batchN || 0) + 1)), out = []; let pass = 0;
  for (let i = 0; i < 500; i++) {
    if (i % 50 === 0) { $('status').textContent = `Cell ${i} of 500…`; await wait(); }
    const s = Object.assign({}, d.s);
    s.tauQN *= Math.exp(0.5 * gn(rnd)); s.Sf *= Math.exp(0.69 * gn(rnd)); s.t2 *= 1 + 0.08 * gn(rnd); s.N2 *= Math.exp(0.18 * gn(rnd));
    if (s.J0x) s.J0x *= Math.exp(1.1 * gn(rnd)); if (s.phiB) s.phiB += 0.05 * gn(rnd); if (s.tau2) s.tau2 *= Math.exp(0.5 * gn(rnd));
    if (rnd() < 1 - Math.exp(-D0 * area)) s.Rsh = 1e3 + rnd() * 1e5; // killer defect: shunt
    const r = DEV.iv(DEV.setup(s), S.gen, { n: 90 }), rel = r.Pm / base.Pm, ok = r.cceOp >= spec && rel >= 0.9;
    if (ok) pass++; out.push(rel);
  }
  const y = pass / 500, nb = 30, bins = new Array(nb).fill(0); out.forEach(v => bins[Math.max(0, Math.min(nb - 1, Math.floor(v / 1.2 * nb)))]++);
  const mx = Math.max(...bins);
  $('pdH').textContent = pct(y, 1) + ' of 500 cells pass';
  $('pdN').textContent = `Power of each cell relative to nominal. Pass: collection ≥ ${fmt(spec * 100)}% at maximum power and power ≥ 90% of nominal. Killer defects at ${fmt(D0, 0)} per cm² on ${fmt(area * 100, 3)} mm² cells.`;
  chart($('pdc'), { x0: 0, x1: 1.2, y0: 0, y1: 1.05, xt: [0, 0.3, 0.6, 0.9, 1.2], xf: v => pct(v, 0), yt: [0, 0.5, 1], yf: v => v ? (v * mx).toFixed(0) : '0', bars: bins.map((v, i) => ({ x0: i / nb * 1.2, x1: (i + 1) / nb * 1.2, y: v / mx, c: (i + 0.5) / nb * 1.2 >= 0.9 ? 'var(--ice)' : 'var(--acc)', o: 0.85 })), xl: 'Cell power ÷ nominal' });
  busy(false, `Batch done: ${pct(y, 1)} yield.`);
}
async function runAge() {
  if (!S.gen) return; busy(true, 'Ageing…'); await wait();
  const d = devParams(), sp = srcParams(), half = SIM.ISO[sp.iso].half, pts = [];
  for (let y = 0; y <= 100; y += 2.5) { const g = Object.assign({}, S.gen, { rate: S.gen.rate * Math.pow(2, -y / half) }); pts.push([y, DEV.iv(DEV.setup(d.s), g, { n: 90 }).Pm]); }
  const P0 = pts[0][1], rel = pts.map(p => [p[0], p[1] / P0]);
  $('pdH').textContent = 'After 100 years: ' + pct(rel.at(-1)[1], 0) + ' of day-one power';
  $('pdN').textContent = `Isotope decay (half-life ${half.toLocaleString()} years) with the voltage falling as current drops. ${sp.iso === 'ni63' ? 'Ni-63 betas (max 67 keV) are below the 145 keV needed to displace carbon atoms, so no radiation damage is added.' : 'A tiny share of C-14 betas exceed the 145 keV damage threshold, and each C-14 decay turns a carbon atom into nitrogen; neither is modelled.'}`;
  chart($('pdc'), { x0: 0, x1: 100, y0: 0, y1: 1.05, xt: [0, 25, 50, 75, 100], xf: v => v + ' yr', yt: [0, 0.5, 1], yf: v => v * 100 + '%', lines: [{ p: rel, c: 'var(--acc)', label: pct(rel.at(-1)[1], 0) + ' at 100 years' }], xl: 'Years' });
  busy(false, 'Ageing done.');
}

// ---------------- validation
const VROWS = [];
function vrow(exp, qty, pub, sim, role, fmtf, url, pubTxt) { VROWS.push({ exp, qty, pub, sim, role, fmtf, url, pubTxt }); } // pubTxt: published value that is a bound, not a number
const IND = 'Independent prediction';
const halfPowerT = SIM.halfPowerT;
function renderV() {
  $('vt').innerHTML = VROWS.map(r => {
    const e = Number.isFinite(r.pub) && Number.isFinite(r.sim) && r.pub !== 0 ? (r.sim / r.pub - 1) : NaN, ae = Math.abs(e);
    const cls = !Number.isFinite(e) ? '' : ae <= 0.05 ? 'good' : ae <= 0.15 ? 'fair' : 'bad', f = r.fmtf || (v => fmt(v, 2));
    return `<tr><td><a href="${esc(r.url)}">${esc(r.exp)}</a></td><td>${esc(r.qty)}</td><td>${esc(r.pubTxt || f(r.pub))}</td><td>${esc(Number.isFinite(r.sim) ? f(r.sim) : '–')}</td><td class="${cls}">${Number.isFinite(e) ? (e >= 0 ? '+' : '') + pct(e, 1) : '–'}</td><td>${esc(r.role)}</td></tr>`;
  }).join('');
  const ind = VROWS.filter(r => r.role.startsWith(IND) && Number.isFinite(r.sim / r.pub)), ok = ind.filter(r => Math.abs(r.sim / r.pub - 1) <= 0.1).length;
  if (ind.length) $('vH').textContent = `${ok} of ${ind.length} independent predictions land within 10% of published measurements`;
}
async function runValidation() {
  busy(true, 'Validation: transport…'); VROWS.length = 0;
  const U = { joy: 'https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc', neu: 'https://www.ge.infn.it/geant4/temp/mincheol/neubert_1980.pdf', est: 'https://atom.kaeri.re.kr/cgi-bin/w3estar?m=6', shim: 'https://hal.science/hal-04094877v1/document', shim24: 'https://ui.adsabs.harvard.edu/abs/2024IEDL...45...96S/abstract', del: 'https://www.osti.gov/biblio/22590816', bor: 'https://onlinelibrary.wiley.com/doi/abs/10.1002/pssa.201532214' };
  const P = v => pct(v, 1), bs = {};
  for (const [m, E] of [['diamond', 20], ['nickel', 20]]) { await wait(); bs[m + E] = ETR.run({ layers: [{ mat: m, t_um: m === 'nickel' ? 20 : 40 }], beam: { E_keV: E, normal: true }, N: 20000, seed: 5 }).backscatterCoeff; }
  vrow('Joy database, carbon (3 measured sets)', 'Backscatter at 20 keV', 0.057, bs.diamond20, IND + ' (transport)', P, U.joy);
  vrow('Neubert 1980, carbon', 'Backscatter at 20 keV', 0.064, bs.diamond20, IND + ' (transport)', P, U.neu);
  vrow('Neubert 1980, carbon', 'Backscatter at 50 keV', 0.055, ETR.run({ layers: [{ mat: 'diamond', t_um: 60 }], beam: { E_keV: 50, normal: true }, N: 20000, seed: 6 }).backscatterCoeff, IND + ' (transport)', P, U.neu);
  vrow('Joy database, nickel (2 measured sets)', 'Backscatter at 20 keV', 0.30, bs.nickel20, IND + ' (transport)', P, U.joy);
  vrow('NIST ESTAR', 'CSDA range in diamond, 20 keV', 2.75, ETR.csdaRange('diamond', 20), 'Consistency check (same stopping-power formula)', v => fmt(v, 2) + ' µm', U.est);
  renderV(); $('status').textContent = 'Validation: NIMS diode under the SEM beam…'; await wait();
  const N = DEVS.nims, area = N.s.area, Ib = 1e-9, o = DEV.setup(N.s), Qm = { 5: 0.25, 10: 0.73, 15: 0.95, 20: 0.93 }, Vm = { 5: 4.17, 10: 4.23, 15: 4.26, 20: 4.26 }, Fm = { 10: 0.864, 15: 0.848, 20: 0.824 }, Pm = { 10: 0.19, 20: 0.23 };
  const gens = {};
  for (const E of [5, 10, 15, 20]) { await wait(); const c = SIM.beamCfg(E, N.s, N.metal, 20), A = new SIM.Accum(c); A.step(8000); gens[E] = { g: A.gen([c.dev], Ib / q / area), eta: A.nBack / A.N }; }
  for (const E of [5, 10, 15, 20]) { const { g, eta } = gens[E]; vrow('Shimaoka 2020, NIMS p-n', `Collection at ${E} keV`, Qm[E], g.Edep_keV * DEV.collectedFraction(o, g, 0) / (E * (1 - eta)), 'Fitted (lifetime, interface velocity, electrode)', P, U.shim); }
  for (const E of [10, 15, 20]) vrow('Shimaoka 2020, NIMS p-n', `Fill factor at ${E} keV`, Fm[E], DEV.iv(o, gens[E].g).FF, 'Fitted (ideality 5 and dark current)', v => fmt(v, 3), U.shim);
  for (const E of [5, 10, 20]) vrow('Shimaoka 2020, NIMS p-n', `Voc at ${E} keV`, Vm[E], DEV.iv(o, gens[E].g).Voc, 'Weak check (measured Voc barely changes)', v => fmt(v, 2) + ' V', U.shim);
  for (const E of [10, 20]) { const r = DEV.iv(o, gens[E].g); vrow('Shimaoka 2020, NIMS p-n', `Output ÷ beam power at ${E} keV`, Pm[E], r.Pm / (Ib / area * E * 1e3), 'Consistency check (product of fitted values)', P, U.shim); }
  { const Tc = halfPowerT(N.s, gens[15].g); vrow('Shimaoka 2024, NIMS p-n', 'Temperature where efficiency halves', 100, Tc, IND + ' (dopant freeze-out)', v => Number.isFinite(v) ? '≈' + Math.round(v) + ' K' : '–', U.shim24, 'below 100 K'); }
  renderV(); $('status').textContent = 'Validation: CEA and TISNCM cells…'; await wait();
  { const C = DEVS.cea, c = SIM.beamCfg(20, C.s, C.metal, 5), A = new SIM.Accum(c); A.step(15000); const eta = A.nBack / A.N, g = A.gen([c.dev], 5.19e-9 / q / 0.01), r = DEV.iv(DEV.setup(C.s), g);
    vrow('Delfaure 2016, CEA PIM', 'Short-circuit current, 20 keV, 5.19 nA', 7.12e-6, r.Isc * 0.01, IND + ' (Pt 10 nm assumed)', v => eng(v, 'A'), U.del);
    vrow('Delfaure 2016, CEA PIM', 'Charge collection (pairs collected ÷ pairs made)', 0.98, r.cce, IND, P, U.del);
    vrow('Delfaure 2016, CEA PIM', 'Fill factor', 0.80, r.FF, IND + ' (barrier fitted to Voc, area assumed 1 mm²)', v => fmt(v, 3), U.del); }
  { await wait(); const B = DEVS.tisncm, sB = Object.assign({}, B.s, { t2: 60 }), act = 5 * CI * 1e-3, cfg = SIM.isoCfg({ iso: 'ni63', ts: 2, dev: sB, metal: B.metal, backing: 50, sandwich: false }), A = new SIM.Accum(cfg); A.step(20000);
    const g = A.gen(cfg.dev, act), r = DEV.iv(DEV.setup(sB), g); vrow('Bormashov 2015, TISNCM', 'Power at 5 mCi/cm² Ni-63', 3e-9, r.Pm, 'Not independent (barrier and doping chosen against this point)', v => eng(v, 'W/cm²'), U.bor); }
  renderV(); busy(false, 'Validation complete.');
}

// ---------------- field test (real parts)
function fieldCell() {
  const d = devParams(), Tc = +$('ft').value, s = Object.assign({}, d.s, { T: Tc + 273.15 }), r = DEV.iv(DEV.setup(s), S.gen, { n: 160 }), f = S.cfg.faces;
  return { P: r.Pm * f, Vm: r.Vm, Im: r.Jm * f };
}
function runField() {
  if (!S.gen) return; const sp = srcParams(), half = SIM.ISO[sp.iso].half, cell = fieldCell(), area = Math.pow(10, +$('fa').value);
  const opt = { area, years: +$('fy').value, half, T: +$('ft').value, sf: +$('fsf').value, payload: 12, overhead_mJ: +$('fov').value };
  const e = SCN.evaluate(cell, opt), P = SCN.PARTS;
  $('fC').textContent = e.clock.ok ? 'Runs (' + fmt(e.clock.margin, 1) + '× margin)' : 'Needs ' + fmt(e.clock.areaNeeded, 2) + ' cm²';
  $('fS').textContent = e.standard.ok ? 'Runs' : 'Needs ' + fmt(e.standard.areaNeeded, 0) + ' cm²';
  $('fG').textContent = e.gated.avail > 0 ? fmt(e.gated.perDay, e.gated.perDay < 10 ? 1 : 0) + ' messages/day' : 'Standby exceeds supply';
  $('fK').textContent = fmt(e.gated.capF * 1e3, 1) + ' mF';
  const warn = [];
  if (!e.clock.voltOK) warn.push(`Cell voltage ${fmt(cell.Vm, 2)} V is outside the clock's 1.1–5.5 V range.`);
  if (!e.gated.storeTempOK) warn.push('The thin-film battery is rated −20 to +70 °C; at this temperature it needs a different storage part.');
  if (!e.gated.pulseOK) warn.push(`The radio's ${fmt(P.radio.Itx * 1e3, 0)} mA transmit burst is far above the thin-film battery's 300 µA pulse limit, so a ${fmt(e.gated.capF * 1e3, 1)} mF low-leakage capacitor must carry each message.`);
  if (!e.standard.coldVoltOK) warn.push('Cell voltage is below the harvester chip’s 0.6 V cold-start threshold.');
  else if (!e.standard.coldStartOK) warn.push(`The harvester chip also needs about 15 µW to start from empty, or ≈${fmt(e.standard.coldAreaNeeded, 0)} cm² of cell, so its storage must be charged beforehand.`);
  $('fW').textContent = warn.join(' ');
  const pts = []; for (let i = 0; i <= 60; i++) { const a = Math.pow(10, -0.3 + 2 * i / 60), x = SCN.evaluate(cell, Object.assign({}, opt, { area: a })); pts.push([a, Math.max(x.gated.perDay, 0.001)]); }
  const cur = [[area, Math.max(e.gated.perDay, 0.001)]], ymax = Math.max(1, ...pts.map(p => p[1])) * 1.3;
  $('sxH').textContent = e.gated.avail > 0 ? `${fmt(area, 1)} cm² sends ${fmt(e.gated.perDay, 1)} LoRa messages a day` : `${fmt(area, 1)} cm² cannot cover standby power`;
  $('sxN').textContent = `Year ${opt.years}, ${opt.T} °C, SF${opt.sf}: ${fmt(e.gated.air * 1e3, 0)} ms on air per 12-byte message. Standby ${fmt(e.gated.standby * 1e9, 0)} nW (clock 135 nW + gated path + battery self-discharge). The clock alone needs ${fmt(e.clock.areaNeeded, 2)} cm²; a BQ25570 needs ${fmt(e.standard.areaNeeded, 0)} cm² just for its 488 nA quiescent draw.`;
  chart($('sxc'), { x0: 0.5, x1: 50, xlog: true, y0: 0.001, y1: ymax, ylog: true, xt: [0.5, 1, 5, 10, 50], xf: v => v + ' cm²', yt: [0.01, 0.1, 1, 10, 100].filter(v => v < ymax), yf: v => String(v), lines: [{ p: pts, c: 'var(--acc)', label: 'messages per day' }], dots: [{ p: cur, c: 'var(--ice)', stroke: 'var(--ink)', r: 5 }], xl: 'Source area (both faces used)' });
}

// ---------------- static tables
const FLAWS = [
  ['Electrons travelled in straight lines with a 0.62 depth factor and a 1.6× nickel range stretch', 'Single-scattering Monte Carlo (Browning Mott-fitted elastic, Joy–Luo/ICRU-37 stopping); backscatter within a few % of Joy’s database for carbon and nickel, 13–15% under Neubert’s carbon values', 'Fixed'],
  ['Surface loss was a made-up exponential depth', 'Analytic minority-carrier collection with a measurable interface recombination velocity, fitted to the NIMS beam-energy data', 'Fixed'],
  ['Voltage forced to 95% of built-in voltage', 'Built-in voltage from Fermi levels with incomplete ionisation; dark current from SRH, thermionic emission and a dark current and ideality fitted to measured voltage and fill factor', 'Fixed'],
  ['Schottky cells sent holes to the metal (round 2)', 'Electrons, the minority carriers in p-type diamond, now drift to the Schottky metal', 'Fixed'],
  ['Ideality slider changed fill factor without moving the dark current (round 2)', 'Changing ideality re-anchors the dark current to the measured 4.26 V point', 'Fixed'],
  ['Arbitrary 2% compensation in the p+ layer (round 2)', 'Removed; it had forced fill-factor loss into series resistance', 'Fixed'],
  ['“Fully depleted” membrane was not depleted (round 2)', 'Intrinsic-grade doping (1e11 cm⁻³) so the membrane is depleted to its back face, as CEA reports', 'Fixed'],
  ['Validation headline counted fitted and built-in rows as predictions (round 2)', 'Each row now says fitted, weak check, consistency check or independent prediction; the headline counts only independent ones', 'Fixed'],
  ['No temperature physics', 'Band gap, densities of states, dopant freeze-out, mobility and series resistance vary with temperature', 'Fixed; collapse near 145 K vs below 100 K measured (no hopping conduction)'],
  ['Source set by a purity slider; Ni-63 activity 7% low', 'Areal activity in mCi/cm² from thickness and enrichment at nickel’s atom density', 'Fixed'],
  ['No instruments or validation', 'Virtual 4200A-SCS, B2987B, SEM-EBIC and alpha chain with datasheet limits; live comparison with published cells', 'Fixed'],
  ['p-n vs membrane ranking', 'Depends on whether the NIMS fill-factor loss is ideality or series resistance: 2.6–3.3% vs about 4% total efficiency. Needs the diode’s dark I-V, which no paper publishes', 'Open'],
  ['Ni-63 emission reference was a simulation, not a measurement', 'No measured emission-vs-thickness data found. Transport gives about 1.7 µW/cm² per face at saturation; two published simulations give 3.2–3.3, above even the 2.5 found here with no scattering', 'Open'],
];
const INSTR = [
  ['Glovebox', 'MBRAUN LABmaster pro + Hidex 300 SL LSC', '<1 ppm O₂/H₂O; NIST SRM 4226d Ni-63 standard ±0.84%', 'Activity uncertainty flows straight into efficiency', 'https://www.hidex.com/material/hidex-wipe-testing'],
  ['MPCVD reactor', 'Seki Diamond SDS6K', '6 kW, 2.45 GHz, 10–220 Torr', 'Background nitrogen sets compensation and lifetime', 'https://cornestech.co.jp/wp-content/uploads/2025/07/SDS6K_catalogue.pdf'],
  ['Probe station', 'Lake Shore CRX-VF', '10–420 K, ±10 mK, >100 GΩ isolation', 'Unguarded leakage up to 10 pA per volt', 'https://www.lakeshore.com/products/categories/specification/material-characterization-products/cryogenic-probe-stations/model-crx-vf-cryogenic-probe-station'],
  ['Probe station', 'Keithley 4200A-SCS + 4200-PA', '1 pA range ±(1% + 10 fA); 0.2% of range noise; τ = RC settling', 'Isc of sub-mm² mesas sits at the floor', 'https://www.nanofab.utah.edu/wp-content/uploads/2022/12/4200-SCS-TechDataSht_RevM.pdf.pdf'],
  ['Probe station', 'Keysight B2987B', '2 pA range, 0.14 fA rms, 16 s settling (A-series datasheet)', 'Lowest floor; slow sweeps', 'https://www.keysight.com/jp/ja/assets/3120-1574/data-sheets/B2980B-Series-Femto-Picoammeter-and-Electrometer-High-Resistance-Meter.pdf'],
  ['SEM + EBIC', 'ZEISS GeminiSEM 450 + Kleindiek EBIC', '0.02–30 kV, 3 pA–40 nA; amplifier floor 15 fA', 'Mono-energetic beam ≠ isotope spectrum; Faraday-cup accuracy', 'https://www.kleindiek.com/products/add-on-tools/ebic-analog'],
  ['Alpha chain', 'ORTEC AM-1 Am-241, Cremat CR-110, ORTEC 672, EASY-MCA-8k', 'CR-110: 200 e⁻ + 4 e⁻/pF; MCA INL ≤0.025%', 'Peak width and channel size limit CCE precision to ~0.1%', 'https://iris.wiki.triumf.ca/w/images/4/47/CR-110.pdf'],
  ['Field test', 'Micro Crystal RV-3028-C7 real-time clock', '45 nA at 3 V, 1.1–5.5 V, −40 to +85 °C', 'Smallest continuous load the cell must carry', 'https://www.microcrystal.com/en/products/real-time-clock-rtc-modules/rv-3028-c7/'],
  ['Field test', 'Semtech SX1276 LoRa transceiver', 'Sleep 0.2 µA; ≈28 mA transmit at +13 dBm', 'Sleep alone exceeds the cell’s output, so the radio must be fully power-gated', 'https://www.semtech.com/products/wireless-rf/lora-transceivers/SX1276'],
  ['Field test', 'TI BQ25570 harvester power manager', '488 nA quiescent; cold start needs 0.6 V and 15 µW', 'Needs ≈55–57 cm² of cell just to stay awake, and hundreds more to start from empty', 'https://www.ti.com/product/BQ25570'],
  ['Field test', 'Cymbet EnerChip CBC050 thin-film battery', '50 µAh at 3.8 V; ≈4%/year self-discharge; 300 µA pulse limit; −20 to +70 °C', 'Cannot supply radio bursts; a capacitor must', 'https://docs.rs-online.com/b286/0900766b810d31ce.pdf'],
  ['Production', 'HORIBA LabRAM HR Evolution', 'Raman/PL mapping, sub-µm confocal', 'Only an indirect proxy for electrical quality', 'https://www.horiba.com/fileadmin/uploads/Scientific/Documents/Raman/labrambro.pdf'],
];
$('flawT').innerHTML = FLAWS.map(f => `<tr><td>${esc(f[0])}</td><td>${esc(f[1])}</td><td class="${f[2].startsWith('Fixed') ? (f[2] === 'Fixed' ? 'good' : 'fair') : 'bad'}">${esc(f[2])}</td></tr>`).join('');
$('it').innerHTML = INSTR.map(i => `<tr><td>${esc(i[0])}</td><td><a href="${esc(i[4])}">${esc(i[1])}</a></td><td>${esc(i[2])}</td><td>${esc(i[3])}</td></tr>`).join('');
const SRC = [
  ['Shimaoka et al. 2020, ultrahigh conversion efficiency of a diamond p-n betavoltaic (NIMS)', 'https://hal.science/hal-04094877v1/document'],
  ['Shimaoka et al. 2024, temperature dependence (IEEE EDL)', 'https://ui.adsabs.harvard.edu/abs/2024IEDL...45...96S/abstract'],
  ['Delfaure et al. 2016, single-crystal diamond PIM betavoltaic (CEA)', 'https://www.osti.gov/biblio/22590816'],
  ['Bormashov et al. 2015, Ni-63 Schottky microbattery (TISNCM)', 'https://onlinelibrary.wiley.com/doi/abs/10.1002/pssa.201532214'],
  ['Bormashov et al. 2018, 200-cell Ni-63 diamond battery', 'https://www.sciencedirect.com/science/article/abs/pii/S0925963517307495'],
  ['Joy, A Database of Electron–Solid Interactions (2004)', 'https://www.classe.cornell.edu/~critten/cesrta/ecloud/doc/DCJoy_database_04_02.doc'],
  ['Neubert & Rogaschewski 1980, electron backscatter coefficients', 'https://www.ge.infn.it/geant4/temp/mincheol/neubert_1980.pdf'],
  ['NIST ESTAR stopping powers and ranges (KAERI mirror)', 'https://atom.kaeri.re.kr/cgi-bin/w3estar?m=6'],
  ['Belghachi et al. 2019, Ni-63 source model (arXiv:1903.09098)', 'https://arxiv.org/abs/1903.09098'],
  ['Hirano et al. 2018, scCVD diamond µτ by alpha CCE', 'https://onlinelibrary.wiley.com/doi/full/10.1002/pssa.201800333'],
  ['Betavoltaic device overview (Wikipedia)', 'https://en.wikipedia.org/wiki/Betavoltaic_device'],
];
$('srcs').innerHTML = SRC.map(s => `<li><a href="${esc(s[1])}">${esc(s[0])}</a></li>`).join('');
$('verdict').textContent = 'Collection of 97–99% is reachable in this lab: a 6 µm intrinsic membrane with a Pt Schottky contact collects about 99% of Ni-63 charge at maximum power, and about 89% of small cells meet a 97% spec. That does not make it the best battery: it converts only about 3% of decay energy, the same range as the NIMS p-n diode (2.6–3.3%, about 4% if its losses are resistive). The engines fit the NIMS beam data closely and independently predict the CEA membrane’s current, collection and fill factor within a few percent; they put the low-temperature collapse near 145 K, at least 45 K too warm. The 3% is for a 2 µm Ni-63 source: a thinner source is more efficient (about 8% at 0.2 µm) but gives far less power per cm². This is a tool for planning experiments, not a replacement for them: barrier heights, lifetimes, dark I-V and source activity have to be measured on real cells.';

// ---------------- MC cross-section canvas
function drawMC() {
  const cv = $('mcv'), dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const pw = Math.round(w * dpr), ph = Math.round(h * dpr); if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; } // rounded: fractional screen scaling (125%) otherwise rebuilds the canvas every frame
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const cfg = S.cfg; if (!cfg) return; const L = cfg.run.layers;
  const wt = L.map(l => Math.sqrt(Math.max(l.t_um, 0.02))), tot = wt.reduce((a, b) => a + b, 0), hs = wt.map(x => x / tot * (h - 4));
  const col = { diamond: '#2c6e7a', nickel: '#8d9696', c14: '#3c4a3c', gold: '#d4a640', platinum: '#b9bec4', titanium: '#7a8a96', molybdenum: '#9aa7b0', aluminum: '#c8d0d8' };
  let y = 2; const bands = [];
  L.forEach((l, i) => { c.fillStyle = col[l.mat] || '#555'; c.globalAlpha = i === cfg.src ? 0.95 : 0.55; c.fillRect(0, y, w, hs[i]); bands.push([y, hs[i], l.t_um]); y += hs[i]; });
  c.globalAlpha = 1; c.font = '12px "Red Hat Text",sans-serif'; c.fillStyle = '#e9f6f4';
  L.forEach((l, i) => { if (hs[i] > 14) c.fillText(`${i === cfg.src ? 'source ' : ''}${l.mat} ${l.t_um < 0.1 ? Math.round(l.t_um * 1000) + ' nm' : l.t_um + ' µm'}`, 8, bands[i][0] + 15); });
  // depletion overlay on converters
  if (S.o && S.res) { const d = DEV.depletion(S.o, Math.max(0, S.res.Vm)); cfg.dev.forEach((i, j) => { const [y0, hh, t] = bands[i]; const m = cfg.mirror[j]; const a = d.a * 1e4 / t, b = Math.min(1, d.b * 1e4 / t); c.fillStyle = 'rgba(89,201,240,.22)'; const ya = m ? y0 + hh * (1 - b) : y0 + hh * a, yb = m ? y0 + hh * (1 - a) : y0 + hh * b; c.fillRect(0, ya, w, yb - ya); }); }
  // map z (µm, absolute) to canvas
  const zb = []; let z = 0; L.forEach((l, i) => { zb.push([z, z + l.t_um, bands[i][0], bands[i][1]]); z += l.t_um; });
  const Z = zz => { for (const b of zb) if (zz <= b[1]) return b[2] + (zz - b[0]) / (b[1] - b[0]) * b[3]; const b = zb[zb.length - 1]; return b[2] + b[3]; };
  const xs = w / 2, xscale = w / 30;
  c.lineWidth = 1.2;
  S.tracks.forEach((t, k) => { if (!t || t.length < 2) return; c.strokeStyle = `rgba(246,195,68,${Math.max(0.15, 1 - k / 60)})`; c.beginPath(); t.forEach((p, i) => { const X = xs + p[0] * xscale + ((k * 37) % 13 - 6) * 18, Y = Z(p[1]); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); });
}

// ---------------- 3D lab
function lab3d() {
  if (!window.THREE) { $('loading').textContent = '3D view unavailable; every instrument still works.'; return null; }
  const canvas = $('gl'), stage = $('stage'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  $('loading').remove(); // only once WebGL works, so the fallback message has somewhere to go
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 16 / 10, 0.1, 200); cam.position.set(0, 12.5, 15.5);
  const ctl = new THREE.OrbitControls(cam, canvas); ctl.enableDamping = true; ctl.maxPolarAngle = 1.45; ctl.minDistance = 5; ctl.maxDistance = 30; ctl.target.set(0, 0.8, 0);
  // let the page scroll past the 3D view: zoom needs Ctrl/Cmd + wheel (or a trackpad pinch), touch needs two fingers
  stage.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true, passive: true });
  ['touchstart', 'touchmove'].forEach(t => stage.addEventListener(t, e => { if (e.touches.length < 2) e.stopPropagation(); }, { capture: true, passive: true }));
  $('hint3d').textContent = matchMedia('(pointer: coarse)').matches ? 'Two fingers to turn and zoom' : 'Drag to turn · Ctrl + scroll to zoom'; $('hint3d').hidden = false;
  let seen = true; new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; }).observe(stage); // do not draw the lab while it is off screen
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.add(new THREE.HemisphereLight(0xdff7ff, 0x0b1a1c, 0.75)); const key = new THREE.DirectionalLight(0xffffff, 0.8); key.position.set(6, 12, 8); scene.add(key);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.25 }, o));
  const box = (w, h, d, m, x, y, z, g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); (g || scene).add(b); return b; };
  const cyl = (r, h, m, x, y, z, g, seg = 32) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); c.position.set(x, y, z); (g || scene).add(c); return c; };
  // room
  box(20, 0.1, 12, M(0x2a3a3d, { roughness: 0.9 }), 0, -0.05, 0); box(20, 4.5, 0.2, M(0x16282b), 0, 2.25, -6);
  const benchM = M(0xc9d2d2, { roughness: 0.7 }), dark = M(0x1c2a2d), steel = M(0xb8c2c6, { metalness: 0.7, roughness: 0.3 }), screen = c => new THREE.MeshBasicMaterial({ color: c });
  const groups = {}, labelOf = {};
  function station(id, x, z, name) { const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.id = id; scene.add(g); groups[id] = g;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.05, 48), new THREE.MeshBasicMaterial({ color: 0xe0115f, transparent: true, opacity: 0 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring); g.userData.ring = ring;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const cx = cv.getContext('2d'); cx.fillStyle = 'rgba(6,16,18,.8)'; cx.fillRect(0, 0, 512, 96); cx.fillStyle = '#e9f6f4'; cx.font = '600 44px sans-serif'; cx.textAlign = 'center'; cx.fillText(name, 256, 64);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true })); sp.scale.set(3.6, 0.68, 1); sp.position.set(0, 3.7, 0); g.add(sp); labelOf[id] = sp; return g; }
  // glovebox
  let g = station('source', -7, -3.2, 'Glovebox');
  box(3, 0.9, 1.4, steel, 0, 0.45, 0, g); box(3, 1.3, 1.4, new THREE.MeshPhongMaterial({ color: 0xa8e6ff, transparent: true, opacity: 0.25 }), 0, 1.55, 0, g);
  [-0.6, 0.6].forEach(x => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 24), dark); r.position.set(x, 1.5, 0.71); g.add(r); });
  cyl(0.18, 0.04, M(0x9aa39a, { emissive: 0x2a3a10, emissiveIntensity: 0.8 }), 0, 1.0, 0, g);
  // MPCVD
  g = station('diode', -7, 2.4, 'MPCVD reactor');
  box(1.6, 1, 1.6, dark, 0, 0.5, 0, g); cyl(0.65, 1.2, steel, 0, 1.6, 0, g); cyl(0.3, 1.3, steel, 0, 2.8, 0, g);
  const plasma = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff4fb0, transparent: true, opacity: 0.8 })); plasma.position.set(0, 1.65, 0.45); plasma.scale.z = 0.4; g.add(plasma);
  box(0.9, 1.8, 0.7, dark, 1.4, 0.9, 0, g); box(0.6, 0.35, 0.02, screen(0x1a9a6c), 1.4, 1.4, 0.36, g);
  // probe station + 4200A
  g = station('iv', -2.3, -3.4, 'Probe station');
  box(3.6, 0.9, 1.5, benchM, 0, 0.45, 0, g); cyl(0.55, 0.45, steel, -0.6, 1.12, 0, g); cyl(0.5, 0.06, M(0x9fe8ff, { transparent: true, opacity: 0.5 }), -0.6, 1.37, 0, g);
  [0, 1.6, 3.2, 4.7].forEach(a => { const arm = box(0.08, 0.08, 0.5, steel, -0.6 + Math.cos(a) * 0.75, 1.2, Math.sin(a) * 0.55, g); arm.rotation.y = a; });
  box(1.3, 0.7, 0.9, dark, 1.0, 1.25, 0, g); const ivScreen = box(0.8, 0.42, 0.02, screen(0x0d3c45), 1.0, 1.3, 0.46, g);
  // SEM
  g = station('ebic', 2.6, -3.4, 'SEM + EBIC');
  box(1.6, 1.1, 1.6, dark, 0, 0.55, 0, g); cyl(0.32, 1.8, M(0xdfe4e6, { metalness: 0.5 }), 0, 2.0, 0, g); cyl(0.45, 0.35, M(0xdfe4e6), 0, 1.25, 0, g);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0x59c9f0, transparent: true, opacity: 0.0 })); beam.position.set(0, 0.75, 0); g.add(beam);
  box(1.8, 0.8, 0.9, benchM, 1.9, 0.4, 0.2, g); box(0.9, 0.5, 0.05, screen(0x183a3f), 1.9, 1.15, 0, g);
  // alpha chain
  g = station('alpha', 7.2, -3.0, 'Alpha chain');
  box(2.8, 0.9, 1.3, benchM, 0, 0.45, 0, g); cyl(0.38, 0.5, steel, -0.8, 1.15, 0, g); box(1.2, 0.55, 0.6, M(0x5a6c70), 0.5, 1.18, 0, g);
  for (let i = 0; i < 5; i++) box(0.18, 0.45, 0.04, M([0x2a6b9a, 0x9a2a4a, 0x2a9a6a, 0x9a8a2a, 0x555][i]), 0.05 + i * 0.22, 1.18, 0.31, g);
  const mcaScreen = box(0.7, 0.42, 0.02, screen(0x101e20), 0.4, 1.75, 0.1, g);
  // production + validation
  g = station('prod', -1.4, 2.8, 'Production');
  box(3.4, 0.9, 1.4, benchM, 0, 0.45, 0, g); for (let i = 0; i < 12; i++) box(0.18, 0.02, 0.18, M(0xbfefff, { transparent: true, opacity: 0.7 }), -1.2 + (i % 6) * 0.35, 0.92, -0.3 + Math.floor(i / 6) * 0.35, g);
  box(0.9, 1.1, 0.9, M(0xe6ecec), 1.2, 1.45, 0, g);
  g = station('field', 8.4, 2.6, 'Field test');
  cyl(0.06, 1.6, steel, 0, 0.8, 0, g); box(0.7, 0.5, 0.35, M(0xe6ecec), 0, 1.75, 0, g); cyl(0.02, 0.9, dark, 0.25, 2.45, 0, g);
  box(0.5, 0.06, 0.5, M(0x2c6e7a, { emissive: 0x0e2a30 }), 0, 2.04, 0, g); box(1.4, 0.06, 1.0, M(0x3a4d50), 0, 0.03, 0, g);
  g = station('valid', 4.6, 2.8, 'Validation');
  box(3, 0.9, 1.3, benchM, 0, 0.45, 0, g); box(1.6, 0.9, 0.05, screen(0x0d3c45), 0, 1.45, -0.2, g); box(0.5, 0.5, 0.3, dark, -1.0, 1.15, 0, g);
  // raycast selection
  const ray = new THREE.Raycaster(), mp = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; const r = canvas.getBoundingClientRect(); mp.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mp, cam);
    const hit = ray.intersectObjects(Object.values(groups), true)[0]; if (hit) { let o = hit.object; while (o && !o.userData.id) o = o.parent; if (o) select(o.userData.id); } });
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  const ro3 = new ResizeObserver(resize); ro3.observe(stage); resize();
  const tgt = new THREE.Vector3(0, 0.8, 0);
  const api = { focus(id) { const gg = groups[id]; if (!gg) return; tgt.set(gg.position.x, 0.9, gg.position.z); Object.entries(groups).forEach(([k, v]) => { v.userData.ring.material.opacity = k === id ? 0.9 : 0; }); },
    pulse: 0, beamOn: false };
  let t = 0;
  (function frame() { requestAnimationFrame(frame); if (!seen) return; t += 0.016; ctl.target.lerp(tgt, 0.06); if (!still) { plasma.material.opacity = 0.6 + 0.3 * Math.sin(t * 6); plasma.scale.setScalar(1 + 0.08 * Math.sin(t * 9)); plasma.scale.z = 0.4; }
    beam.material.opacity = api.beamOn ? 0.5 + 0.4 * Math.sin(t * 30) : 0; ivScreen.material.color.setHSL(0.53, 0.6, S.busy && S.station === 'iv' ? 0.25 + 0.1 * Math.sin(t * 8) : 0.15);
    mcaScreen.material.color.setHSL(0.94, 0.7, S.busy && S.station === 'alpha' ? 0.3 : 0.08);
    ctl.update(); renderer.render(scene, cam); })();
  return api;
}

// ---------------- UI wiring
function busy(on, msg) { S.busy = on; document.querySelectorAll('.bench button').forEach(b => b.disabled = on); if (msg != null) $('status').textContent = msg; if (S.lab) S.lab.beamOn = on && S.station === 'ebic'; }
function select(id) {
  S.station = id; document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.dataset.p === id));
  document.querySelectorAll('#chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id ? 'true' : 'false'));
  if (S.lab) S.lab.focus(id); if (id !== 'iv') clearIV(); evaluate();
}
$('chips').innerHTML = STATIONS.map(([id, n]) => `<button type="button" data-id="${id}" aria-pressed="${id === 'source'}">${esc(n)}</button>`).join('');
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(b.dataset.id); });
['ts', 'enr', 't2', 'N2', 'tq', 'sf', 'nx', 'pb', 'T', 'area', 'ib', 'dth', 'bias', 'mth', 'mte', 'spec', 'd0'].forEach(id => $(id).addEventListener('input', () => { labels(); clearIV(); clearTimeout(S.tm); S.tm = setTimeout(evaluate, 60); }));
['fa', 'fy', 'ft', 'fsf', 'fov'].forEach(id => $(id).addEventListener('input', () => { labels(); clearTimeout(S.tf); S.tf = setTimeout(runField, 30); }));
['iso', 'geo', 'smu'].forEach(id => $(id).addEventListener('change', () => { labels(); clearIV(); evaluate(); }));
$('dev').addEventListener('change', () => { setDevSliders($('dev').value); labels(); evaluate(); });
$('bIV').addEventListener('click', runIV); $('bEB').addEventListener('click', runEBIC); $('bAL').addEventListener('click', runAlpha); $('bHE').addEventListener('click', runHecht);
$('bBatch').addEventListener('click', runBatch); $('bAge').addEventListener('click', runAge); $('bVal').addEventListener('click', runValidation);
const ro = new ResizeObserver(() => { drawIV(); if (S.station === 'field') runField(); else if (S.station !== 'ebic' && S.station !== 'alpha') drawDepth(); drawMC(); }); ro.observe(document.body);

setDevSliders('nims'); labels();
try { S.lab = lab3d(); } catch (e) { console.error(e); const l = $('loading'); if (l) l.textContent = '3D view unavailable; every instrument still works.'; }
if (S.lab) S.lab.focus('source');
let frames = 0;
(function loop() {
  if (!S.busy) { const moved = stepMC(); frames++;
    if (moved) { S.settled = null; if (frames % 4 === 0 || S.acc.N <= 1200) evaluate(); } else if (S.settled !== S.acc) { S.settled = S.acc; evaluate(); } // once per converged geometry; sliders re-evaluate themselves
    drawMC();
    if (!moved && !S.validated) { S.validated = true; runValidation(); } }
  requestAnimationFrame(loop);
})();
}
