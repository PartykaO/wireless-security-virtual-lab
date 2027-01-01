/* Post 6. The detector on duty: firmware change, moved sensor or a real attack? */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const F = C.BASE, SEG = 24, CUT = 18, KINDS = ['steer', 'attack', 'sensor'], SEEDS = node ? require('../seeds.js')[6] : Seeds[6];
  const CAUSE = [['steer', 'After an update the access points themselves disconnect some of the clients to relieve the channel'], ['attack', 'Someone has been disconnecting clients from one access point for a long time by forging its frames'], ['sensor', 'The sensor was moved and hears the access points more weakly'], ['luck', 'Nothing has changed, it is a random fluctuation']];
  const ACT = [['none', 'Leave the model alone, keep watching'], ['respond', 'Leave the model alone, respond to the attack'], ['up', 'Raise the threshold so that there are as many alarms as before'], ['all', 'Retrain on all the new windows, labeling them as normal'], ['checked', 'Retrain on new windows that an analyst has checked']];
  const RIGHT = { steer: 'checked', attack: 'respond', sensor: 'none' };
  /* Two hours of duty: 24 segments of five minutes, the same access points all the time. */
  const make = v => K.mem(v, 'p6', () => {
    const kind = KINDS[v % 3], s0 = SEEDS[v] ?? 0, r = C.rng(v, 601, s0), cut = r.int(11, 13), segs = [], world = [v, 8200 + s0];
    /* The forged frames come from another place, so their level differs from the beacons of the attacked access point. */
    const own = C.session([v, 8200 + s0, 0], { id: 0, place: 5, clients: 7, world, wins: 1 }).aps[0].rssi, far = own > -62 ? own - 10 : own + 12;
    for (let i = 0; i < SEG; i++) {
      const on = i >= cut, plan = [], q = C.rng(v, 602, s0, i);
      if (i === 3 || i === 8) plan.push({ type: i === 3 ? 'evil_twin' : 'deauth', at: q.int(5, 30), len: 9, rate: 5, rssi: q.uni(-65, -45), ap: 0, open: true, vendor: 9 });
      if (kind === 'steer' && (i === cut + 2 || i === cut + 4)) plan.push({ type: 'deauth', at: q.int(4, 20), len: 24, rate: q.uni(.6, 1.2), rssi: q.uni(-66, -44), ap: 1, targets: 1 });
      if (kind === 'attack' && on && i < CUT) plan.push({ type: 'deauth', at: 0, len: 60, rate: q.uni(.7, 1.5), rssi: far, ap: 0, targets: 1 });
      if (i >= CUT) plan.push(i % 2 ? { type: 'deauth', at: q.int(4, 20), len: 24, rate: q.uni(.6, 1.4), rssi: kind === 'attack' ? far : q.uni(-66, -44), ap: kind === 'attack' ? 0 : 1, targets: 1 } : { type: 'evil_twin', at: q.int(5, 20), len: 14, rssi: q.uni(-65, -45), open: q.chance(.5), vendor: 13 });
      const o = { id: 200 + i, place: 5, plan, clients: 7, cart: 0 };
      if (kind === 'steer' && on) o.steer = .3; if (kind === 'sensor' && on) o.shift = -14;
      segs.push(C.session([v, 8200 + s0, i], { ...o, world, wins: 60 }).rows.map(x => ({ ...x, seg: i })));
    }
    return { kind, cut, segs };
  });
  const det = v => K.detector(v);
  const scored = v => K.mem(v, 'p6s', () => { const d = det(v); return make(v).segs.map(s => { const z = d.rows(s); return s.map((r, i) => ({ r, s: z[i], al: z[i] >= d.t })); }); });
  const drift = v => K.mem(v, 'p6d', () => { const d = make(v), a = d.segs.slice(0, d.cut).flat(), b = d.segs.slice(d.cut, CUT).flat(); return F.map(f => [f, M.psi(a.map(r => r[f]), b.map(r => r[f]))]).sort((x, y) => y[1] - x[1]); });
  /* Alarms of one transmitter during a segment make one incident. */
  const incidents = v => K.mem(v, 'p6i', () => { const d = make(v), m = new Map(); scored(v).slice(d.cut, CUT).forEach((s, i) => s.filter(x => x.al).forEach(x => { const k = (i + d.cut) + '/' + x.r.ta; if (!m.has(k)) m.set(k, { seg: i + d.cut, ta: x.r.ta, ssid: x.r.ssid, rows: [], top: 0 }); const q = m.get(k); q.rows.push(x.r); q.top = Math.max(q.top, x.s); })); return [...m.values()].sort((a, b) => b.rows.length * b.top - a.rows.length * a.top); });
  const outcome = (v, act) => K.mem(v, 'p6o' + act, () => {
    const d = make(v), base = det(v), ev = d.segs.slice(CUT).flat(), nw = d.segs.slice(d.cut, CUT), flat = nw.flat(), k = Math.ceil(nw.length / 2), early = nw.slice(0, k).flat(), late = nw.slice(k).flat();
    let f = base.row, t = base.t;
    if (act === 'up') t = Math.max(base.t, M.threshold(flat.map(base.row), base.alpha));
    if (act === 'all' || act === 'checked') {
      const mark = act === 'all' ? r => ({ ...r, y: 'normal' }) : r => r, m = M.fit('HGB', [...base.train, ...flat.map(mark)], F, [v, 7]), half = M.fit('HGB', [...base.train, ...early.map(mark)], F, [v, 7]);
      f = m.row; t = Math.max(M.threshold(late.map(mark).filter(r => r.y === 'normal').map(half.row), base.alpha), .02); if (act === 'checked') t = Math.min(t, Math.max(base.t, .5));
    }
    const q = K.quality(ev, ev.map(f), t, ['deauth', 'evil_twin']); return { ...q, hour: q.fpr * ev.filter(r => r.y === 'normal').length / (SEG - CUT) * 12 };
  });
  const clock = i => { const m = 22 * 60 + i * 5; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const post = {
    n: 6, slug: 'post-6', read: 'sections 6.5–6.7 and 7.4', lab: 3, time: 20, name: 'The model on duty', topic: 'Intelligent intrusion detection and prevention systems in wireless networks',
    goal: 'Work out why the alarm pattern changed and decide whether to touch the model.',
    blank: () => ({ inc: 0, cause: '', act: '' }), make, outcome, drift, scored, incidents, SEEDS, RIGHT, ACT, late: true, wait: 'Training the detector and looking through two hours of traffic…',
    warm: v => [() => det(v), () => make(v), () => scored(v), () => drift(v), () => incidents(v)], compare: v => ACT.filter(q => q[0] !== 'respond').map(q => () => outcome(v, q[0])),
    miss: (v, a) => !a.cause ? 'Name the cause of the change.' : !a.act ? 'Choose what to do with the model.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), top = drift(v)[0];
      return [
        { t: 'Cause of the change', ok: a.cause === d.kind, w: 5, right: CAUSE.find(c => c[0] === d.kind)[1]+'. The feature that changed the most is “'+(C.FNAME[top[0]])+'”, PSI '+(U.num(top[1], 2)) },
        { t: 'Action', ok: a.act === RIGHT[d.kind], w: 5, part: a.act === 'none' && d.kind === 'attack' ? .4 : 0, right: ACT.find(c => c[0] === RIGHT[d.kind])[1] }];
    },
    brief: v => `<p>The detector has been on duty since 22:00. At about ${clock(make(v).cut)} the picture changed. Before touching the model you need to understand the cause: an attack, a change in the network and a moved sensor look similar on the chart but need different actions.</p><p>Compare the alarms, the features and the frames, and then decide what to do until morning.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v);
      const S = scored(v).slice(0, CUT), per = S.map(s => s.filter(q => q.al).length * 12), I = incidents(v).slice(0, 5), cur = I[Math.min(a.inc, I.length - 1)], bud = Math.round(det(v).alpha * 500 * 12);
      x.tool.innerHTML = `<h3>Alarms per hour</h3><div id="p6a" class="plot"></div><p class="hint">The budget of ${bud} alarms per hour is ${U.num(100 * det(v).alpha, 1)}% of the 6,000 windows that this sensor looks through in an hour. Module 3 uses another recording and has its own budget.</p><h3>Frames the sensor hears in five minutes</h3><div id="p6f" class="plot"></div><h3>How the features changed after ${clock(d.cut)}</h3><p>PSI compares the distribution of a feature before and after. A change of up to 0.1 is insignificant, above 0.25 it is substantial.</p><div id="p6p"></div>
        <h3>The most noticeable incidents after ${clock(d.cut)}</h3>${cur ? `<div class="tabs" role="group" aria-label="Incident">${I.map((q, i) => `<button type="button" data-i="${i}" aria-pressed="${cur === q}">${clock(q.seg)}, ${U.who(v, q.ta)}</button>`).join('')}</div><div id="p6i"></div>` : '<p class="hint">There were no incidents.</p>'}`;
      const top = Math.max(120, ...per) * 1.12;
      U.plot('#p6a', U.line({ label: 'Alarms per hour in five-minute intervals', x: [0, CUT], y: [0, top], h: 210, left: 46, xt: [0, 3, 6, 9, 12, 15, 18].map(i => [i, clock(i)]), series: [{ cls: 'own', step: true, area: true, pts: [...per.map((p, i) => [i, p]), [CUT, per.at(-1)]] }], refs: [{ y: bud, t: `budget ${bud}` }], marks: per.map((p, i) => ({ x: i + .5, y: p, r: 4, cls: 'own', shape: 'sq', tip: `${clock(i)}: ${p / 12} ${U.plural(p / 12, 'alarm', 'alarms', 'alarms')} in 5 min` })) }));
      const vol = d.segs.slice(0, CUT).map(s => s.reduce((q, r) => q + r.n_frames, 0) / 1000), vm = Math.max(...vol) * 1.15;
      U.plot('#p6f', U.line({ label: 'Frames in five-minute intervals', x: [0, CUT], y: [0, vm], h: 130, left: 46, xt: [0, 6, 12, 18].map(i => [i, clock(i)]), yt: [[0, '0'], [Math.floor(vm / 5) * 5 || Math.floor(vm), `${Math.floor(vm / 5) * 5 || Math.floor(vm)} k`]], series: [{ cls: 'own', step: true, pts: [...vol.map((p, i) => [i, p]), [CUT, vol.at(-1)]] }] }));
      U.$('#p6p', x.tool).innerHTML = U.bars(drift(v).slice(0, 5).map(([f, z]) => ({ n: C.FNAME[f], v: Math.min(z, 1.2), t: U.num(z, 2), cls: z > .25 ? 'unk' : 'dim' })), 1.2);
      const card = () => {
        if (!cur) return; const de = cur.rows.filter(r => r.n_deauth), row = (de.length ? de : cur.rows)[0], fr = cur.rows.flatMap(r => C.framesAgain(r)), kick = fr.filter(f => f.st === 12), bea = fr.filter(f => f.st === 8), av = l => { const q = l.filter(f => !Number.isNaN(f.rssi)); return q.length ? q.reduce((s, f) => s + f.rssi, 0) / q.length : NaN; }, why = [...new Set(kick.map(f => f.reason))].join(', ');
        U.$('#p6i', x.tool).innerHTML = U.table(['What can be seen', 'Value'], [['Windows with an alarm', cur.rows.length], ['Network', U.esc(cur.ssid || 'no name')], ['Deauthentication frames', kick.length + (why ? `, reason code ${why}` : '')], ['Level of these frames', kick.length ? U.num(av(kick), 1)+' dBm' : 'none'], ['Level of the beacons of the same address', bea.length ? U.num(av(bea), 1)+' dBm' : 'none'], ['Access points affected by alarms in these five minutes', new Set(scored(v)[cur.seg].filter(q => q.al && q.r.n_deauth).map(q => q.r.ta)).size]]) + U.frames(row);
      };
      card(); U.$$('[data-i]', x.tool).forEach(b => b.onclick = () => { a.inc = +b.dataset.i; x.save(); x.redraw(); });
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.list({ id: 'p6c', label: 'What happened?', options: CAUSE, value: a.cause, off: x.done }) + U.list({ id: 'p6b', label: 'What should be done with the model?', options: ACT, value: a.act, off: x.done })+'<p class="hint">Reason code 4: the client was silent for a long time. Code 5: the access point is overloaded. Code 7: a frame from a client that is not associated.</p>';
      U.$$('input', x.form).forEach(e => e.onchange = () => { a.cause = U.radio(x.form, 'p6c') ?? ''; a.act = U.radio(x.form, 'p6b') ?? ''; x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, k = make(v).kind, text = { steer: 'The frames with code 5 are sent by the access points themselves: their level is the same as that of their beacons, and the alarms affected all the access points at once. To the model this looks like an attack, because there was nothing like it in the training recordings. If you raise the threshold, it will miss real attacks. If you retrain it on all the new windows, together with the ordinary frames it will also learn the slow attack hidden among them. This is data poisoning.', attack: 'The alarms concern one access point. The reason code is 7, and the level of the forged frames does not match the level of its beacons: another transmitter sends them. The distribution of the features has changed little, the model works correctly. Retraining on these windows would teach it not to notice the attack.', sensor: 'The sensor hears the access points more weakly, so there are fewer frames in a window, and the PSI has grown. But the model still notices attacks, and hardly any false alarms were added. A large PSI only means “the data have changed”, not “the model is broken”. Test it on control attacks and keep it in operation.' }[k];
      return '<p>This is how the last half hour would have gone with each decision. During this time there were three slow series of deauthentication and three evil twins.</p>'+U.table(['Decision', 'False per hour', 'Deauthentications noticed', 'Evil twins noticed'], ACT.filter(q => k === 'attack' ? q[0] !== 'none' : q[0] !== 'respond').map(([p, n]) => { const o = outcome(v, p === 'respond' ? 'none' : p); return { cls: p === RIGHT[k] ? 'best' : p === a.act ? 'now' : '', c: [n, U.num(o.hour), U.pct(o.rec.deauth), U.pct(o.rec.evil_twin)] }; }))+'<p>'+(text)+'</p>';
    }
  };
  P.push(post);
})();
