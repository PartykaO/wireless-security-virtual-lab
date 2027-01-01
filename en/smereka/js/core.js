/* Polygon "Smereka": deterministic model of the wireless environment.
   Everything is a function of the variant number, so any computer rebuilds the same data.
   Frames are simulated one by one and window features are computed from them. */
const Core = (() => {
  'use strict';

  /* ---------- Random numbers ---------- */
  function hash(...a) {
    let h = 2166136261;
    for (const x of a) {
      h = Math.imul(h ^ (x >>> 0), 16777619);
      h = Math.imul(h ^ (h >>> 13), 0x5bd1e995);
      h ^= h >>> 15;
    }
    return h >>> 0;
  }
  function rng(...seed) {
    let a = hash(...seed), spare = null;
    const u = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const norm = (m = 0, s = 1) => {
      if (spare !== null) { const z = spare; spare = null; return m + s * z; }
      let x, y, r;
      do { x = 2 * u() - 1; y = 2 * u() - 1; r = x * x + y * y; } while (r >= 1 || r === 0);
      const f = Math.sqrt(-2 * Math.log(r) / r);
      spare = y * f;
      return m + s * x * f;
    };
    const int = (lo, hi) => lo + Math.floor(u() * (hi - lo + 1));
    const uni = (lo, hi) => lo + u() * (hi - lo);
    const pois = l => {
      if (l <= 0) return 0;
      if (l > 40) return Math.max(0, Math.round(norm(l, Math.sqrt(l))));
      const L = Math.exp(-l); let k = 0, p = 1;
      do { k++; p *= u(); } while (p > L);
      return k - 1;
    };
    const pick = arr => arr[int(0, arr.length - 1)];
    const mix = arr => { arr = arr.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = int(0, i); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return { u, norm, int, uni, pois, pick, mix, chance: p => u() < p };
  }

  /* ---------- 802.11 management frames ---------- */
  const SUB = { assoc: 0x00, reassoc: 0x02, probe: 0x04, presp: 0x05, beacon: 0x08, disassoc: 0x0a, auth: 0x0b, deauth: 0x0c, action: 0x0d };
  const SUBNAME = { 0: 'Association Request', 2: 'Reassociation Request', 4: 'Probe Request', 5: 'Probe Response', 8: 'Beacon', 10: 'Disassociation', 11: 'Authentication', 12: 'Deauthentication', 13: 'Action' };
  const WIN = 5;                                   // window length, seconds
  const FEATURES = ['n_frames', 'n_beacon', 'n_deauth', 'n_probe', 'rssi_mean', 'rssi_std', 'rssi_missing', 'seq_gap', 'open_net', 'n_dst', 'bssid_same_ssid', 'age_win'];
  const BASE = FEATURES.filter(f => f !== 'rssi_mean');   // the absolute level describes the desk, not the attack
  const LEAKS = ['win', 'vendor', 'session'];      // identifiers that must not reach the model
  const FNAME = {
    n_frames: 'all frames in the window', n_beacon: 'beacons', n_deauth: 'deauthentication frames', n_probe: 'probe requests',
    rssi_mean: 'mean signal level', rssi_std: 'spread of the signal level', rssi_missing: 'share of frames without a level', seq_gap: 'jump in the sequence number',
    open_net: 'network without protection', n_dst: 'number of addressees', bssid_same_ssid: 'access points with this network name', age_win: 'windows since the first appearance',
    win: 'window number in the recording', vendor: 'adapter manufacturer code', session: 'session number', n_reauth: 'clients reconnecting'
  };
  const LABEL = { normal: 'normal', deauth: 'deauthentication', evil_twin: 'evil twin', beacon_flood: 'beacon flood', auth_flood: 'authentication request flood', probe_flood: 'probe request flood' };
  const ATTACKS = ['deauth', 'evil_twin', 'beacon_flood'];
  const isAttack = y => y !== 'normal';

  /* One transmitter during one window. Returns frames sorted by time. */
  function framesOf(tx, r) {
    const plan = [], f = [], rec = tx.rec ?? receive(tx.rssi);
    const add = (t, st, dst = 'ff', reason) => plan.push({ t, st, dst, reason });
    if (tx.beacons) for (let k = 0; k < tx.beacons; k++) add((k + .5) * WIN / tx.beacons + r.uni(0, .004), SUB.beacon);
    for (let k = r.pois(tx.presp ?? 0); k > 0; k--) add(r.uni(0, WIN), SUB.presp, 'c' + r.int(1, 9));
    for (let k = r.pois(tx.probe ?? 0); k > 0; k--) add(r.uni(0, WIN), SUB.probe);
    for (let k = r.pois(tx.auth ?? 0); k > 0; k--) add(r.uni(0, WIN), r.pick([SUB.auth, SUB.assoc, SUB.reassoc]), 'ap');
    for (let k = r.pois(tx.action ?? 0); k > 0; k--) add(r.uni(0, WIN), SUB.action, 'c' + r.int(1, 9));
    for (let k = 0; k < (tx.kick ?? 0); k++) add(r.uni(0, WIN), SUB.deauth, 'c' + r.int(1, 9), tx.kickReason ?? 4);
    plan.sort((a, b) => a.t - b.t);
    let seq = r.int(0, 4095), own = r.int(0, 4095);
    for (const x of plan) {                        // the counter grows even when the sensor misses the frame
      seq = (seq + 1 + r.pois(tx.busy ?? 1.2)) & 4095;
      let sn = seq;
      if (tx.split && x.st !== SUB.beacon) { own = (own + 1 + r.pois(.4)) & 4095; sn = own; }   // some radios number beacons separately
      if (r.u() > rec) continue;
      f.push({ ...x, seq: sn, rssi: r.chance(tx.miss ?? .02) ? NaN : Math.round((tx.rssi + r.norm(0, tx.jit ?? 1.4)) * 2) / 2 });
    }
    if (tx.reboot && f.length > 4) {               // counter restarts after a reboot
      const at = r.int(1, f.length - 1); let s = r.int(0, 20);
      for (let i = at; i < f.length; i++) { s += 1 + r.pois(1); f[i].seq = s & 4095; }
    }
    /* Forged frames carry the address of the access point but come from another radio. */
    if (tx.forged) {
      const A = tx.forged, n = r.pois(A.rate * WIN), rc = receive(A.rssi);
      let s = r.int(0, 4095);
      const g = [];
      for (let k = 0; k < n; k++) { s = (s + 1) & 4095; if (r.u() > rc) continue; g.push({ t: r.uni(0, WIN), st: SUB.deauth, seq: s, rssi: r.chance(.02) ? NaN : Math.round((A.rssi + r.norm(0, 1.4)) * 2) / 2, dst: A.targets > 1 ? 'c' + r.int(1, A.targets) : 'ff', reason: 7, forged: true }); }
      g.sort((a, b) => a.t - b.t);
      const all = [...f, ...g].sort((a, b) => a.t - b.t);
      if (A.sync) { let last = all.find(x => !x.forged)?.seq ?? 0; for (const x of all) { if (x.forged) { last = (last + 1) & 4095; x.seq = last; } else { if (((x.seq - last) & 4095) > 2048) x.seq = last; last = x.seq; } } }
      else { let c = s; for (const x of all) if (x.forged) { c = (c + 1) & 4095; x.seq = c; } }
      return all;
    }
    return f;
  }
  const receive = rssi => 1 / (1 + Math.exp(-(rssi + 84) / 3.2));   // probability that the sensor hears a frame

  function featuresOf(frames, tx) {
    let nb = 0, nd = 0, np = 0, m = 0, s = 0, k = 0, gap = 0; const dst = new Set();
    for (let i = 0; i < frames.length; i++) {
      const x = frames[i];
      if (x.st === SUB.beacon) nb++; else if (x.st === SUB.deauth) nd++; else if (x.st === SUB.probe) np++;
      if (!Number.isNaN(x.rssi)) { k++; const d = x.rssi - m; m += d / k; s += d * (x.rssi - m); }
      if (i) { const g = (x.seq - frames[i - 1].seq) & 4095; if (g > gap) gap = g; }
      dst.add(x.dst);
    }
    const n = frames.length;
    return { n_frames: n, n_beacon: nb, n_deauth: nd, n_probe: np, rssi_mean: k ? m : NaN, rssi_std: k > 1 ? Math.sqrt(s / (k - 1)) : 0, rssi_missing: 1 - k / Math.max(1, n), seq_gap: gap, open_net: tx.open ? 1 : 0, n_dst: dst.size, bssid_same_ssid: tx.same ?? 1, age_win: tx.age ?? 0 };
  }

  /* ---------- One recording (session): 60 windows of 5 s at one sensor ----------
     o: {id, place, shift, boxRssi, plan:[{type,at,len,...}], wins, steer, clients}            */
  const SSIDS = ['SMEREKA-MED', 'SMEREKA-IOT', 'SMEREKA-GUEST'];
  function session(seed, o) {
    let r = rng(...(o.world ?? seed)); const W = o.wins ?? 60, shift = o.shift ?? 0, aps = [];
    const nMed = r.int(2, 3), kinds = [...Array(nMed).fill(0), 1, 2];
    kinds.forEach((k, i) => { const vendor = r.pick([3, 5, 8]); aps.push({ id: 'AP-' + (i + 1), ssid: SSIDS[k], open: k === 2, vendor, split: vendor === 8, rssi: r.uni(-76, -46) + shift, born: -r.int(30, 4000), busy: r.uni(.6, 2.2), jit: r.uni(1.1, 2) }); });
    const nClients = o.clients ?? r.int(5, 9), clients = [];
    for (let i = 0; i < nClients; i++) clients.push({ id: 'ST-' + (i + 1), vendor: r.pick([2, 3, 5, 8, 11, 14]), rssi: r.uni(-80, -52) + shift, walk: r.chance(.35), on: r.uni(.18, .6), born: -r.int(5, 900) });
    if (o.world) r = rng(...seed, 5);               // same building, another five minutes
    const rows = [];
    const push = (w, tx, y, extra = {}) => {
      const key = [...seed, w, hash(...[...tx.id].map(c => c.charCodeAt(0)))];
      const fr = framesOf(tx, rng(...key));
      if (!fr.length) return null;
      const f = featuresOf(fr, tx);
      const row = { ...f, win: w, vendor: tx.vendor, session: o.id, place: o.place, y, ta: tx.id, ssid: tx.ssid ?? '', key, tx, ...extra };
      rows.push(row); return row;
    };
    let phone = 0;
    const spots = [];                               // legitimate phone hotspots that come and go
    for (let i = 0; i < 2; i++) if (r.chance(.75)) spots.push({ id: 'HS-' + (i + 1), ssid: r.pick(['iPhone (Olia)', 'Redmi Note', 'AndroidAP_5521', 'Galaxy A54']), at: r.int(2, W - 14), len: r.int(8, 26), rssi: r.uni(-78, -50) + shift, open: r.chance(.12) });
    /* Trolley with a mobile access point of the hospital: same network name, just switched on. */
    const cart = r.chance(o.cart ?? .5) ? { id: 'CART', ssid: SSIDS[0], open: false, vendor: 5, at: r.int(0, W - 12), len: r.int(6, 16), rssi: r.uni(-70, -44) + shift } : null;
    const bus = Array.from({ length: r.int(2, 5) }, (_, i) => ({ id: 'BUS-' + (i + 1), vendor: r.pick([0, 11, 14]), ssid: r.pick(['LVIV_WiFi', 'Bus_47A', 'Tram-Free', 'DIRECT-tv']), open: r.chance(.6), at: r.int(0, W - 2), len: r.int(1, 2), rssi: r.uni(-84, -64) + shift }));
    const rebootWin = r.chance(.55) ? r.int(3, W - 3) : -1, rebootAp = r.int(0, aps.length - 1);
    for (let w = 0; w < W; w++) {
      const ep = (o.plan ?? []).filter(e => w >= e.at && w < e.at + e.len), twin = ep.find(e => e.type === 'evil_twin'), burst = ep.find(e => e.type === 'auth_flood' || e.type === 'probe_flood'), de = ep.find(e => e.type === 'deauth'), fl = ep.find(e => e.type === 'beacon_flood');
      const same = {}; for (const a of aps) same[a.ssid] = (same[a.ssid] || 0) + 1;
      const cartOn = cart && w >= cart.at && w < cart.at + cart.len;
      if (cartOn) same[SSIDS[0]]++;
      if (twin) same[SSIDS[twin.net ?? 0]] = (same[SSIDS[twin.net ?? 0]] || 0) + 1;
      let hit = null;
      aps.forEach((a, i) => {
        const steer = o.steer && w >= (o.steerFrom ?? 0) && r.chance(o.steer), idle = r.chance(.035);
        const tx = { ...a, beacons: 49, presp: r.uni(.5, 4), action: r.uni(0, 2), same: same[a.ssid], age: w - a.born, kick: steer ? r.int(4, 11) : idle ? r.int(1, 3) : 0, kickReason: steer ? 5 : 4, reboot: w === rebootWin && i === rebootAp, jit: a.jit * (r.chance(.12) ? r.uni(1.6, 3) : 1) };
        if (tx.reboot) tx.age = 0;
        const target = de && i === (de.ap ?? 0) % aps.length;
        if (target) tx.forged = { rate: de.rate, rssi: de.match ? a.rssi + (de.off ?? 0) : de.rssi, sync: !!de.sync, targets: de.targets ?? 1 };
        const row = push(w, tx, target ? 'deauth' : 'normal');
        if (target && row) { if (!row.n_deauth) row.y = 'normal'; else { hit = row; row.rate = de.rate; } }
      });
      /* clients: after forged frames some of them associate again */
      const lost = de ? 1 - Math.exp(-de.rate * 3 * .9) : 0;
      let re = 0;
      for (const c of clients) {
        const back = hit && r.chance(lost * .5);
        if (back) re++;
        if (!back && !r.chance(c.on)) continue;
        push(w, { ...c, rssi: c.rssi + (c.walk ? r.norm(0, 4) : 0), jit: c.walk ? r.uni(1.5, 4.5) : 1.4, probe: r.uni(.4, 5), auth: back ? 3 : r.chance(.06) ? 2 : 0, action: r.uni(0, 1.5), age: w - c.born, busy: 3 }, 'normal');
      }
      if (hit) hit.n_reauth = re;
      for (let k = r.pois(1.1); k > 0; k--) push(w, { id: 'RND-' + (++phone), vendor: 0, rssi: r.uni(-82, -50) + shift, probe: r.uni(2, 7), jit: 2, age: 0, busy: .3 }, 'normal');   // phones with random addresses
      for (const h of spots) if (w >= h.at && w < h.at + h.len) push(w, { ...h, vendor: 0, beacons: 49, presp: .4, same: 1, age: w - h.at, busy: .5 }, 'normal');
      if (cartOn) push(w, { ...cart, beacons: 49, presp: r.uni(1, 6), same: same[SSIDS[0]], age: w - cart.at, busy: 1, jit: 1.6 }, 'normal');
      for (const b of bus) if (w >= b.at && w < b.at + b.len) push(w, { ...b, beacons: r.int(4, 40), same: 1, age: w - b.at, busy: .4, jit: 3.2 }, 'normal');
      if (twin) push(w, { id: 'TWIN', ssid: SSIDS[twin.net ?? 0], open: twin.open, vendor: twin.vendor ?? 21, rssi: twin.rssi, beacons: 49, presp: twin.presp ?? 7, same: same[SSIDS[twin.net ?? 0]], age: w - twin.at, busy: .3, jit: 1.3 }, 'evil_twin');
      if (burst) push(w, { id: burst.type === 'auth_flood' ? 'AF-1' : 'PF-1', vendor: 0, rssi: burst.rssi, [burst.type === 'auth_flood' ? 'auth' : 'probe']: burst.rate * WIN, same: 1, age: w - burst.at, busy: .1, jit: 1.4 }, burst.type);
      if (fl) for (let k = 0; k < fl.count; k++) push(w, { id: 'FK-' + w + '-' + k, ssid: 'free_' + r.int(100, 999), open: r.chance(.7), vendor: 0, rssi: fl.rssi, beacons: r.int(2, 7), same: 1, age: 0, busy: .1, jit: 1.3 }, 'beacon_flood');
    }
    /* Side effect visible from outside: how many clients join the same access point again. */
    for (const row of rows) if (row.n_reauth === undefined) row.n_reauth = !row.ta.startsWith('AP-') ? 0 : row.tx.reboot ? r.int(1, 4) : row.tx.kickReason === 5 && row.n_deauth > 1 ? r.int(0, 2) : r.pois(.15);
    return { ...o, wins: W, rows, aps, plan: o.plan ?? [] };
  }

  /* ---------- Standard recording campaigns ---------- */
  /* The training campaign: three buildings, three recordings each. The team ran the attacks by timetable
     from the same desk with the same adapter, which is where the leaks come from. */
  const PLACES = ['Surgery', 'Therapy', 'Laboratory'];
  function campaign(v, tag = 1) {
    const r = rng(v, 11, tag), box = r.mix([-44, -53, -62]), out = [];
    for (let p = 0; p < 3; p++) for (let k = 0; k < 3; k++) {
      const id = p * 3 + k + 1, bx = box[p] + r.norm(0, 1.2);
      const plan = [
        { type: 'deauth', at: 9 + r.int(-1, 1), len: r.int(7, 10), rate: Math.exp(r.uni(Math.log(.5), Math.log(12))), rssi: bx, ap: r.int(0, 2), targets: r.pick([1, 1, 5]) },
        { type: 'evil_twin', at: 26 + r.int(-1, 1), len: r.int(10, 14), rssi: bx + 1, open: r.chance(.65), vendor: 21, net: 0, presp: r.uni(3, 9) },
        { type: 'beacon_flood', at: 46 + r.int(-1, 1), len: r.int(4, 5), count: r.int(5, 9), rssi: bx }
      ];
      out.push(session([v, 100 * tag + id], { id, place: p, plan }));
    }
    return out;
  }
  /* Recordings from a place the model has never seen: other times, other adapter, other desk. */
  function fresh(v, tag, n = 3, o = {}) {
    const r = rng(v, 13, tag), out = [];
    for (let k = 0; k < n; k++) {
      const slots = r.mix([r.int(2, 8), r.int(20, 27), r.int(40, 47)]), box = () => r.uni(-76, -42);
      const plan = [
        { type: 'deauth', at: slots[0], len: r.int(7, 11), rate: Math.exp(r.uni(Math.log(o.slow ? .3 : .5), Math.log(12))), rssi: box(), ap: r.int(0, 2), targets: r.pick([1, 5]) },
        { type: 'evil_twin', at: slots[1], len: r.int(9, 13), rssi: box(), open: r.chance(.5), vendor: r.pick([4, 9, 13]), net: 0, presp: r.uni(2, 8) },
        { type: 'beacon_flood', at: slots[2], len: r.int(3, 5), count: r.int(4, 8), rssi: box() },
        ...(o.extra ? [{ type: o.extra, at: r.int(53, 55), len: r.int(4, 5), rate: r.uni(8, 30), rssi: box() }] : [])
      ].filter(e => !o.only || o.only.includes(e.type));
      out.push(session([v, 5000 + 100 * tag + k], { id: 10 + k, place: 3, shift: r.uni(-5, 2), plan, ...o.session }));
    }
    return out;
  }
  const rowsOf = ss => ss.flatMap(s => s.rows);
  const framesAgain = row => framesOf(row.tx, rng(...row.key));

  return { hash, rng, SUB, SUBNAME, WIN, FEATURES, BASE, LEAKS, FNAME, LABEL, ATTACKS, SSIDS, PLACES, isAttack, framesOf, framesAgain, featuresOf, session, campaign, fresh, rowsOf, receive };
})();
if (typeof module !== 'undefined') module.exports = Core;
