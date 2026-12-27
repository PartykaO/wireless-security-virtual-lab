/* Small machine-learning kit written for the polygon: real training in the browser, no libraries.
   Works on plain rows; every model exposes score(X) with values in 0..1 (or an anomaly score). */
const ML = (() => {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : Core;
  const LOGS = new Set(['n_frames', 'n_beacon', 'n_deauth', 'n_probe', 'seq_gap', 'n_dst', 'age_win', 'n_reauth']);
  const sig = z => 1 / (1 + Math.exp(-Math.max(-35, Math.min(35, z))));

  /* ---------- Preparation: logarithm for counters, median for gaps, standardisation.
     All statistics come from the training rows only. ---------- */
  function scaler(rows, feats) {
    const med = [], mu = [], sd = [];
    feats.forEach((f, j) => {
      const v = rows.map(r => r[f]).filter(x => !Number.isNaN(x)).map(x => LOGS.has(f) ? Math.log1p(Math.max(0, x)) : x).sort((a, b) => a - b);
      med[j] = v.length ? v[v.length >> 1] : 0;
      const m = v.reduce((a, x) => a + x, 0) / Math.max(1, v.length);
      mu[j] = m; sd[j] = Math.sqrt(v.reduce((a, x) => a + (x - m) * (x - m), 0) / Math.max(1, v.length)) || 1;
    });
    const one = r => feats.map((f, j) => { let x = r[f]; if (Number.isNaN(x)) x = med[j]; else if (LOGS.has(f)) x = Math.log1p(Math.max(0, x)); return (x - mu[j]) / sd[j]; });
    return { feats, med, mu, sd, one, all: rs => rs.map(one) };
  }

  /* ---------- Logistic regression, Newton steps with L2 ---------- */
  function solve(A, b) {
    const n = b.length; A = A.map((r, i) => [...r, b[i]]);
    for (let i = 0; i < n; i++) {
      let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      [A[i], A[p]] = [A[p], A[i]];
      const d = A[i][i] || 1e-12;
      for (let k = i + 1; k < n; k++) { const f = A[k][i] / d; if (f) for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / (A[i][i] || 1e-12); }
    return x;
  }
  function logreg(X, y, o = {}) {
    const d = X[0].length, w = Array(d + 1).fill(0), l2 = o.l2 ?? 1;
    for (let it = 0; it < (o.iters ?? 12); it++) {
      const g = Array(d + 1).fill(0), H = Array.from({ length: d + 1 }, () => Array(d + 1).fill(0));
      for (let i = 0; i < X.length; i++) {
        const x = X[i]; let z = w[d]; for (let j = 0; j < d; j++) z += w[j] * x[j];
        const p = sig(z), e = p - y[i], h = Math.max(1e-6, p * (1 - p));
        for (let a = 0; a < d; a++) { g[a] += e * x[a]; const hx = h * x[a]; for (let b = a; b < d; b++) H[a][b] += hx * x[b]; H[a][d] += hx; }
        g[d] += e; H[d][d] += h;
      }
      for (let a = 0; a < d; a++) { g[a] += l2 * w[a]; H[a][a] += l2; for (let b = a + 1; b <= d; b++) H[b][a] = H[a][b]; }
      const s = solve(H, g); let step = 0;
      for (let j = 0; j <= d; j++) { const q = Math.max(-4, Math.min(4, s[j])); w[j] -= q; step += Math.abs(q); }
      if (step < 1e-4) break;
    }
    const one = x => { let z = w[d]; for (let j = 0; j < d; j++) z += w[j] * x[j]; return sig(z); };
    return { kind: 'LR', w, one, score: Z => Z.map(one), size: d + 1 };
  }

  /* ---------- Histogram trees: random forest and gradient boosting ---------- */
  function binner(X, B = 32) {
    const d = X[0].length, cuts = [];
    for (let j = 0; j < d; j++) {
      const v = X.map(x => x[j]).sort((a, b) => a - b), u = [];
      for (let i = 0; i < v.length; i++) if (!i || v[i] !== v[i - 1]) u.push(v[i]);
      const c = [];
      if (u.length <= B) for (let i = 1; i < u.length; i++) c.push((u[i] + u[i - 1]) / 2);
      else for (let k = 1; k < B; k++) { const q = u[Math.floor(k * u.length / B)]; if (!c.length || q > c[c.length - 1]) c.push(q); }
      cuts.push(c);
    }
    const bin = (j, x) => { const c = cuts[j]; let lo = 0, hi = c.length; while (lo < hi) { const m = (lo + hi) >> 1; if (x > c[m]) lo = m + 1; else hi = m; } return lo; };
    const D = Array.from({ length: d }, (_, j) => Uint8Array.from(X, x => bin(j, x[j])));
    return { cuts, D, d };
  }
  /* Regression tree on gradients g and hessians h; leaf value is -G/(H+l). */
  function grow(bn, idx, g, h, o, r) {
    const { cuts, D, d } = bn, lam = o.lambda ?? 1;
    const rec = (ix, depth) => {
      let G = 0, H = 0; for (const i of ix) { G += g[i]; H += h[i]; }
      const leaf = { v: -G / (H + lam), n: ix.length };
      if (depth >= o.depth || ix.length < 2 * (o.min ?? 3)) return leaf;
      const base = G * G / (H + lam); let best = null;
      const fs = o.mtry && o.mtry < d ? r.mix([...Array(d).keys()]).slice(0, o.mtry) : [...Array(d).keys()];
      for (const j of fs) {
        const nb = cuts[j].length + 1; if (nb < 2) continue;
        const sg = new Float64Array(nb), sh = new Float64Array(nb), sn = new Int32Array(nb), Dj = D[j];
        for (const i of ix) { const b = Dj[i]; sg[b] += g[i]; sh[b] += h[i]; sn[b]++; }
        let gl = 0, hl = 0, nl = 0;
        for (let b = 0; b < nb - 1; b++) {
          gl += sg[b]; hl += sh[b]; nl += sn[b];
          if (nl < (o.min ?? 3) || ix.length - nl < (o.min ?? 3)) continue;
          const gr = G - gl, hr = H - hl, gain = gl * gl / (hl + lam) + gr * gr / (hr + lam) - base;
          if (gain > (o.gain ?? 1e-6) && (!best || gain > best.gain)) best = { j, b, gain };
        }
      }
      if (!best) return leaf;
      const L = [], R = [], Dj = D[best.j]; for (const i of ix) (Dj[i] <= best.b ? L : R).push(i);
      return { j: best.j, c: cuts[best.j][best.b], gain: best.gain, l: rec(L, depth + 1), r: rec(R, depth + 1) };
    };
    return rec(idx, 0);
  }
  const walk = (t, x) => { while (t.l) t = x[t.j] > t.c ? t.r : t.l; return t.v; };
  const nodes = t => t.l ? 1 + nodes(t.l) + nodes(t.r) : 1;
  function forest(X, y, o = {}) {
    const n = X.length, bn = binner(X), r = C.rng(...(o.seed ?? [1])), T = [], trees = o.trees ?? 60, h = new Float64Array(n).fill(1), g = Float64Array.from(y, v => -v);
    for (let t = 0; t < trees; t++) {
      const ix = Array.from({ length: n }, () => r.int(0, n - 1));
      T.push(grow(bn, ix, g, h, { depth: o.depth ?? 10, min: o.min ?? 2, mtry: o.mtry ?? Math.max(2, Math.round(Math.sqrt(bn.d))), lambda: 1e-9 }, r));
    }
    const one = x => { let s = 0; for (const t of T) s += walk(t, x); return s / T.length; };
    return { kind: 'RF', T, one, score: Z => Z.map(one), size: T.reduce((a, t) => a + nodes(t), 0) };
  }
  /* Forest for several classes, close to the one in scikit-learn: bootstrap, Gini, square root of the features, no depth limit.
     Every leaf keeps the shares of the classes; the answer is their mean over the trees. */
  function many(X, y, K, o = {}) {
    const n = X.length, { cuts, D, d } = binner(X, o.bins ?? 64), r = C.rng(...(o.seed ?? [1])), min = o.min ?? 1, mtry = o.mtry ?? Math.max(1, Math.floor(Math.sqrt(d))), T = [];
    const node = ix => {
      const c = new Float64Array(K); for (const i of ix) c[y[i]]++; const N = ix.length, leaf = () => ({ p: c.map(z => z / N) });
      if (N < 2 * min || N < 2 || c.some(z => z === N)) return leaf();
      let best = null, tried = 0; const base = c.reduce((s, z) => s + z * z, 0) / N;
      for (const j of r.mix([...Array(d).keys()])) {
        if (tried >= mtry && best) break; tried++; const nb = cuts[j].length + 1; if (nb < 2) continue; const H = new Int32Array(nb * K), Dj = D[j]; for (const i of ix) H[Dj[i] * K + y[i]]++;
        const L = new Float64Array(K); let nl = 0; for (let b = 0; b < nb - 1; b++) { let m = 0; for (let k = 0; k < K; k++) { const h = H[b * K + k]; L[k] += h; m += h; } if (!m) continue; nl += m; if (nl < min) continue; if (N - nl < min) break; let a = 0, z = 0; for (let k = 0; k < K; k++) { a += L[k] * L[k]; const q = c[k] - L[k]; z += q * q; } const g = a / nl + z / (N - nl) - base; if (g > 1e-9 && (!best || g > best.g)) best = { j, b, g }; }
      }
      if (!best) return leaf(); const l = [], q = [], Dj = D[best.j]; for (const i of ix) (Dj[i] <= best.b ? l : q).push(i); return { j: best.j, c: cuts[best.j][best.b], l: node(l), r: node(q) };
    };
    for (let t = 0; t < (o.trees ?? 60); t++) T.push(node(Array.from({ length: n }, () => r.int(0, n - 1))));
    const all = x => { const s = new Float64Array(K); for (let t of T) { while (t.l) t = x[t.j] > t.c ? t.r : t.l; for (let k = 0; k < K; k++) s[k] += t.p[k]; } return s.map(z => z / T.length); };
    return { kind: 'RF', T, all, one: x => all(x)[1], score: Z => Z.map(x => all(x)[1]) };
  }
  function boost(X, y, o = {}) {
    const n = X.length, bn = binner(X), rate = o.rate ?? .15, T = [], F = new Float64Array(n), g = new Float64Array(n), h = new Float64Array(n), idx = [...Array(n).keys()];
    const p0 = Math.min(.99, Math.max(.001, y.reduce((a, v) => a + v, 0) / n)), b0 = Math.log(p0 / (1 - p0)); F.fill(b0);
    for (let t = 0; t < (o.trees ?? 60); t++) {
      for (let i = 0; i < n; i++) { const p = sig(F[i]); g[i] = p - y[i]; h[i] = Math.max(1e-6, p * (1 - p)); }
      const tr = grow(bn, idx, g, h, { depth: o.depth ?? 3, min: o.min ?? 5, lambda: o.lambda ?? 1 }, null);
      T.push(tr); for (let i = 0; i < n; i++) F[i] += rate * walk(tr, X[i]);
    }
    const one = x => { let s = b0; for (const t of T) s += rate * walk(t, x); return sig(s); };
    return { kind: 'HGB', T, one, score: Z => Z.map(one), size: T.reduce((a, t) => a + nodes(t), 0) };
  }

  /* ---------- k nearest neighbours ---------- */
  function knn(X, y, o = {}) {
    const k = o.k ?? 7, n = X.length, d = X[0].length, F = new Float64Array(n * d); X.forEach((x, i) => F.set(x, i * d));
    const one = x => {
      const bd = Array(k).fill(Infinity), by = Array(k).fill(0);
      for (let i = 0, p = 0; i < n; i++, p += d) {
        let s = 0; for (let j = 0; j < d; j++) { const q = F[p + j] - x[j]; s += q * q; if (s >= bd[k - 1]) break; }
        if (s < bd[k - 1]) { let a = k - 1; while (a > 0 && bd[a - 1] > s) { bd[a] = bd[a - 1]; by[a] = by[a - 1]; a--; } bd[a] = s; by[a] = y[i]; }
      }
      let w = 0, t = 0; for (let a = 0; a < k; a++) { const q = 1 / (Math.sqrt(bd[a]) + .05); w += q * by[a]; t += q; } return w / t;
    };
    return { kind: 'kNN', one, score: Z => Z.map(one), size: n * d };
  }

  /* ---------- Dense network with Adam: classifier or autoencoder ---------- */
  function net(sizes, o = {}) {
    const r = C.rng(...(o.seed ?? [2])), L = [];
    for (let l = 1; l < sizes.length; l++) {
      const a = sizes[l - 1], b = sizes[l], s = Math.sqrt(2 / (a + b)), W = new Float64Array(a * b), B = new Float64Array(b);
      for (let i = 0; i < W.length; i++) W[i] = r.norm(0, s);
      L.push({ a, b, W, B, mW: new Float64Array(a * b), vW: new Float64Array(a * b), mB: new Float64Array(b), vB: new Float64Array(b), gW: new Float64Array(a * b), gB: new Float64Array(b), out: new Float64Array(b), del: new Float64Array(b) });
    }
    let step = 0;
    const cls = o.task !== 'ae';
    const fwd = x => {
      let inp = x;
      for (let l = 0; l < L.length; l++) {
        const q = L[l], last = l === L.length - 1;
        for (let j = 0; j < q.b; j++) { let z = q.B[j]; const p = j * q.a; for (let i = 0; i < q.a; i++) z += q.W[p + i] * inp[i]; q.out[j] = last ? (cls ? sig(z) : z) : Math.tanh(z); }
        inp = q.out;
      }
      return inp;
    };
    const back = (x, t, wt = 1) => {               // accumulates gradients
      const out = fwd(x), last = L[L.length - 1];
      for (let j = 0; j < last.b; j++) last.del[j] = wt * (out[j] - (cls ? t : t[j])) * (cls ? 1 : 2 / last.b);
      for (let l = L.length - 1; l >= 0; l--) {
        const q = L[l], inp = l ? L[l - 1].out : x;
        if (l) { const p = L[l - 1]; for (let i = 0; i < q.a; i++) { let s = 0; for (let j = 0; j < q.b; j++) s += q.W[j * q.a + i] * q.del[j]; p.del[i] = s * (1 - p.out[i] * p.out[i]); } }
        for (let j = 0; j < q.b; j++) { const dj = q.del[j], p = j * q.a; for (let i = 0; i < q.a; i++) q.gW[p + i] += dj * inp[i]; q.gB[j] += dj; }
      }
    };
    const adam = (m, lr) => {
      step++; const c1 = 1 - Math.pow(.9, step), c2 = 1 - Math.pow(.999, step);
      for (const q of L) for (const [W, G, M, V] of [[q.W, q.gW, q.mW, q.vW], [q.B, q.gB, q.mB, q.vB]]) for (let i = 0; i < W.length; i++) {
        const g = G[i] / m; M[i] = .9 * M[i] + .1 * g; V[i] = .999 * V[i] + .001 * g * g; W[i] -= lr * (M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); G[i] = 0;
      }
    };
    const epoch = (X, T, lr, bs = 64, wts) => {
      const ix = r.mix([...Array(X.length).keys()]);
      for (let s = 0; s < ix.length; s += bs) { const e = Math.min(ix.length, s + bs); for (let k = s; k < e; k++) { const i = ix[k]; back(X[i], cls ? T[i] : X[i], wts ? wts[i] : 1); } adam(e - s, lr); }
    };
    const get = () => { const v = []; for (const q of L) v.push(...q.W, ...q.B); return Float64Array.from(v); };
    const set = v => { let p = 0; for (const q of L) { for (let i = 0; i < q.W.length; i++) q.W[i] = v[p++]; for (let i = 0; i < q.B.length; i++) q.B[i] = v[p++]; } };
    return { L, fwd, back, adam, epoch, get, set, size: L.reduce((a, q) => a + q.W.length + q.B.length, 0), one: x => fwd(x)[0], score: X => X.map(x => fwd(x)[0]) };
  }
  function mlp(X, y, o = {}) {
    const m = net([X[0].length, o.hidden ?? 16, 1], { seed: o.seed }), pos = y.reduce((a, v) => a + v, 0), w = o.balance ? y.map(v => v ? Math.min(8, (y.length - pos) / Math.max(1, pos)) : 1) : null;
    for (let e = 0; e < (o.epochs ?? 24); e++) m.epoch(X, y, o.lr ?? .01, 64, w);
    m.kind = 'MLP'; return m;
  }
  const recErr = (m, x) => { const o = m.fwd(x); let s = 0; for (let j = 0; j < x.length; j++) s += (o[j] - x[j]) * (o[j] - x[j]); return s / x.length; };
  function autoencoder(d, m, seed) { const n = net([d, 8, m, 8, d], { seed, task: 'ae' }); n.err = x => recErr(n, x); n.parts = x => { const o = Array.from(n.fwd(x)); return o.map((v, j) => (v - x[j]) * (v - x[j]) / x.length); }; return n; }

  /* ---------- Isolation forest ---------- */
  function iforest(X, o = {}) {
    const r = C.rng(...(o.seed ?? [3])), psi = Math.min(256, X.length), T = [], lim = Math.ceil(Math.log2(psi)), H = n => n > 1 ? 2 * (Math.log(n - 1) + .5772156649) - 2 * (n - 1) / n : 0;
    const build = (S, h) => {
      if (h >= lim || S.length <= 1) return { n: S.length, h };
      const d = S[0].length; let j, lo, hi, tries = 0;
      do { j = r.int(0, d - 1); lo = Infinity; hi = -Infinity; for (const x of S) { if (x[j] < lo) lo = x[j]; if (x[j] > hi) hi = x[j]; } } while (lo === hi && ++tries < 8);
      if (lo === hi) return { n: S.length, h };
      const c = r.uni(lo, hi); return { j, c, l: build(S.filter(x => x[j] <= c), h + 1), r: build(S.filter(x => x[j] > c), h + 1) };
    };
    for (let t = 0; t < (o.trees ?? 100); t++) T.push(build(Array.from({ length: psi }, () => X[r.int(0, X.length - 1)]), 0));
    const one = x => { let s = 0; for (let t of T) { while (t.l) t = x[t.j] > t.c ? t.r : t.l; s += t.h + H(t.n); } return Math.pow(2, -s / T.length / H(psi)); };
    return { kind: 'IF', one, score: Z => Z.map(one) };
  }

  /* ---------- Quality measures ---------- */
  function order(s) { return [...s.keys()].sort((a, b) => s[b] - s[a]); }
  function pr(s, y) {                              // precision-recall points from the highest score down
    const ix = order(s), P = y.reduce((a, v) => a + v, 0), out = []; let tp = 0, fp = 0, ap = 0, last = 0;
    for (let i = 0; i < ix.length; i++) {
      y[ix[i]] ? tp++ : fp++;
      if (i + 1 < ix.length && s[ix[i + 1]] === s[ix[i]]) continue;
      const re = tp / Math.max(1, P), pre = tp / (tp + fp); ap += (re - last) * pre; last = re; out.push([re, pre, s[ix[i]]]);
    }
    return { points: out, ap };
  }
  function auc(s, y) {
    const ix = [...s.keys()].sort((a, b) => s[a] - s[b]); let r = 0, P = 0, i = 0;
    while (i < ix.length) { let j = i; while (j + 1 < ix.length && s[ix[j + 1]] === s[ix[i]]) j++; const m = (i + j) / 2 + 1; for (let k = i; k <= j; k++) if (y[ix[k]]) { r += m; P++; } i = j + 1; }
    const N = ix.length - P; return P && N ? (r - P * (P + 1) / 2) / (P * N) : .5;
  }
  function confusion(s, y, t) { let tp = 0, fp = 0, fn = 0, tn = 0; for (let i = 0; i < s.length; i++) s[i] >= t ? (y[i] ? tp++ : fp++) : (y[i] ? fn++ : tn++); const precision = tp + fp ? tp / (tp + fp) : 0, recall = tp + fn ? tp / (tp + fn) : 0; return { tp, fp, fn, tn, precision, recall, fpr: fp + tn ? fp / (fp + tn) : 0, f1: precision + recall ? 2 * precision * recall / (precision + recall) : 0 }; }
  const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const p = (s.length - 1) * q, i = Math.floor(p); return s[i] + (p - i) * ((s[i + 1] ?? s[i]) - s[i]); };
  /* Threshold that lets through at most the share alpha of normal windows. */
  const threshold = (normal, alpha) => { const s = [...normal].sort((a, b) => b - a), k = Math.floor(alpha * s.length); return k >= s.length ? s[s.length - 1] : s[k] + 1e-9; };
  function psi(ref, cur, B = 10) {
    ref = ref.filter(x => !Number.isNaN(x)); cur = cur.filter(x => !Number.isNaN(x));
    const u = [...new Set(ref)].sort((a, b) => a - b), cuts = u.length <= B ? u.slice(1).map((x, i) => (x + u[i]) / 2) : [...new Set(Array.from({ length: B - 1 }, (_, k) => quantile(ref, (k + 1) / B)))];
    const h = a => { const c = Array(cuts.length + 1).fill(0); for (const x of a) { let i = 0; while (i < cuts.length && x > cuts[i]) i++; c[i]++; } return c.map(k => (k + .5) / (a.length + .5 * c.length)); };
    const q = h(ref), p = h(cur); return p.reduce((s, x, i) => s + (x - q[i]) * Math.log(x / q[i]), 0);
  }
  function reliability(p, y, B = 10) {
    const b = Array.from({ length: B }, () => ({ n: 0, p: 0, y: 0 })); p.forEach((v, i) => { const q = b[Math.min(B - 1, Math.floor(v * B))]; q.n++; q.p += v; q.y += y[i]; });
    const bins = b.map(q => q.n ? { n: q.n, conf: q.p / q.n, acc: q.y / q.n } : { n: 0 }), ece = bins.reduce((s, q) => s + (q.n ? q.n / p.length * Math.abs(q.acc - q.conf) : 0), 0);
    return { bins, ece, brier: p.reduce((s, v, i) => s + (v - y[i]) * (v - y[i]), 0) / p.length };
  }
  function isotonic(p, y) {                        // pool adjacent violators
    const ix = [...p.keys()].sort((a, b) => p[a] - p[b]), S = [];
    for (const i of ix) { S.push({ x: p[i], s: y[i], n: 1 }); while (S.length > 1 && S[S.length - 2].s / S[S.length - 2].n >= S[S.length - 1].s / S[S.length - 1].n) { const b = S.pop(), a = S[S.length - 1]; a.s += b.s; a.n += b.n; a.x = b.x; } }
    return v => { for (const b of S) if (v <= b.x) return b.s / b.n; const l = S[S.length - 1]; return l ? l.s / l.n : v; };
  }
  /* Sampled Shapley values of one prediction against background rows. */
  function shapley(f, x, bg, r, rounds = 120) {
    const d = x.length, phi = Array(d).fill(0); let base = 0;
    for (let k = 0; k < rounds; k++) {
      const z = bg[r.int(0, bg.length - 1)].slice(), o = r.mix([...Array(d).keys()]); let prev = f(z); base += prev;
      for (const j of o) { z[j] = x[j]; const v = f(z); phi[j] += v - prev; prev = v; }
    }
    return { phi: phi.map(v => v / rounds), base: base / rounds };
  }
  const TRAIN = {
    LR: (X, y, s) => logreg(X, y), kNN: (X, y, s) => knn(X, y), RF: (X, y, s) => forest(X, y, { seed: s }), HGB: (X, y, s) => boost(X, y), MLP: (X, y, s) => mlp(X, y, { seed: s })
  };
  const MNAME = { LR: 'логістична регресія', kNN: 'k найближчих сусідів', RF: 'випадковий ліс', HGB: 'градієнтний бустинг', MLP: 'нейронна мережа' };
  /* Trains a named model on rows and returns a detector that scores rows directly. */
  function fit(kind, rows, feats = C.FEATURES, seed = [1], label = r => C.isAttack(r.y) ? 1 : 0) {
    const sc = scaler(rows, feats), X = sc.all(rows), y = rows.map(label), m = TRAIN[kind](X, y, seed);
    return { kind, feats, sc, m, size: m.size, row: r => m.one(sc.one(r)), rows: rs => rs.map(r => m.one(sc.one(r))) };
  }
  return { sig, scaler, logreg, forest, many, boost, knn, net, mlp, autoencoder, recErr, iforest, pr, auc, confusion, quantile, threshold, psi, reliability, isotonic, shapley, fit, TRAIN, MNAME, LOGS };
})();
if (typeof module !== 'undefined') module.exports = ML;
