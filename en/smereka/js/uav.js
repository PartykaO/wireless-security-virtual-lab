/* Radio windows of the lab works: the same generator as ai_lab_data.py, number for number.
   Python draws them with numpy.random.default_rng, so its generator (PCG64, ziggurat) is repeated here. */
const Uav = (() => {
  'use strict';
  const node = typeof module !== 'undefined';
  /* ---------- numpy.random.default_rng(seed) for the four calls the script makes ---------- */
  const TAB = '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';
  const raw = node ? Uint8Array.from(Buffer.from(TAB, 'base64')) : Uint8Array.from(atob(TAB), c => c.charCodeAt(0)), view = new DataView(raw.buffer);
  const WI = Array.from({ length: 256 }, (_, i) => view.getFloat64(8 * i, true)), KI = Array.from({ length: 256 }, (_, i) => Number(view.getBigUint64(2048 + 8 * i, true))), FI = WI.map((w, i) => { const x = w * 4503599627370496; return i ? Math.exp(-.5 * x * x) : 1; });
  function numpy(seed) {
    const u = Math.imul, pool = [], X = x => (x ^ (x >>> 16)) >>> 0; let hc = 0x43b0d7e5;
    const hash = v => { v = (v ^ hc) >>> 0; hc = u(hc, 0x931e8875) >>> 0; return X(u(v, hc) >>> 0); }, mix = (x, y) => X((u(0xca01f9dd, x) - u(0x4973f715, y)) >>> 0);
    for (let i = 0; i < 4; i++) pool.push(hash(i ? 0 : seed >>> 0));
    for (let s = 0; s < 4; s++) for (let d = 0; d < 4; d++) if (s !== d) pool[d] = mix(pool[d], hash(pool[s]));
    let hb = 0x8b51f9dd; const w = Array.from({ length: 8 }, (_, i) => { let v = (pool[i % 4] ^ hb) >>> 0; hb = u(hb, 0x58f38ded) >>> 0; return BigInt(X(u(v, hb) >>> 0)); }), q = i => w[2 * i] | (w[2 * i + 1] << 32n);
    const A = (1n << 128n) - 1n, B = (1n << 64n) - 1n, K = 0x2360ED051FC65DA44385DF649FCCF645n, inc = ((((q(2) << 64n) | q(3)) << 1n) | 1n) & A;
    let s = inc, half = null; s = (((s + ((q(0) << 64n) | q(1))) & A) * K + inc) & A;
    const next = () => { s = (s * K + inc) & A; const x = (s >> 64n) ^ (s & B), r = s >> 122n; return r ? ((x >> r) | (x << (64n - r))) & B : x; };
    const n32 = () => { if (half !== null) { const h = half; half = null; return h; } const x = next(); half = Number(x >> 32n); return Number(x & 0xffffffffn); };
    const random = () => Number(next() >> 11n) / 9007199254740992;
    const gauss = () => {
      for (;;) {
        const r = next(), i = Number(r & 255n), neg = (r >> 8n) & 1n, a = Number((r >> 9n) & 0xfffffffffffffn), x = neg ? -a * WI[i] : a * WI[i];
        if (a < KI[i]) return x;
        if (!i) for (;;) { const xx = -.27366123732975827 * Math.log1p(-random()), yy = -Math.log1p(-random()); if (yy + yy > xx * xx) return (Math.floor(a / 256) & 1) ? -(3.6541528853610088 + xx) : 3.6541528853610088 + xx; }
        if ((FI[i - 1] - FI[i]) * random() + FI[i] < Math.exp(-.5 * x * x)) return x;
      }
    };
    return { random, normal: (m, sd) => m + sd * gauss(), uniform: (a, b) => a + (b - a) * random(), choice: l => { const n = l.length; for (;;) { const m = BigInt(n32()) * BigInt(n), low = Number(m & 0xffffffffn); if (low >= n || low >= (4294967296 - n) % n) return l[Number(m >> 32n)]; } } };
  }

  /* ---------- ai_lab_data.py: five kinds of sources, sixty sessions of forty windows ---------- */
  const CLASS = ['video', 'control', 'wifi', 'ble', 'none'], ALL = ['center_mhz', 'bandwidth_mhz', 'span_mhz', 'hops_per_s', 'duty_cycle', 'burst_ms', 'flatness', 'level_dbfs'], SHAPE = ALL.slice(1, 7);
  const isUav = c => c === 'video' || c === 'control' ? 1 : 0, clip = (x, a, b) => Math.min(b, Math.max(a, x)), rd = (x, d) => Number(x.toFixed(d));
  function windowOf(cls, r, s) {
    const c0 = s.center, A = Math.abs; let bw, span, hops, duty, burst, flat;
    if (cls === 'video' && s.wifi_like) { bw = r.choice([18.5, 19]) + r.normal(0, .5); span = bw + A(r.normal(0, .4)); hops = A(r.normal(0, .2)); duty = clip(r.normal(.72, .1), .3, .98); burst = A(r.normal(1.4, .5)) + .1; flat = clip(r.normal(.8, .06), .4, .99); }
    else if (cls === 'video') { bw = r.normal(s.bw, .6); span = bw + A(r.normal(0, .3)); hops = A(r.normal(0, .3)); duty = clip(r.normal(.95, .03), .7, 1); burst = r.normal(40, 8); flat = clip(r.normal(.82, .05), .4, .99); }
    else if (cls === 'control') { bw = A(r.normal(s.bw, .25)) + .2; span = r.normal(s.span, 4); hops = A(r.normal(s.hops, .15 * s.hops)); duty = clip(r.normal(.12, .04), .02, .5); burst = A(r.normal(1.6, .5)) + .2; flat = clip(r.normal(.55, .08), .2, .95); }
    else if (cls === 'wifi') { bw = r.choice([18.5, 19, 37.5]) + r.normal(0, .5); span = bw + A(r.normal(0, .4)); hops = A(r.normal(0, .2)); duty = clip(r.normal(s.duty, .1), .01, .95); burst = A(r.normal(s.wburst, .45)) + .05; flat = clip(r.normal(.78, .06), .4, .99); }
    else if (cls === 'ble') { bw = A(r.normal(1.6, .3)) + .5; span = r.normal(78, 3); hops = A(r.normal(s.hops, 3)); duty = clip(r.normal(.02, .01), .001, .2); burst = A(r.normal(.35, .1)) + .05; flat = clip(r.normal(.5, .08), .2, .9); }
    else { bw = A(r.normal(3, 2.5)) + .1; span = bw + A(r.normal(0, 3)); hops = A(r.normal(0, 1)); duty = clip(r.normal(.03, .03), 0, .3); burst = A(r.normal(.3, .3)); flat = clip(r.normal(.35, .1), .05, .9); }
    bw *= s.bw_gain; span *= s.bw_gain; flat = clip(flat + s.flat_bias, .01, .99); const level = s.level + r.normal(0, 2.5) - (cls === 'none' ? 15 : 0);
    return { center_mhz: rd(c0 + r.normal(0, .3), 3), bandwidth_mhz: rd(Math.max(bw, .05), 3), span_mhz: rd(Math.max(span, bw), 3), hops_per_s: rd(hops, 3), duty_cycle: rd(duty, 4), burst_ms: rd(Math.max(burst, .02), 3), flatness: rd(flat, 3), level_dbfs: rd(level, 2) };
  }
  function make(variant, sessions = 60, win = 40) {
    const r = numpy(1000 + variant), P = {}, rows = []; for (let i = 1; i < 5; i++) P['L' + i] = { level: r.normal(-35 - 4 * i, 2), flat: r.normal(0, .04), gain: r.normal(1, .04 * i) };
    for (let s = 0; s < sessions; s++) {
      const cls = CLASS[s % 5], location = 'L' + (1 + (s * 7 + variant) % 4), lp = P[location];
      const q = { center: r.choice([2412, 2437, 2462, 5745, 5805]) + r.normal(0, 1), bw: cls === 'video' ? r.choice([10, 20]) : r.normal(1.2, .3), span: r.normal(70, 6), hops: cls === 'control' ? r.normal(110, 25) : r.normal(37, 5), duty: r.uniform(.05, .85), wburst: r.uniform(.4, 1.3), wifi_like: r.random() < .5, level: lp.level + r.normal(0, 7), flat_bias: lp.flat + r.normal(0, .05), bw_gain: lp.gain * r.normal(1, .05) };
      const session = `S${String(variant).padStart(2, '0')}_${String(s + 1).padStart(3, '0')}`; for (let w = 0; w < win; w++) rows.push({ ...windowOf(cls, r, q), session, location, cls, uav: isUav(cls), w });
    }
    return rows;
  }
  const NAME = { video: 'UAV video channel', control: 'UAV control channel', wifi: 'Wi-Fi', ble: 'BLE', none: 'background' };
  const FNAME = { center_mhz: 'center frequency, MHz', bandwidth_mhz: 'bandwidth of one burst, MHz', span_mhz: 'bandwidth over the whole recording, MHz', hops_per_s: 'frequency hops per second', duty_cycle: 'share of time on the air', burst_ms: 'burst duration, ms', flatness: 'spectrum flatness', level_dbfs: 'signal level, dB' };
  const DIG = { center_mhz: 0, bandwidth_mhz: 1, span_mhz: 0, hops_per_s: 0, duty_cycle: 2, burst_ms: 1, flatness: 2, level_dbfs: 0 };
  /* One spectrogram of 100 ms: start and length of every burst in ms, offset from the middle and width in MHz. */
  function bursts(q, r, T = 100) {
    const out = [], len = Math.max(.15, q.burst_ms), gap = len / Math.max(.004, q.duty_cycle), hop = q.hops_per_s > 8, free = q.cls === 'none'; let t = -r.uni(0, gap), f = 0, next = -1;
    while (t < T) { if (free) f = r.uni(-36, 36); else if (hop && t >= next) { f = r.uni(-.5, .5) * Math.max(0, q.span_mhz - q.bandwidth_mhz); next = t + 1000 / q.hops_per_s * r.uni(.8, 1.1); } const d = len * r.uni(.75, 1.25); if (t + d > 0) out.push([t, d, f, q.bandwidth_mhz]); t += Math.max(d + .06, gap * r.uni(.75, 1.25)); }
    return out;
  }
  function picture(cv, q, r, ink) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, y = f => H / 2 - f / 84 * H; g.globalAlpha = 1; g.fillStyle = ink('--ground'); g.fillRect(0, 0, W, H); g.fillStyle = ink('--ink');
    for (let i = 0; i < W * H / 420; i++) { g.globalAlpha = r.uni(.03, .16); g.fillRect(r.int(0, W - 1), r.int(0, H - 1), r.uni(2, 6), 3); }
    g.fillStyle = ink('--own'); for (const [t, d, f, b] of bursts(q, r)) { const x = Math.max(0, t / 100 * W), w = Math.max(6, (Math.min(100, t + d) - Math.max(0, t)) / 100 * W), h = Math.max(9, b / 84 * H); g.globalAlpha = .25; g.fillRect(x, y(f) - h / 2 - 2, w, h + 4); g.globalAlpha = .9; for (let k = 0; k < h; k += 3) { g.globalAlpha = r.uni(.55, 1); g.fillRect(x, y(f) - h / 2 + k, w, Math.min(3, h - k)); } }
    g.globalAlpha = 1;
  }
  return { numpy, make, CLASS, ALL, SHAPE, NAME, FNAME, DIG, bursts, picture, isUav };
})();
if (typeof module !== 'undefined') module.exports = Uav;
