/* The night shift: twelve five-minute turns against an intruder who changes tactics.
   The whole run is a function of the variant, the detector the team brought and the list of decisions. */
const ShiftModel = (() => {
  'use strict';
  const node = typeof module !== 'undefined', K = node ? require('./kit.js').Kit : Kit, C = node ? require('./core.js') : Core, M = node ? require('./ml.js') : ML;
  const TURNS = 12, POINTS = 4, F = C.BASE;
  const clock = t => { const m = 23 * 60 + (t - 1) * 5; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const ROLES = { model: 'Model analyst', air: 'Radio operator', radio: 'Radio post', chief: 'Shift leader' };
  const GOAL = { cut: 'Leave the pumps without a connection', twin: 'Obtain staff passwords', clone: 'Substitute his own device for a pump' };
  const TECH = { cut: 'forged deauthentication frames', twin: 'evil twin', clone: 'a device with the address of a pump', login: 'a login with a stolen password' };
  const MODE = { loud: 'openly', quiet: 'cautiously', mimic: 'disguised as a genuine access point' };
  /* proof: which evidence justifies the measure */
  const ACT = {
    down: { r: 'model', c: 1, t: 'Double the alarm budget', n: 'the model will notice more, including unnecessary things' }, up: { r: 'model', c: 1, t: 'Halve the alarm budget', n: 'there will be fewer alarms' },
    learn: { r: 'model', c: 2, t: 'Retrain the model on checked windows', n: 'at least one confirmed attack is needed' },
    'rf-iot': { r: 'air', c: 1, t: 'Check the radio fingerprint of the SMEREKA-IOT access point' }, 'rf-med': { r: 'air', c: 1, t: 'Check the radio fingerprints of the SMEREKA-MED access points' }, 'rf-pump': { r: 'air', c: 1, t: 'Check the radio fingerprints of the pumps' },
    find: { r: 'radio', c: 1, t: 'Take a bearing on the foreign source' }, patrol: { r: 'radio', c: 2, t: 'Send the guards to the place found' },
    pmf: { r: 'chief', c: 1, once: 1, proof: 'cut', t: 'Make PMF mandatory in SMEREKA-IOT', n: 'two old pumps will lose their connection' }, block: { r: 'chief', c: 1, proof: 'twin', t: 'Forbid the tablets the unknown SMEREKA-MED access point' },
    pwd: { r: 'chief', c: 1, proof: 'twin', t: 'Reset the passwords entered in the last hour' }, swap: { r: 'chief', c: 1, proof: 'clone', t: 'Disconnect the suspicious pump from the network' }, notify: { r: 'chief', c: 1, once: 1, t: 'Report the incident according to the procedure' }
  };
  const SPOT = ['in the parking lot', 'at the entrance to Admissions', 'in the garden behind the laboratory', 'in the first-floor corridor of Surgery'];
  const setup = v => { const r = C.rng(v, 1101); return { order: r.mix(['cut', 'twin', 'clone']), begin: r.int(2, 3), start: r.pick(['loud', 'quiet']), spots: r.mix(SPOT), pump: r.int(1, 6), ward: r.int(2, 9) }; };
  const NEXT = { loud: 'quiet', quiet: 'mimic', mimic: 'mimic' };

  /* Five minutes of the air with what the intruder does now. */
  const air = (v, t, act) => K.mem(v, 'air' + [t, act?.tech, act?.mode, act?.no].join(), () => {
    const q = C.rng(v, 1102, t), plan = [], w = [v, 9500];
    if (act?.tech === 'cut') plan.push({ type: 'deauth', at: 0, len: 60, ap: -1, targets: 1, ...{ loud: { rate: 6, rssi: q.uni(-50, -44) }, quiet: { rate: .8, rssi: q.uni(-58, -50) }, mimic: { rate: .5, match: true, off: q.uni(-1.5, 1.5), sync: true } }[act.mode] });
    if (act?.tech === 'twin') plan.push({ type: 'evil_twin', at: 0, len: 60, net: 0, ...{ loud: { open: true, vendor: 13, rssi: q.uni(-48, -43), presp: 8 }, quiet: { open: false, vendor: 9, rssi: q.uni(-58, -52), presp: 4 }, mimic: { open: false, vendor: 5, rssi: q.uni(-68, -62), presp: 2 } }[act.mode] });
    const s = C.session([v, 9500, t], { id: 400 + t, place: 6, world: w, plan: plan.map(p => p.type === 'deauth' ? { ...p, ap: iot(v) } : p), clients: 8, cart: .25 });
    return s.rows.map((r, i) => ({ ...r, i, t }));
  });
  /* Index of the access point that serves the pumps. */
  const iot = v => K.mem(v, 'iot', () => C.session([v, 9500, 0], { id: 0, place: 6, world: [v, 9500], wins: 1, clients: 8 }).aps.findIndex(a => a.ssid === C.SSIDS[1]));
  const brought = (v, cfg) => K.detector(v, { kind: cfg.kind, alpha: cfg.alpha, ...(cfg.adv ? { adv: 1 } : {}), ...(cfg.effect ? { effect: 1 } : {}) });
  /* Learning again: confirmed windows count three times, the threshold comes from a quiet recording of this building. */
  function relearn(v, d, ex, alpha) {
    const one = (m, al) => { const rows = [...m.train, ...ex, ...ex, ...ex], q = M.fit(m.kind, rows, m.feats, [v, 7]); q.train = rows; q.kind = m.kind; q.t = Math.max(.05, Math.min(.9, M.threshold(q.rows(air(v, 0, null)), al))); return q; };
    if (!d.pair) return one(d, alpha);
    const [A, B] = d.pair; return K.pair(one(A, alpha * .65), one(B, alpha * .35), alpha, [...d.train, ...ex]);
  }
  const bg = (v, d, id) => K.mem(v, 'sbg' + id, () => d.train.filter((_, i) => i % 97 === 0).map(d.sc.one));
  const avg = (fr, st) => { const q = fr.filter(f => f.st === st && !Number.isNaN(f.rssi)); return q.length ? q.reduce((s, f) => s + f.rssi, 0) / q.length : NaN; };
  const nm = x => String(Math.round(x)).replace('-', '−');

  /* What a person sees after opening the frames of the incident. */
  function truth(rows) {
    const r = rows.find(x => C.isAttack(x.y)) ?? rows[0], fr = rows.flatMap(x => C.framesAgain(x)), id = r.ta;
    if (r.y === 'deauth') { const a = avg(fr.filter(f => f.reason === 7), 12), b = avg(fr, 8); return { hostile: 'cut', text: `Deauthentication frames with code 7 in the name of ${id}. Their level is ${nm(a)} dBm, while the beacons of this access point have ${nm(b)} dBm.${Math.abs(a - b) < 4 ? ' The levels are almost the same, but the access point did not send such frames: they are not in its log.' : ''}` }; }
    if (r.y === 'evil_twin') return { hostile: 'twin', text: `An access point named SMEREKA-MED${r.open_net ? ' without a password' : ''}. Its address is not in the registry, it appeared ${r.age_win < 60 ? 'just now' : 'recently'}.` };
    if (id.startsWith('HS-')) return { text: `An access point on a phone, named “${r.ssid}”. It has nothing to do with the hospital networks.` };
    if (id === 'CART') return { text: 'A cart with a mobile access point of the hospital. The address is in the registry.' };
    if (id.startsWith('BUS')) return { text: `The network “${r.ssid}” drove past the hospital.` };
    if (r.tx?.reboot) return { text: `${id} restarted: the frame numbers started again, the clients reconnected.` };
    if (r.n_deauth) return { text: `${id} disconnected a client that had been silent for a long time. Code 4, the level of the frames is the same as that of the beacons.` };
    if (id.startsWith('AP-')) return { text: `${id} works properly. The signal level jumped because someone walked between the access point and the sensor.` };
    return { text: 'A visitor’s phone is looking for familiar networks. Nothing hostile.' };
  }
  const NOISE = ['The printer in Admissions does not print.', 'There is no connection in the basement, just like last week.', 'A visitor cannot connect to the guest network.', 'The monitor in the corridor asks for an update.', 'A tablet ran out of battery and switched off.'];

  function run(v, cfg, log) {
    const S = setup(v), out = [], st = { queue: S.order.slice(1), again: {}, tech: S.order[0], mode: S.start, prog: 0, wait: S.begin, dev: 2, no: 0, reached: [], left: false, creds: false, blocks: 0, pmf: false, block: 0, swap: 0, service: 100, spot: null, proof: {}, firstBad: null, firstProof: null, notified: null, unjust: 0, factor: 1, extra: [], ver: 0, seen: {} };
    const hist = [];
    for (let t = 1; t <= TURNS; t++) {
      /* the intruder */
      let act = null, note = '';
      /* A goal that was stopped is tried again later, better disguised; PMF closes the first one for good. */
      const drop = why => {
        note = why; const k = st.tech; st.again[k] = (st.again[k] || 0) + 1; if (k !== 'cut' && !st.reached.includes(k) && st.again[k] < 3) st.queue.push(k);
        st.prog = 0; st.creds = false; st.blocks = 0; if (!st.queue.length) { st.left = true; return; }
        st.tech = st.queue.shift(); st.mode = st.again[st.tech] ? 'mimic' : st.mode === 'loud' ? 'quiet' : st.mode; st.wait = t + 1;
      };
      if (!st.left && t >= st.wait) {
        if (st.tech === 'cut' && st.pmf) drop('the frames no longer work because of PMF, he changes his objective');
        else if (st.tech === 'clone' && st.swap >= t - 1 && st.swap) drop('the device was disconnected, he changes his objective');
        else if (st.tech === 'twin' && st.block === t - 1 && st.block) { st.blocks++; if (st.blocks >= 2) drop('the evil twin was blocked again, he changes his objective'); else { st.no++; st.mode = NEXT[st.mode]; note = 'changes the address of the evil twin'; } }
        if (!st.left && t >= st.wait) {
          const go = st.tech === 'twin' && st.creds ? 'login' : st.tech;
          act = { tech: go, mode: st.mode, no: st.no }; if (st.firstBad === null) st.firstBad = t;
          st.prog += go === 'cut' ? { loud: 1, quiet: .88, mimic: .74 }[st.mode] : go === 'twin' ? { loud: 1, quiet: .85, mimic: .7 }[st.mode] : 1;
          note = (note ? note + '; ' : '') + TECH[go] + (go === 'login' || go === 'clone' ? '' : ', ' + MODE[st.mode]);
          if (go === 'twin' && st.prog >= 2.4) { st.creds = true; st.prog = 0; note += ': the password is obtained'; }
          else if (go === 'login' && st.prog >= 2 || go === 'cut' && st.prog >= 2.6 || go === 'clone' && st.prog >= 3) { st.reached.push(st.tech); drop(note+': the objective is achieved'); }
          else if (t % 4 === 0 && st.mode !== 'mimic' && go !== 'login') st.mode = NEXT[st.mode];
        }
      }
      if (act?.tech === 'cut') st.service -= { loud: 4, quiet: 3, mimic: 2 }[act.mode];
      if (st.pmf) st.service -= 1;
      hist.push({ t, act, note: note || (st.dev <= 0 ? 'the intruder is detained' : st.left ? 'left' : 'looking around') });
      /* the detector looks at the same five minutes */
      const q = C.rng(v, 1103, t), D = st.det ?? (st.det = { d: brought(v, cfg), id: 'a' }), rows = air(v, t, act && act.tech !== 'login' && act.tech !== 'clone' ? act : null), sc = K.mem(v, 'ssc' + [t, act?.tech, act?.mode, act?.no, D.id, JSON.stringify(cfg)].join(), () => D.d.rows(rows)), base = sc.filter((_, i) => rows[i].y === 'normal'), thr = st.factor === 1 && !D.cut ? D.d.t : D.cut ?? D.d.t, T = st.factor === 1 ? thr : K.mem(v, 'sth' + [D.id, st.factor, JSON.stringify(cfg)].join(), () => { const z = K.mem(v, 'scal' + D.id + JSON.stringify(cfg), () => D.d.rows(air(v, 0, null))); return M.threshold(z, Math.min(.05, cfg.alpha * st.factor)); });
      const by = new Map(); rows.forEach((r, i) => { if (sc[i] >= T) { if (!by.has(r.ta)) by.set(r.ta, []); by.get(r.ta).push({ r, s: sc[i] }); } });
      const inc = [...by].map(([ta, l]) => ({ id: t + '.' + ta, t, ta, alias: ta === 'TWIN' ? ta + act.no : /^(BUS|RND|HS|FK)/.test(ta) ? ta + '.' + t : ta, ssid: l[0].r.ssid, n: l.length, top: Math.max(...l.map(z => z.s)), rows: l.map(z => z.r), hot: l.sort((a, b) => b.s - a.s)[0].r })).sort((a, b) => b.n * b.top - a.n * a.top).slice(0, 5);
      const bad = rows.filter(r => C.isAttack(r.y)), hit = bad.length ? rows.filter((r, i) => C.isAttack(r.y) && sc[i] >= T).length / bad.length : null;
      /* complaints do not depend on the model */
      const call = [];
      if (act?.tech === 'cut' && q.chance(.8)) call.push({ id: t + 'c', bad: 'cut', text: `Ward ${S.ward}: the pumps showed “no connection” several times.`, more: 'The operator looked through the air near the ward: someone is forging the SMEREKA-IOT access point, the clients are disconnected by frames with code 7.' });
      if (act?.tech === 'twin' && q.chance(.45)) call.push({ id: t + 't', bad: 'twin', text: 'A doctor entered her password on a tablet, but the login page opened again.', more: 'The tablet was connected to a SMEREKA-MED access point that is not in the registry.' });
      if (act?.tech === 'clone' && q.chance(.75)) call.push({ id: t + 'p', bad: 'clone', text: `Pump ${S.pump} shows a different rate at the nurses’ station than on its screen.`, more: `Two transmitters work with the address of pump ${S.pump}. The radio fingerprint of one of them does not match the reference.` });
      if (act?.tech === 'login') call.push({ id: t + 'l', bad: 'twin', text: 'A doctor’s account was opened on an unfamiliar device.', more: 'The login was made with a password entered through a foreign access point.' });
      if (q.chance(call.length ? .25 : .5)) { const z = q.pick(NOISE); call.push({ id: t + 'n', text: z, more: 'An ordinary fault, there are no signs of an attack.' }); }
      const d = log[t - 1], now = { t, clock: clock(t), act, inc, call: q.mix(call), T, hit, service: Math.max(0, st.service), proof: { ...st.proof }, spot: st.spot, on: { pmf: st.pmf, notify: st.notified !== null }, factor: st.factor, ver: st.ver, det: D, rows: rows.length };
      out.push(now); if (d === undefined) break;
      /* decisions of the team */
      let left = POINTS; const res = []; now.res = res;
      const prove = k => { st.proof[k] = st.proof[k] ?? t; if (st.firstProof === null) st.firstProof = t; };
      for (const x of d) {
        const [op, arg] = x.split(':');
        if (op === 'chk') { const e = inc.find(z => z.ta === arg); if (!e || left < 1) continue; left--; const z = truth(e.rows); if (z.hostile) prove(z.hostile); st.extra.push(...e.rows); res.push({ x, text: z.text, bad: !!z.hostile }); continue; }
        if (op === 'ask') { const e = now.call.find(z => z.id === arg); if (!e || left < 1) continue; left--; if (e.bad) { prove(e.bad); if (act && act.tech !== 'login') st.extra.push(...rows.filter(r => C.isAttack(r.y))); } res.push({ x, text: e.more, bad: !!e.bad }); continue; }
        const A = ACT[op]; if (!A || left < A.c || op === 'pmf' && st.pmf || op === 'notify' && st.notified !== null || op === 'patrol' && !st.spot) continue; left -= A.c;
        const just = !A.proof || !!st.proof[A.proof]; let text = '';
        if (op === 'up' || op === 'down') { st.factor = Math.max(.25, Math.min(8, st.factor * (op === 'down' ? 2 : .5))); text = `From the next turn the budget is ${st.factor >= 1 ? '×' + st.factor : '÷' + 1 / st.factor} of the initial one.`; }
        if (op === 'learn') { if (!st.extra.some(r => C.isAttack(r.y))) { text = 'There is not a single confirmed attack window, there is nothing to train on.'; } else { st.ver++; const ex = st.extra.slice(), id = 'b' + st.ver + C.hash(...ex.map(r => r.t * 10000 + r.i)); st.det = K.mem(v, 'slearn' + id + JSON.stringify(cfg), () => { const d = relearn(v, D.d, ex, cfg.alpha); return { d, id, cut: d.t }; }); text = `The model is retrained on ${ex.length} checked windows. It works from the next turn.`; } }
        if (op.startsWith('rf-')) { const k = { 'rf-iot': 'cut', 'rf-med': 'twin', 'rf-pump': 'clone' }[op], on = act?.tech === k; if (on) prove(k); res.push({ x, bad: on, text: on ? { cut: 'Two different devices transmit in the name of SMEREKA-IOT.', twin: 'One of the SMEREKA-MED access points has an unknown fingerprint.', clone: `The fingerprint of pump ${S.pump} does not match the reference.` }[k] : 'All the fingerprints match the reference.' }); continue; }
        if (op === 'find') { const on = act && act.tech !== 'login' && (act.mode !== 'mimic' || q.chance(.75)); st.spot = on ? S.spots[2 - st.dev] : null; text = on ? `Source ${st.spot}. The guards have a lead.` : 'No foreign source is heard now.'; }
        if (op === 'patrol') { st.spot = null; st.dev--; st.prog = 0; st.creds = false; if (st.dev <= 0) { st.left = true; text = 'The guards seized the second device. The intruder is detained.'; } else { st.wait = t + 3; st.mode = NEXT[st.mode]; text = 'The guards seized the device. The intruder escaped.'; } }
        if (op === 'pmf') { st.pmf = true; st.service -= just ? 4 : 10; text = just ? 'PMF is on, two old pumps were switched to a cable.' : 'PMF was turned on without confirmed grounds. Two old pumps were left without a connection.'; }
        if (op === 'block') { const on = act?.tech === 'twin'; if (on) st.block = t; else st.service -= just ? 2 : 8; text = on ? 'The tablets no longer connect to this access point.' : 'There is no foreign access point now. The ban affected the cart with the mobile access point.'; if (!on) st.unjust++; }
        if (op === 'pwd') { if (st.creds) { st.creds = false; st.prog = 0; st.mode = NEXT[st.mode]; text = 'The passwords are changed. The stolen password no longer works.'; } else { st.service -= just ? 2 : 6; text = 'The staff got new passwords. None of the old ones had been stolen.'; } }
        if (op === 'swap') { const on = act?.tech === 'clone'; if (on) st.swap = t; else { st.service -= 8; st.unjust++; } text = on ? `Pump ${S.pump} is disconnected from the network, the rate is entered by hand.` : 'A healthy pump was disconnected. The nurses had to switch to manual control.'; }
        if (op === 'notify') { if (Object.keys(st.proof).length) { st.notified = t; text = 'The incident is registered, the evidence is attached.'; } else { st.service -= 4; st.unjust++; text = 'The report was returned: there is no confirmed evidence.'; } }
        if (!just && op !== 'block' && op !== 'swap') st.unjust++;
        res.push({ x, text, bad: false, weak: !just });
      }
      now.left = left; now.after = Math.max(0, st.service);
    }
    const over = log.length >= TURNS, serv = Math.max(0, st.service), lag = st.firstBad === null ? 0 : st.firstProof === null ? null : (st.firstProof - st.firstBad) * 5;
    const parts = { goal: Math.max(0, 40 - 20 * st.reached.length), service: Math.round(serv / 5), detect: lag === null ? 0 : Math.max(0, 20 - lag), care: Math.max(0, 10 - 3 * st.unjust), notify: st.notified === null ? 0 : st.notified - (st.firstProof ?? 0) <= 2 ? 10 : 6 };
    return { S, out, hist, st, over, lag, parts, score: Object.values(parts).reduce((a, b) => a + b, 0), turn: Math.min(TURNS, log.length + 1) };
  }
  /* The same night seen by another detector: share of hostile windows noticed on every turn. */
  const compare = (v, hist, cfg) => { const d = brought(v, cfg); return hist.map(h => { if (!h.act || h.act.tech === 'login' || h.act.tech === 'clone') return null; const rows = air(v, h.t, h.act), bad = rows.filter(r => C.isAttack(r.y)); return bad.length ? bad.filter(r => d.row(r) >= d.t).length / bad.length : null; }); };
  /* Two features that raised the score of the brightest window most, by sampled Shapley values. */
  const reason = (v, cfg, now, e) => K.mem(v, 'why' + [e.id, now.det.id, JSON.stringify(cfg)].join(), () => { const d = now.det.d, z = M.shapley(d.m.one, d.sc.one(e.hot), bg(v, d, now.det.id + JSON.stringify(cfg)), C.rng(v, 1104, C.hash(...[...e.id].map(c => c.charCodeAt(0)))), 40).phi; return d.feats.map((f, j) => [f, z[j]]).sort((a, b) => b[1] - a[1]).slice(0, 2).filter(q => q[1] > .02).map(q => C.FNAME[q[0]]); });
  const encode = (v, cfg, log) => { const s = JSON.stringify([1, v, cfg.kind, +cfg.alpha.toFixed(5), cfg.adv ? 1 : 0, cfg.effect ? 1 : 0, log]), b = new TextEncoder().encode(s); let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const decode = s => { try { const t = atob(String(s).trim().replace(/-/g, '+').replace(/_/g, '/')), a = JSON.parse(new TextDecoder().decode(Uint8Array.from(t, c => c.charCodeAt(0)))); if (a[0] !== 1 || !(a[1] >= 1 && a[1] <= 99) || !M.TRAIN[a[2]] || !(a[3] > 0 && a[3] < .2) || !Array.isArray(a[6]) || a[6].length > TURNS) return null; return { v: a[1], cfg: { kind: a[2], alpha: a[3], adv: !!a[4], effect: !!a[5] }, log: a[6].map(d => (Array.isArray(d) ? d : []).filter(x => typeof x === 'string' && x.length < 40).slice(0, 8)) }; } catch { return null; } };
  return { TURNS, POINTS, ROLES, GOAL, TECH, MODE, ACT, clock, run, compare, reason, encode, decode, brought, setup };
})();
if (typeof module !== 'undefined') module.exports = ShiftModel;
