/* A small convolutional network for radio pictures and the pictures themselves: 24 cells of frequency by 24 cells of time.
   Layers: 3x3 convolution, ReLU, 2x2 pooling between the convolutions, global average, softmax. Trained by Adam. */
const Cnn = (() => {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : Core, H = 24, W = 24, SPAN = 84, T = 200, RF = { 1: 3, 2: 8, 3: 18 }, WIDTH = [6, 8, 12];

  function net(depth, seed) {
    const r = C.rng(...seed), L = []; let h = H, w = W, ci = 1;
    for (let i = 0; i < depth; i++) {
      const co = WIDTH[i], l = { ci, co, h, w, W: new Float32Array(co * ci * 9), B: new Float32Array(co), z: new Float32Array(co * h * w), a: new Float32Array(co * h * w), d: new Float32Array(co * h * w), pool: i < depth - 1 }, s = Math.sqrt(2 / (ci * 9));
      for (let j = 0; j < l.W.length; j++) l.W[j] = r.norm(0, s);
      if (l.pool) { l.ph = h >> 1; l.pw = w >> 1; l.p = new Float32Array(co * l.ph * l.pw); l.ix = new Int32Array(l.p.length); l.dp = new Float32Array(l.p.length); h = l.ph; w = l.pw; }
      L.push(l); ci = co;
    }
    const D = { W: new Float32Array(2 * ci), B: new Float32Array(2) }; for (let j = 0; j < D.W.length; j++) D.W[j] = r.norm(0, Math.sqrt(1 / ci));
    const all = [...L.flatMap(l => [l.W, l.B]), D.W, D.B], zero = () => all.map(a => new Float32Array(a.length)), G = zero(), M1 = zero(), M2 = zero(), gap = new Float32Array(ci), p = new Float32Array(2), cells = h * w; let t = 0;
    function fwd(x) {
      let inp = x;
      for (const l of L) {
        const { h, w, W, z, a } = l, n = h * w; for (let c = 0; c < l.co; c++) z.fill(l.B[c], c * n, c * n + n);
        for (let c = 0; c < l.co; c++) for (let u = 0; u < l.ci; u++) for (let k = 0; k < 9; k++) {
          const dy = (k / 3 | 0) - 1, dx = k % 3 - 1, wt = W[(c * l.ci + u) * 9 + k], y1 = Math.min(h, h - dy), x0 = Math.max(0, -dx), x1 = Math.min(w, w - dx);
          for (let y = Math.max(0, -dy); y < y1; y++) { const zr = c * n + y * w, ir = u * n + (y + dy) * w + dx; for (let q = x0; q < x1; q++) z[zr + q] += wt * inp[ir + q]; }
        }
        for (let j = 0; j < z.length; j++) a[j] = z[j] > 0 ? z[j] : 0;
        l.x = inp; inp = a;
        if (l.pool) { const { ph, pw, p: o, ix } = l; for (let c = 0; c < l.co; c++) for (let y = 0; y < ph; y++) for (let q = 0; q < pw; q++) { const b = c * n + 2 * y * w + 2 * q, k = (c * ph + y) * pw + q; let i = b; if (a[b + 1] > a[i]) i = b + 1; if (a[b + w] > a[i]) i = b + w; if (a[b + w + 1] > a[i]) i = b + w + 1; o[k] = a[i]; ix[k] = i; } inp = o; }
      }
      for (let c = 0; c < ci; c++) { let s = 0; for (let j = c * cells; j < c * cells + cells; j++) s += inp[j]; gap[c] = 4 * s / cells; }
      const o = [0, 1].map(k => { let s = D.B[k]; for (let c = 0; c < ci; c++) s += D.W[k * ci + c] * gap[c]; return s; }); p[1] = 1 / (1 + Math.exp(o[0] - o[1])); p[0] = 1 - p[1]; return p[1];
    }
    function back(y) {
      const g = new Float32Array(ci), last = L[depth - 1], n = G.length; for (let k = 0; k < 2; k++) { const e = p[k] - (k === y ? 1 : 0); G[n - 1][k] += e; for (let c = 0; c < ci; c++) { G[n - 2][k * ci + c] += e * gap[c]; g[c] += e * D.W[k * ci + c]; } }
      for (let c = 0; c < ci; c++) last.d.fill(4 * g[c] / cells, c * cells, c * cells + cells);
      for (let i = depth - 1; i >= 0; i--) {
        const l = L[i], { h, w, W, z, d, x } = l, n = h * w; if (l.pool) { d.fill(0); for (let j = 0; j < l.dp.length; j++) d[l.ix[j]] += l.dp[j]; } for (let j = 0; j < d.length; j++) if (z[j] <= 0) d[j] = 0;
        const gW = G[2 * i], gB = G[2 * i + 1], up = i ? L[i - 1].dp : null; if (up) up.fill(0); for (let c = 0; c < l.co; c++) { let s = 0; for (let j = c * n; j < c * n + n; j++) s += d[j]; gB[c] += s; }
        for (let c = 0; c < l.co; c++) for (let u = 0; u < l.ci; u++) for (let k = 0; k < 9; k++) {
          const dy = (k / 3 | 0) - 1, dx = k % 3 - 1, j = (c * l.ci + u) * 9 + k, wt = W[j], y1 = Math.min(h, h - dy), x0 = Math.max(0, -dx), x1 = Math.min(w, w - dx); let s = 0;
          for (let y = Math.max(0, -dy); y < y1; y++) { const zr = c * n + y * w, ir = u * n + (y + dy) * w + dx; if (up) for (let q = x0; q < x1; q++) { const e = d[zr + q]; s += e * x[ir + q]; up[ir + q] += e * wt; } else for (let q = x0; q < x1; q++) s += d[zr + q] * x[ir + q]; }
          gW[j] += s;
        }
      }
    }
    function step(lr, m) { t++; const c1 = 1 - Math.pow(.9, t), c2 = 1 - Math.pow(.999, t); all.forEach((a, i) => { const g = G[i], u = M1[i], q = M2[i]; for (let j = 0; j < a.length; j++) { const e = g[j] / m; u[j] = .9 * u[j] + .1 * e; q[j] = .999 * q[j] + .001 * e * e; a[j] -= lr * (u[j] / c1) / (Math.sqrt(q[j] / c2) + 1e-8); g[j] = 0; } }); }
    function epoch(X, Y, lr, bs = 16) { const ix = r.mix([...X.keys()]); for (let b = 0; b < ix.length; b += bs) { const S = ix.slice(b, b + bs); for (const i of S) { fwd(X[i]); back(Y[i]); } step(lr, S.length); } }
    return { epoch, one: x => fwd(x), size: all.reduce((s, a) => s + a.length, 0), ops: L.reduce((s, l) => s + 9 * l.co * l.ci * l.h * l.w, 0) + 2 * ci };
  }

  /* One session: kind 0 hops at random, kind 1 climbs or falls in equal steps. Everything else is drawn the same way. */
  function session(key, kind) { const r = C.rng(...key); return { kind, hops: r.uni(80, 120), burst: r.uni(1.2, 2.2), span: r.uni(62, 78), bw: r.uni(1, 3), flat: r.uni(.45, .65), line: r.chance(.6) ? { f: r.uni(-36, 36), a: r.uni(.3, .7) } : null, wifi: r.chance(.5) ? { f: r.uni(-28, 28), n: r.uni(1, 4) } : null, amp: r.uni(.6, 1), up: r.chance(.5) ? 1 : -1, per: r.uni(90, 180) }; }
  function view(S, r) {
    const B = [], gap = 1000 / S.hops, x = new Float32Array(H * W); let t = -r.uni(0, gap), f = r.uni(-.5, .5);
    while (t < T) { const d = S.burst * r.uni(.8, 1.2); if (t + d > 0) B.push([t, d, f * S.span]); t += gap * r.uni(.95, 1.05); if (S.kind) { f += S.up * gap / S.per * r.uni(.95, 1.05); if (f > .5) f--; if (f < -.5) f++; } else f = r.uni(-.5, .5); }
    for (let i = 0; i < x.length; i++) x[i] = Math.max(0, r.norm(.08, .06));
    const put = (t, d, f, b, a) => { const x0 = Math.floor(Math.max(0, t) / T * W), x1 = Math.min(W - 1, Math.floor((t + d) / T * W)), y0 = Math.max(0, Math.floor((f - b / 2 + SPAN / 2) / SPAN * H)), y1 = Math.min(H - 1, Math.floor((f + b / 2 + SPAN / 2) / SPAN * H)); for (let y = y0; y <= y1; y++) for (let q = x0; q <= x1; q++) x[y * W + q] = Math.max(x[y * W + q], a * r.uni(.75, 1.05)); };
    if (S.line) put(0, T - .01, S.line.f, 1, S.line.a); if (S.wifi) for (let i = r.pois(S.wifi.n); i > 0; i--) put(r.uni(0, T - 8), r.uni(1, 6), S.wifi.f, 18, .6 * r.uni(.7, 1)); for (const [t, d, f] of B) put(t, d, f, S.bw, S.amp);
    return { x, B, S };
  }
  /* The six numbers of the lab work for the same window, and the seventh: the share of equal steps between neighbouring bursts. */
  function numbers({ B, S }, r) { const f = B.map(b => b[2]), d = B.map(b => b[1]).sort((a, b) => a - b); return [S.bw + r.norm(0, .1), Math.max(...f) - Math.min(...f) + S.bw, B.length * 1000 / T, d.reduce((s, q) => s + q, 0) / T, d[d.length >> 1], S.flat + r.norm(0, .04)]; }
  function even({ B, S }) { const s = []; for (let i = 1; i < B.length; i++) { let d = B[i][2] - B[i - 1][2]; if (d > S.span / 2) d -= S.span; if (d < -S.span / 2) d += S.span; s.push(d); } const m = s.slice().sort((a, b) => a - b)[s.length >> 1]; return s.filter(q => Math.abs(q - m) < 3).length / s.length; }
  return { net, session, view, numbers, even, H, W, SPAN, T, RF, WIDTH };
})();
if (typeof module !== 'undefined') module.exports = Cnn;
