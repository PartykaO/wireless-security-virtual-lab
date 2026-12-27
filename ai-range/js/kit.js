/* Shared pieces of the exercises: cached data of a variant, detectors, quality under an alarm budget, SHA-256. */
const Kit = (() => {
  'use strict';
  const node = typeof module !== 'undefined';
  const C = node ? require('./core.js') : Core, M = node ? require('./ml.js') : ML;
  const store = new Map();
  /* Keeps the results of heavy work for the open variant only. */
  function mem(v, key, make) { const k = v + '|' + key; if (!store.has(k)) { for (const q of store.keys()) if (!q.startsWith(v + '|')) store.delete(q); store.set(k, make()); } return store.get(k); }
  const forget = () => store.clear();
  const isA = r => C.isAttack(r.y) ? 1 : 0;
  const campaign = v => mem(v, 'campaign', () => C.rowsOf(C.campaign(v)));
  const share = (rows, scores, t, kind) => { let n = 0, h = 0; for (let i = 0; i < rows.length; i++) if (rows[i].y === kind) { n++; if (scores[i] >= t) h++; } return n ? h / n : NaN; };
  /* Recall for every attack type, their mean, and the share of false alarms at threshold t. */
  function quality(rows, scores, t, types = C.ATTACKS) { const rec = Object.fromEntries(types.map(k => [k, share(rows, scores, t, k)])); return { rec, avg: types.reduce((s, k) => s + rec[k], 0) / types.length, fpr: share(rows, scores, t, 'normal') }; }
  const normals = (rows, scores) => scores.filter((_, i) => rows[i].y === 'normal');
  /* Cross-validation with groups; returns scores of rows that the model has not seen. */
  function cross(kind, rows, feats, key, seed) {
    const g = [...new Set(rows.map(key))], S = [], R = [];
    for (const k of g) { const d = M.fit(kind, rows.filter(r => key(r) !== k), feats, seed), te = rows.filter(r => key(r) === k); S.push(...d.rows(te)); R.push(...te); }
    return { rows: R, scores: S };
  }
  const byPlace = r => r.place;
  /* The detector used from post 6 on: boosting on clean features, threshold from buildings it has not seen.
     Measures from post 7 add a second model that knows only forged deauthentication; both share the alarm budget. */
  function solo(v, kind, rows, feats, alpha) { const cv = cross(kind, rows, feats, byPlace, [v, 7]), d = M.fit(kind, rows, feats, [v, 7]); d.t = M.threshold(cv.scores.filter((_, i) => cv.rows[i].y === 'normal' && cv.rows[i].place < 3), alpha); d.train = rows; return d; }
  const clean = drop => C.BASE.filter(f => !drop.includes(f)), KIND = 'HGB', ALPHA = .007;
  /* The part of the pair that knows all attacks; it does not depend on the measures. */
  const half = (v, { kind = KIND, alpha = ALPHA, drop = [] } = {}) => mem(v, 'solo' + JSON.stringify([kind, alpha * .65, drop]), () => solo(v, kind, campaign(v), clean(drop), alpha * .65));
  function detector(v, o = {}) {
    const { kind = KIND, alpha = ALPHA, drop = [] } = o;
    return mem(v, 'det' + JSON.stringify([kind, alpha, !!o.effect, !!o.adv, drop]), () => {
      const all = campaign(v); if (!o.adv && !o.effect) { const d = solo(v, kind, all, clean(drop), alpha); d.alpha = alpha; return d; }
      const more = o.adv ? hard(v) : [], rows = [...all.filter(r => r.y === 'normal' || r.y === 'deauth'), ...more], B = solo(v, kind, rows, [...clean(drop), ...(o.effect ? ['n_reauth'] : [])], alpha * .35);
      return pair(half(v, { kind, alpha, drop }), B, alpha, [...all, ...more]);
    });
  }
  /* Two models as one: the score is above one half when at least one of them is above its own threshold. */
  function pair(A, B, alpha, train) {
    const feats = [...new Set([...A.feats, ...B.feats])], rel = (s, t) => s >= t ? .5 + .5 * (s - t) / Math.max(1e-9, 1 - t) : .5 * s / t;
    const row = r => Math.max(rel(A.row(r), A.t), rel(B.row(r), B.t));
    return { kind: A.kind, feats, sc: { feats, one: r => feats.map(f => r[f]) }, m: { one: x => row(Object.fromEntries(feats.map((f, j) => [f, x[j]]))) }, size: (A.size || 0) + (B.size || 0), row, rows: rs => rs.map(row), t: .5, alpha, train, pair: [A, B] };
  }
  /* One-minute episodes of forged frames sent in the name of an ordinary access point.
     rate: frames per second, off: level difference in dB, sync: the numbers continue those of the access point. */
  function forge(v, tag, o, episodes = 24, wins = 12) {
    const r = C.rng(v, 71, tag, Math.round(o.rate * 100), Math.round(o.off * 10), o.sync ? 1 : 0), out = [];
    for (let e = 0; e < episodes; e++) {
      const split = r.chance(1 / 3), rssi = r.uni(-74, -48), ap = { id: 'AP-1', ssid: C.SSIDS[0], open: false, vendor: 3, split, rssi, busy: r.uni(.6, 2.2), beacons: 49, same: r.int(1, 3) }, side = r.chance(.5) ? 1 : -1, age = r.int(60, 4000), clients = r.int(5, 9), jit = r.uni(1.1, 2), lvl = Math.max(-80, Math.min(-34, rssi + side * o.off + r.norm(0, .8))), lost = 1 - Math.exp(-o.rate * 2.7);
      for (let w = 0; w < wins; w++) {
        const tx = { ...ap, jit: jit * (r.chance(.12) ? r.uni(1.6, 3) : 1), presp: r.uni(.5, 4), action: r.uni(0, 2), age: age + w, forged: { rate: o.rate, rssi: lvl, sync: o.sync, targets: 1 } }, key = [v, 72, tag, r.int(0, 1e9)], row = C.featuresOf(C.framesOf(tx, C.rng(...key)), tx);
        let re = 0; if (row.n_deauth) for (let c = 0; c < clients; c++) if (r.chance(lost * .5)) re++;
        out.push({ ...row, n_reauth: re || r.pois(.15), y: row.n_deauth ? 'deauth' : 'normal', ep: e, win: w, place: 4, session: 30, vendor: 3, ta: 'AP-1', ssid: ap.ssid, tx, key });
      }
    }
    return out;
  }
  /* Forged windows for training: the intruder already tries to look like the access point. */
  const hard = v => mem(v, 'hard', () => { const a = []; for (const rate of [4, 2, 1, .5, .25]) for (const [off, sync] of [[1, true], [1, false], [10, true], [4, true]]) a.push(...forge(v, 1, { rate, off, sync }, 4).filter(x => x.y === 'deauth')); return a; });
  /* Share of time a client stays offline when forged frames reach it lambda times a second and it needs 3 s to return. */
  const damage = l => 1 - Math.exp(-l * 3 * .9);

  function sha256(text) {
    const K = sha256.K ??= (() => { const k = []; let n = 2; while (k.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) k.push((Math.pow(n, 1 / 3) % 1 * 4294967296) | 0); n++; } return k; })();
    const b = [...new TextEncoder().encode(text)], len = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(Math.floor(len / Math.pow(256, i)) & 255);
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]; const rr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let p = 0; p < b.length; p += 64) {
      const w = []; for (let i = 0; i < 16; i++) w[i] = (b[p + 4 * i] << 24) | (b[p + 4 * i + 1] << 16) | (b[p + 4 * i + 2] << 8) | b[p + 4 * i + 3];
      for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) | 0; }
      let [a, q, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) { const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & q) ^ (a & c) ^ (q & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = q; q = a; a = (t1 + t2) | 0; }
      H = [a, q, c, d, e, f, g, h].map((x, i) => (x + H[i]) | 0);
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  return { mem, forget, isA, campaign, share, quality, normals, cross, byPlace, half, detector, pair, forge, hard, damage, sha256 };
})();
const POSTS = [];
if (typeof module !== 'undefined') module.exports = { Kit, POSTS };
