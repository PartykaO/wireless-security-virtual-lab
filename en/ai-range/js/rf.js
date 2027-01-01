/* Radio fingerprint: I/Q frames of infusion pumps with small hardware defects.
   Hardware features stay with the device, channel features stay with the room. */
const RF = (() => {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : Core;
  const TS = 1e-6, L = 16, REP = 8, NSYM = 160;     // sample period, preamble length and repeats, data symbols
  const FEATS = ['cfo', 'gain', 'phase', 'dc', 'level', 'echo', 'echoArg'];
  const STABLE = ['cfo', 'gain', 'phase', 'dc'];
  const NAME = { cfo: 'carrier offset (CFO), kHz', gain: 'I/Q amplitude imbalance, %', phase: 'I/Q phase imbalance, °', dc: 'local oscillator leakage, %', level: 'signal level, dBm', echo: 'reflection strength', echoArg: 'reflection phase, °' };
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], conj = a => [a[0], -a[1]], abs2 = a => a[0] * a[0] + a[1] * a[1], div = (a, b) => { const d = abs2(b); return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const K = Math.SQRT1_2, QP = [[K, K], [-K, K], [-K, -K], [K, -K]];
  const PRE = (() => { const r = C.rng(77, 4), one = Array.from({ length: L }, () => QP[r.int(0, 3)]); return Array.from({ length: L * REP }, (_, i) => one[i % L]); })();
  /* hw: {cfo kHz, gain (relative), phase rad, dc [i,q]}; ch: {level dBm, h1 complex, phi} */
  function frame(hw, ch, r, snr = 24) {
    const data = Array.from({ length: NSYM }, () => QP[r.int(0, 3)]), s = [...PRE, ...data], out = [], sd = Math.sqrt(Math.pow(10, -snr / 10) / 2);
    const c = Math.cos(hw.phase / 2), q = Math.sin(hw.phase / 2), a0 = r.uni(0, 2 * Math.PI); let pr = [0, 0];
    for (let n = 0; n < s.length; n++) {
      const [I, Q] = s[n];
      let y = [(1 + hw.gain / 2) * (I * c - Q * q) + hw.dc[0], (1 - hw.gain / 2) * (Q * c - I * q) + hw.dc[1]];
      const a = 2 * Math.PI * hw.cfo * 1e3 * n * TS + a0; y = mul(y, [Math.cos(a), Math.sin(a)]);
      const e = mul(ch.h1, pr); pr = y;
      out.push([y[0] + e[0] + r.norm(0, sd), y[1] + e[1] + r.norm(0, sd)]);
    }
    return { rx: out, sent: s, level: ch.level + r.norm(0, .8) };
  }
  /* Measures a frame: carrier offset from the repeating preamble, then least squares
     r = h0*s + h1*s(n-1) + b*conj(s) + d, where b/h0 and d/h0 describe the transmitter. */
  function measure(f) {
    const { rx, sent } = f; let ac = [0, 0];
    for (let n = 0; n < L * (REP - 1); n++) { const m = mul(rx[n + L], conj(rx[n])); ac[0] += m[0]; ac[1] += m[1]; }
    let w = Math.atan2(ac[1], ac[0]) / L;
    const fix = w => rx.map((z, n) => mul(z, [Math.cos(w * n), -Math.sin(w * n)]));
    let z = fix(w);
    { /* fine correction from the phase slope over the whole frame */
      let a = [0, 0], b = [0, 0]; const h = z.length >> 1;
      for (let n = 1; n < z.length; n++) { const m = mul(z[n], conj(sent[n])); (n < h ? a : b)[0] += m[0]; (n < h ? a : b)[1] += m[1]; }
      const m = mul(b, conj(a)); w += Math.atan2(m[1], m[0]) / h; z = fix(w);
    }
    const col = n => [sent[n], sent[n - 1], conj(sent[n]), [1, 0]], A = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => [0, 0]));
    for (let n = 1; n < z.length; n++) { const c = col(n); for (let i = 0; i < 4; i++) { const ci = conj(c[i]); for (let j = 0; j < 4; j++) { const m = mul(ci, c[j]); A[i][j][0] += m[0]; A[i][j][1] += m[1]; } const m = mul(ci, z[n]); A[i][4][0] += m[0]; A[i][4][1] += m[1]; } }
    for (let i = 0; i < 4; i++) for (let k = i + 1; k < 4; k++) { const g = div(A[k][i], A[i][i]); for (let j = i; j < 5; j++) { const m = mul(g, A[i][j]); A[k][j] = [A[k][j][0] - m[0], A[k][j][1] - m[1]]; } }
    const x = Array(4); for (let i = 3; i >= 0; i--) { let s = A[i][4]; for (let j = i + 1; j < 4; j++) { const m = mul(A[i][j], x[j]); s = [s[0] - m[0], s[1] - m[1]]; } x[i] = div(s, A[i][i]); }
    const im = div(x[2], x[0]), e = div(x[1], x[0]), d = div(x[3], x[0]);
    const eq = z.map((v, n) => { const p = n ? mul(x[1], sent[n - 1]) : [0, 0]; return div([v[0] - p[0], v[1] - p[1]], x[0]); });
    return { cfo: w / (2 * Math.PI * TS) / 1e3, gain: im[0] * 200, phase: -im[1] * 360 / Math.PI, dc: Math.sqrt(abs2(d)) * 100, level: f.level, echo: Math.sqrt(abs2(e)), echoArg: Math.atan2(e[1], e[0]) * 180 / Math.PI, eq };
  }
  const device = r => ({ cfo: r.uni(-24, 24), gain: r.uni(-.12, .12), phase: r.uni(-7, 7) * Math.PI / 180, dc: (m => { const a = r.uni(0, 6.28); return [m * Math.cos(a), m * Math.sin(a)]; })(r.uni(.005, .07)) });
  const room = r => { const m = r.uni(.05, .38), a = r.uni(-Math.PI, Math.PI); return { level: r.uni(-74, -46), h1: [m * Math.cos(a), m * Math.sin(a)] }; };
  const warm = (hw, r) => ({ ...hw, cfo: hw.cfo + r.norm(0, .45), gain: hw.gain + r.norm(0, .004), phase: hw.phase + r.norm(0, .004), dc: [hw.dc[0] + r.norm(0, .0025), hw.dc[1] + r.norm(0, .0025)] });   // temperature of the day

  /* Nearest centre with a shared spread (diagonal), distance in standard deviations. */
  function model(train, feats) {
    const cls = [...new Set(train.map(t => t.dev))], mu = {}, sd = {}, cen = {};
    for (const f of feats) { const w = []; for (const c of cls) { const q = train.filter(t => t.dev === c), m = q.reduce((a, t) => a + t[f], 0) / q.length; (cen[c] ??= {})[f] = m; q.forEach(t => w.push(t[f] - m)); } sd[f] = Math.sqrt(w.reduce((a, x) => a + x * x, 0) / Math.max(1, w.length - cls.length)) || 1; }
    const dist = (x, c) => Math.sqrt(feats.reduce((s, f) => { let d = x[f] - cen[c][f]; if (f === 'echoArg') d = ((d + 540) % 360) - 180; d /= sd[f]; return s + d * d; }, 0) / feats.length);
    const near = x => cls.map(c => [c, dist(x, c)]).sort((a, b) => a[1] - b[1])[0];
    return { cls, cen, sd, dist, near, feats };
  }
  return { FEATS, STABLE, NAME, frame, measure, device, room, warm, model, QP };
})();
if (typeof module !== 'undefined') module.exports = RF;
