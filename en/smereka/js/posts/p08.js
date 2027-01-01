/* Post 8. Federated training of ten hospitals with poisoned updates. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const F = C.BASE, H = 10, ROUNDS = 10, HID = 12, SEEDS = node ? require('../seeds.js')[8] : Seeds[8];
  const NAMES = ['Bereza', 'Buk', 'Verba', 'Vilkha', 'Horobyna', 'Hrab', 'Lypa', 'Osyka', 'Topolia', 'Yasen'];
  const RULE = [['avg', 'Weighted mean (FedAvg)'], ['clip', 'Mean with clipping of large updates'], ['median', 'Coordinate-wise median'], ['trim', 'Mean without the two extremes on each side']];
  const QUEST = [['no', 'No: the coordinator sees only the sum, so it cannot check an individual update'], ['yes', 'Yes: secure aggregation only encrypts the channel'], ['norm', 'Yes, if each hospital itself reports the size of its update']];
  const TYPES = [['deauth', 'beacon_flood'], ['evil_twin', 'deauth'], ['evil_twin', 'beacon_flood']];
  const norm = u => Math.sqrt(u.reduce((s, x) => s + x * x, 0)), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const mean = (U, n) => { const N = n.reduce((a, b) => a + b, 0); return U[0].map((_, j) => U.reduce((s, u, i) => s + u[j] * n[i], 0) / N); };
  const AGG = { avg: mean, median: U => U[0].map((_, j) => { const s = U.map(u => u[j]).sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }), trim: U => U[0].map((_, j) => { let s = U.map(u => u[j]).sort((a, b) => a - b); if (s.length > 5) s = s.slice(2, -2); return s.reduce((a, b) => a + b, 0) / s.length; }), clip: (U, n) => { const z = U.map(norm), c = [...z].sort((a, b) => a - b)[z.length >> 1]; return mean(U.map((u, i) => z[i] > c ? u.map(x => x * c / z[i]) : u), n); } };
  const make = v => K.mem(v, 'p8', () => {
    const s0 = SEEDS[v] ?? 0, r = C.rng(v, 801, s0), order = r.mix([0, 1, 2, 0, 1, 2, 0, 1, 2, 0]), hosp = NAMES.map((n, k) => ({ n, kind: order[k], types: TYPES[order[k]] }));
    const rec = (k, types, tag) => { const q = C.rng(v, 802, s0, k, tag), at = q.mix([4, 24, 44]), plan = types.map((t, i) => ({ type: t, at: at[i], len: t === 'beacon_flood' ? 4 : 12, rate: Math.exp(q.uni(0, 2.3)), rssi: q.uni(-70, -44), ap: q.int(0, 2), targets: 1, open: q.chance(.5), vendor: q.pick([4, 9, 13, 21]), count: 6 })); return C.session([v, 9000 + k, tag, s0], { id: 300 + k, place: 10 + k, plan, clients: 6 }).rows; };
    hosp.forEach((h, k) => { h.rows = [...rec(k, h.types, 1), ...rec(k, h.types, 2)]; h.sees = Object.fromEntries(C.ATTACKS.map(t => [t, h.rows.filter(q => q.y === t).length])); });
    const ctrl = hosp.flatMap((_, k) => rec(k, C.ATTACKS, 9)), camp = s0 ? C.rowsOf(C.campaign(v, 40 + s0)) : K.campaign(v), sc = M.scaler(camp.filter(q => q.y === 'normal').slice(0, 900), F);
    const bad = r.mix(hosp.map((_, k) => k).filter(k => hosp[k].types.includes('deauth'))).slice(0, 3).sort((a, b) => a - b);
    const extra = [[3, -50, 0], [1.2, -60, 1]].flatMap(([rate, rssi, ap], i) => C.session([v, 9900 + i, s0], { id: 1, place: 1, plan: [{ type: 'deauth', at: 0, len: 60, rate, rssi, ap, targets: 1 }], clients: 0 }).rows).filter(q => q.y === 'deauth');
    const net = M.net([F.length, HID, 1], { seed: [v, 3 + s0 * 7] }), cx = sc.all(camp), cy = camp.map(K.isA); for (let e = 0; e < 8; e++) net.epoch(cx, cy, .01, 64);
    return { hosp, ctrl, bad, w0: net.get(), CX: sc.all(ctrl), X: hosp.map(h => sc.all(h.rows)), Y: hosp.map(h => h.rows.map(K.isA)), EX: sc.all(extra) };
  });
  const test = (v, w) => { const d = make(v), g = M.net([F.length, HID, 1], { seed: [1] }); g.set(w); const s = d.CX.map(x => g.one(x)); return K.quality(d.ctrl, s, M.threshold(K.normals(d.ctrl, s), .01)).rec; };
  /* One hospital trains the common model on its own records and returns only the change of weights. */
  function local(v, w, k, round) {
    const d = make(v), L = M.net([F.length, HID, 1], { seed: [v, 4, round, k] }); L.set(w); let X = d.X[k], Y = d.Y[k];
    if (d.bad.includes(k)) { Y = d.hosp[k].rows.map(q => q.y === 'deauth' ? 0 : K.isA(q)); X = [...X, ...d.EX, ...d.EX, ...d.EX]; Y = [...Y, ...Array(d.EX.length * 3).fill(0)]; }
    L.epoch(X, Y, .006, 32); return Array.from(L.get(), (x, j) => x - w[j]);
  }
  const run = (v, rule, out) => K.mem(v, 'p8r' + rule + out.slice().sort().join(), () => {
    const d = make(v), ks = d.hosp.map((_, k) => k).filter(k => !out.includes(k)); let w = d.w0; const hist = [test(v, w)];
    for (let t = 0; t < ROUNDS; t++) { const s = AGG[rule](ks.map(k => local(v, w, k, t)), ks.map(k => d.hosp[k].rows.length)); w = Float64Array.from(w, (x, j) => x + s[j]); hist.push(test(v, w)); }
    return hist;
  });
  const inspect = v => K.mem(v, 'p8i', () => { const d = make(v), U = d.hosp.map((_, k) => local(v, d.w0, k, 0)), b = test(v, d.w0); return U.map((u, k) => { const o = mean(U.filter((_, i) => i !== k), Array(H - 1).fill(1)), e = test(v, Float64Array.from(d.w0, (x, j) => x + u[j])); return { k, norm: norm(u), cos: dot(u, o) / norm(u) / norm(o), d: Object.fromEntries(C.ATTACKS.map(t => [t, e[t] - b[t]])) }; }); });
  const post = {
    n: 8, slug: 'post-8', read: 'sections 8.2 and 8.5', lab: 0, time: 20, name: 'Ten hospitals train one model', topic: 'Federated and distributed learning in wireless systems',
    goal: 'Find the hospitals whose updates poison the shared model.',
    blank: () => ({ out: [], rule: 'avg', log: [], q: '' }), make, run, inspect, SEEDS, RULE, NAMES, wait: 'Preparing the recordings of ten hospitals…',
    warm: (v, a) => [() => make(v), () => inspect(v), ...a.log.map(q => () => run(v, q.rule, q.out))], steps: (v, a) => [() => run(v, a.rule, a.out), () => run(v, 'avg', [])], compare: v => [...RULE.map(([r]) => () => run(v, r, [])), () => run(v, 'avg', make(v).bad)],
    miss: (v, a) => !a.log.length ? 'Run at least one training.' : !a.out.length ? 'Mark the hospitals whose updates must not be taken.' : !a.q ? 'Answer the question about secure aggregation.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), hit = a.out.filter(k => d.bad.includes(k)).length, wrong = a.out.length - hit, end = run(v, a.rule, a.out).at(-1).deauth, no = run(v, 'avg', []).at(-1).deauth;
      return [
        { t: 'Poisoned updates', ok: hit === d.bad.length && !wrong, w: 5, part: Math.max(0, hit - wrong) / d.bad.length, right: d.bad.map(k => NAMES[k]).join(', ')+': they have examples of deauthentication, but deauthentication is exactly what their update teaches the model not to notice' },
        { t: 'The model notices deauthentication again', ok: end >= .8, w: 3, right: `Without protection ${U.pct(no)}, with your decisions ${U.pct(end)}` },
        { t: 'Secure aggregation', ok: a.q === 'no', w: 2, right: QUEST[0][1] }];
    },
    brief: () => `<p>Ten hospitals of the region train a detector together. They do not share their recordings; the coordinator receives only the changes to the model’s parameters and averages them. At first the shared model noticed all three attacks well. After several rounds it almost stopped seeing deauthentication.</p><p>Someone is sending poisoned updates. Check whether robust averaging rules help and find those responsible. Keep in mind that not every hospital has seen all the attacks.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v;
      const d = make(v), I = inspect(v), pp = z => { const q = Math.round(100 * z) || 0; return (q > 0 ? '+' : '') + U.num(q)+'\u00a0pp'; }, sees = h => C.ATTACKS.filter(t => h.sees[t]).map(t => ({ deauth: 'deauthentication', evil_twin: 'evil twin', beacon_flood: 'beacon flood' }[t])).join(', ');
      x.tool.innerHTML = `<h3>Updates of the first round</h3><p>The coordinator applied each update separately and tested the model on the control set. The columns with the names of attacks show by how many points the recall changed. Mark the hospitals that have to be excluded.</p>
        ${U.table(['Exclude', 'Which attacks it has seen', 'Deauthentication', 'Evil twin', 'Beacon flood', 'Size of the update', 'Similarity to the rest'], I.map(q => ({ cls: x.done && d.bad.includes(q.k) ? 'bad' : '', c: [`<label class="ck"><input type="checkbox" id="p8x${q.k}" data-k="${q.k}" ${a.out.includes(q.k) ? 'checked' : ''} ${x.done ? 'disabled' : ''}>${NAMES[q.k]}</label>`, sees(d.hosp[q.k]), pp(q.d.deauth), pp(q.d.evil_twin), pp(q.d.beacon_flood), U.num(q.norm, 2), U.num(q.cos, 2)] })), { cls: 'chk' })}
        ${U.list({ id: 'p8r', label: 'How to combine the updates', options: RULE, value: a.rule, off: x.done })}<p><button type="button" class="go" id="p8go" ${x.done ? 'disabled' : ''}>Run 10 rounds</button></p><h3>Recall for deauthentication</h3><p class="hint">Look at each attack separately. The mean of the three could hide the fact that the model has stopped noticing one of them.</p><div id="p8c" class="plot"></div><div id="p8l"></div>`;
      const chart = () => {
        if (!a.log.length) { U.$('#p8c', x.tool).innerHTML = '<p class="hint">Run the first training without exclusions to see how the model deteriorates.</p>'; return; }
        const L = a.log.map(q => ({ ...q, h: run(v, q.rule, q.out) }));
        U.plot('#p8c', U.line({ label: 'Recall by round', x: [0, ROUNDS], y: [0, 1], h: 230, xl: 'round', yt: [0, .25, .5, .75, 1].map(q => [q, U.pct(q)]), xt: [0, 2, 4, 6, 8, 10].map(q => [q, q]), series: L.map((q, i) => ({ cls: i === L.length - 1 ? 'own' : 'dim', pts: q.h.map((z, t) => [t, z.deauth]) })) }));
        U.$('#p8l', x.tool).innerHTML = U.table(['Attempt', 'Rule', 'Excluded', 'Deauthentication', 'Evil twin', 'Beacon flood'], L.map((q, i) => ({ cls: i === L.length - 1 ? 'now' : '', c: [i + 1, RULE.find(r => r[0] === q.rule)[1], q.out.length ? q.out.map(k => NAMES[k]).join(', ') : 'nobody', U.pct(q.h.at(-1).deauth), U.pct(q.h.at(-1).evil_twin), U.pct(q.h.at(-1).beacon_flood)] })));
      };
      chart();
      U.$$('[data-k]', x.tool).forEach(e => e.onchange = () => { const o = U.$$('[data-k]:checked', x.tool).map(q => +q.dataset.k); if (o.length > 5) { e.checked = false; U.say('Without half of the hospitals joint training loses its meaning.', 'bad'); return; } a.out = o; x.save(); post.form(x); });
      U.$$('[name=p8r]', x.tool).forEach(e => e.onchange = () => { a.rule = U.radio(x.tool, 'p8r'); x.save(); post.form(x); });
      U.$('#p8go', x.tool).onclick = async () => { await U.busy(U.$('#p8c', x.tool), 'Ten hospitals are training…', async () => { run(v, a.rule, a.out); }); const k = q => q.rule + q.out.join(); if (!a.log.some(q => k(q) === k(a))) a.log = [...a.log, { rule: a.rule, out: a.out.slice() }].slice(-7); else a.log = [...a.log.filter(q => k(q) !== k(a)), { rule: a.rule, out: a.out.slice() }]; x.save(); chart(); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = '<p>Excluded: '+(a.out.length ? a.out.map(k => NAMES[k]).join(', ') : 'nobody')+'. Rule: '+(U.low(RULE.find(r => r[0] === a.rule)[1]))+'.</p>'+U.list({ id: 'p8q', label: 'The coordinator wants to turn on secure aggregation. Will it still be able to check every update?', options: QUEST, value: a.q, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { a.q = U.radio(x.form, 'p8q') ?? ''; x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, d = make(v), a = x.a, L = [['Your decision', a.rule, a.out, 'now'], ...RULE.map(([k, n]) => [n+', all ten', k, [], '']), ['Mean without the poisoned ones', 'avg', d.bad, 'best']];
      return U.table(['Training', 'Deauthentication', 'Evil twin', 'Beacon flood'], L.map(([n, r, o, c]) => { const e = run(v, r, o).at(-1); return { cls: c, c: [n, U.pct(e.deauth), U.pct(e.evil_twin), U.pct(e.beacon_flood)] }; }))+'<p>In your report, explain why the mean recall over the three attacks would hide the decline of one of them.</p><p>Some of the honest participants also worsen the detection of deauthentication: there was no such attack in their network, and the model gradually forgets it. A poisoned update is different: the hospital has examples of the attack, and yet the model stops seeing it after this update. Besides, the update is larger in size.</p><p>The median and the trimmed mean reject single extreme values well, but they do not help here: only four honest participants have seen deauthentication, while the three conspirators and those who have not seen it pull the model the other way. The best of the robust rules gave '+(U.pct(Math.max(...['clip', 'median', 'trim'].map(r => run(v, r, []).at(-1).deauth))))+', training without the poisoned updates gave '+(U.pct(run(v, 'avg', d.bad).at(-1).deauth))+'. In the example of lecture 8 the median and the trimmed mean helped because only 4 clients out of 20 had switched the labels there.</p>';
    }
  };
  P.push(post);
})();
