/* Post 3. Choosing a model and a threshold under an alarm budget. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const KINDS = ['LR', 'kNN', 'RF', 'HGB', 'MLP'], SEEDS = node ? require('../seeds.js')[3] : Seeds[3];
  const make = v => K.mem(v, 'p3', () => { const r = C.rng(v, 301), rows = K.campaign(v), perHour = Math.round(rows.filter(x => x.y === 'normal').length / 9 * 12), budget = r.pick([30, 40, 50, 60]); return { rows, perHour, budget, alpha: budget / perHour }; });
  const trained = (v, kind) => K.mem(v, 'p3' + kind, () => {
    const d = make(v), t0 = Date.now(), q = K.cross(kind, d.rows, C.BASE, K.byPlace, [v, 7]), full = M.fit(kind, d.rows, C.BASE, [v, 7]), t1 = performance.now(); full.rows(q.rows.slice(0, 1000));
    const ms = performance.now() - t1, y = q.rows.map(K.isA), n = K.normals(q.rows, q.scores), t = M.threshold(n, d.alpha);
    return { ...q, full, ms, y, n, t, pr: M.pr(q.scores, y), q: K.quality(q.rows, q.scores, t), took: Date.now() - t0 };
  });
  const at = (v, kind, t) => { const m = trained(v, kind), q = K.quality(m.rows, m.scores, t); return { ...q, hour: q.fpr * make(v).perHour }; };
  const night = v => K.mem(v, 'p3new', () => C.rowsOf(C.fresh(v, SEEDS[v] ? 130 + SEEDS[v] : 3, 4)));
  const real = (v, kind, t) => { const n = night(v), q = K.quality(n, trained(v, kind).full.rows(n), t); return { ...q, hour: q.fpr * n.filter(x => x.y === 'normal').length / 4 * 12 }; };
  const best = v => Math.max(...KINDS.map(k => trained(v, k).q.avg));
  /* Slider position 0..1000 moves over the sorted scores of normal windows, so both ends stay useful. */
  const toT = (v, kind, pos) => { const n = K.mem(v, 'p3s' + kind, () => [...trained(v, kind).n].sort((a, b) => b - a)), i = Math.round(Math.pow(pos / 1000, 3) * (n.length - 1)); return n[i] + 1e-9; };
  const post = {
    n: 3, slug: 'post-3', read: 'sections 3.2, 3.3, 3.7 and 3.8', lab: 1, time: 20, name: 'Model and threshold', topic: 'Machine learning for detecting anomalies and threats in wireless networks',
    goal: 'Choose a model and a threshold that leave the duty officer time to check the alarms.',
    blank: () => ({ run: false, kind: '', pos: 520, weak: '' }), make, trained, at, real, KINDS, toT, SEEDS,
    warm: (v, a) => a.run ? KINDS.map(k => () => trained(v, k)) : [], steps: v => KINDS.map(k => () => trained(v, k)), compare: v => KINDS.map(k => () => real(v, k, trained(v, k).t)),
    miss: (v, a) => !a.run ? 'Train the models.' : !a.kind ? 'Choose a model.' : !a.weak ? 'Say which attack the model misses most often.' : '',
    weakest: (v, a) => { const q = at(v, a.kind, toT(v, a.kind, a.pos)).rec; return C.ATTACKS.slice().sort((x, y) => q[x] - q[y]); },
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), q = at(v, a.kind, toT(v, a.kind, a.pos)), b = best(v), m = trained(v, a.kind), w = post.weakest(v, a), gap = q.rec[w[1]] - q.rec[w[0]];
      return [
        { t: 'Choice of model', ok: m.q.avg >= b - .025, w: 3, right: `With this budget the highest recall belongs to: ${KINDS.filter(k => trained(v, k).q.avg >= b - .025).map(k => M.MNAME[k]).join(', ')}` },
        { t: 'No more alarms than the budget', ok: q.hour <= d.budget * 1.02, w: 3, right: `The budget is ${d.budget} false alarms per hour, your threshold gives ${U.num(q.hour)}` },
        { t: 'The budget is used', ok: q.hour >= d.budget * .6 || q.avg >= m.q.avg - .01, w: 2, right: `Threshold ${U.num(m.t, 2)} gives ${U.num(at(v, a.kind, m.t).hour)} ${U.plural(Math.round(at(v, a.kind, m.t).hour), 'alarm', 'alarms', 'alarms')} and a recall of ${U.pct(m.q.avg)}` },
        { t: 'The weakest spot of the model', ok: a.weak === w[0] || gap < .02 && a.weak === w[1], w: 2, right: `${C.LABEL[w[0]]}: ${U.pct(q.rec[w[0]])} detected` }];
    },
    brief: v => { const d = make(v); return `<p>The data are already prepared as in module 2: without identifiers and the signal level, tested on another building. The sensor looks through about <b>${UI.num(d.perHour)}</b> ordinary windows per hour. The duty officer is ready to examine no more than <b>${d.budget}</b> false alarms per hour, which is ${UI.num(100 * d.budget / d.perHour, 2)}% of ordinary windows.</p><p>Train five models and set a threshold at which the duty officer keeps up and the model notices as much as possible.</p>`; },
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v);
      if (!a.run) { x.tool.innerHTML = `<div class="blank"><p>Each model will be trained three times: one building is left for testing each time.</p><button type="button" class="go" id="p3go">Train five models</button></div>`; U.$('#p3go', x.tool).onclick = async () => { await U.busy(x.tool, 'Training…', async say => { for (let i = 0; i < 5; i++) { await say('Training: '+M.MNAME[KINDS[i]], i / 5); trained(v, KINDS[i]); } }); a.run = true; x.save(); x.redraw(); }; return; }
      const cur = a.kind || 'LR', K5 = KINDS.map(k => [k, trained(v, k)]);
      x.tool.innerHTML = `${U.table(['Model', 'Deauthentication', 'Evil twin', 'Beacon flood', 'Mean', '1000 windows, ms', 'Numbers in the model'], K5.map(([k, m]) => ({ cls: k === a.kind ? 'now' : '', c: [cap(M.MNAME[k]), ...C.ATTACKS.map(q => U.pct(m.q.rec[q])), `<b>${U.pct(m.q.avg)}</b>`, U.num(m.ms, m.ms < 10 ? 1 : 0), U.num(m.full.size)] })), { cap: `Recall with a budget of ${d.budget} false alarms per hour` })}<p class="hint">Time: how many milliseconds your browser took to score 1,000 windows, measured once. Another device will give a different number.</p>
        ${U.seg({ id: 'p3k', label: 'Model', options: KINDS.map(k => [k, cap(M.MNAME[k])]), value: a.kind, off: x.done })}
        <h3>Recall and precision of the alarms</h3><p>Precision is the share of genuine ones among the alarms. The closer a curve is to the upper right corner, the better. Only this corner is shown.</p><div id="p3pr" class="plot"></div>
        <h3>Threshold</h3><p>Each tick is a window on which the model was tested. Windows to the right of the threshold become alarms.</p><div id="p3h" class="plot"></div>
        ${U.range({ id: 'p3t', label: 'Move the threshold', min: 0, max: 1000, step: 1, value: 1000 - a.pos, fmt: () => '', off: x.done || !a.kind })}<div id="p3n" aria-live="polite"></div>`;
      const curve = m => { const q = m.pr.points.filter(p => p[0] >= .5 && p[1] >= .5).map(p => [p[0], p[1]]); return q.length ? [[.5, q[0][1]], ...q] : [[.5, .5]]; };
      const pr = () => U.plot('#p3pr', U.line({ label: 'Recall–precision curves of five models', x: [.5, 1], y: [.5, 1], xt: [.5, .6, .7, .8, .9, 1].map(t => [t, U.pct(t)]), yt: [.5, .75, 1].map(t => [t, U.pct(t)]), xl: 'recall: share of windows with an attack that were noticed', series: K5.filter(([k]) => k !== a.kind).map(([k, m]) => ({ cls: 'dim', pts: curve(m) })).concat(a.kind ? [{ cls: 'own', pts: curve(trained(v, a.kind)) }] : []), marks: a.kind ? [(() => { const t = toT(v, a.kind, a.pos), c = M.confusion(trained(v, a.kind).scores, trained(v, a.kind).y, t); return { x: c.recall, y: c.precision, cls: 'own', shape: 'sq', r: 6, tip: `Your threshold: recall ${U.pct(c.recall)}, precision ${U.pct(c.precision)}` }; })()] : [] }));
      const hist = () => { if (!a.kind) { U.$('#p3h', x.tool).innerHTML = '<p class="hint">First choose a model.</p>'; U.$('#p3n', x.tool).innerHTML = ''; return; }
        const m = trained(v, a.kind), t = toT(v, a.kind, a.pos), lo = z => Math.log10(Math.max(1e-3, z) / Math.max(1e-3, 1 - z)), q = at(v, a.kind, t), r = C.rng(v, 303), pts = m.rows.map((w, i) => [w, lo(m.scores[i])]), nor = r.mix(pts.filter(p => p[0].y === 'normal')).slice(0, 700), X0 = -3, X1 = 3;
        U.plot('#p3h', W => { const L = 118, S = z => L + (Math.max(X0, Math.min(X1, z)) - X0) / (X1 - X0) * (W - L - 12), lanes = [['normal', nor, 'own'], ...C.ATTACKS.map(k => [k, pts.filter(p => p[0].y === k), 'foe'])], h = 34; return `<svg width="${W}" height="${lanes.length * h + 34}" role="img" aria-label="Model scores by type of window">${lanes.map(([k, l, c], i) => `<text class="note" x="0" y="${i * h + 24}">${{ normal: 'normal', deauth: 'deauth.', evil_twin: 'twin', beacon_flood: 'beacons' }[k]}</text><path class="tick ${c}" d="${l.map(p => `M${S(p[1]).toFixed(1)} ${i * h + 8}v22`).join('')}"/>`).join('')}<line class="ref" x1="${S(lo(t))}" x2="${S(lo(t))}" y1="2" y2="${lanes.length * h + 6}"/><text class="note" x="${S(lo(t)) + (lo(t) > 1 ? -6 : 6)}" y="${lanes.length * h + 18}" text-anchor="${lo(t) > 1 ? 'end' : 'start'}">threshold ${U.num(t, 3)}</text></svg>`; });
        U.$('#p3n', x.tool).innerHTML = `<div class="figs"><div class="${q.hour > d.budget * 1.02 ? 'over' : ''}"><b>${U.num(q.hour)}</b>false alarms per hour out of ${d.budget} allowed</div>${C.ATTACKS.map(k => `<div><b>${U.pct(q.rec[k])}</b>${C.LABEL[k]}</div>`).join('')}</div>`; };
      pr(); hist();
      U.$$('[name=p3k]', x.tool).forEach(e => e.onchange = () => { a.kind = U.radio(x.tool, 'p3k'); x.save(); x.redraw(); });
      const s = U.$('#p3t', x.tool); s.oninput = () => { a.pos = 1000 - s.value; x.save(); hist(); clearTimeout(s.h); s.h = setTimeout(pr, 150); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = '<p>'+(a.kind ? `Selected: ${M.MNAME[a.kind]}.` : 'No model is chosen yet.')+' This model and threshold will go with you to the Night shift. Until you complete this module, a default threshold is used there: 0.7% false alarms.</p>'+U.list({ id: 'p3w', label: 'Which attack does the chosen model miss most often?', options: C.ATTACKS.map(k => [k, C.LABEL[k][0].toUpperCase() + C.LABEL[k].slice(1)]), value: a.weak, off: x.done });
      U.$$('[name=p3w]', x.form).forEach(e => e.onchange = () => { a.weak = U.radio(x.form, 'p3w'); x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, t = toT(v, a.kind, a.pos);
      return U.table(['Model', 'Threshold', 'Recall in testing', 'Recall in the new building', 'False per hour'], [[`Yours: ${M.MNAME[a.kind]}`, a.kind, t], ...KINDS.map(k => [cap(M.MNAME[k])+', threshold by the budget', k, trained(v, k).t])].map(([n, k, z], i) => { const p = at(v, k, z), r = real(v, k, z); return { cls: i ? '' : 'now', c: [n, U.num(z, 3), U.pct(p.avg), U.pct(r.avg), U.num(r.hour)] }; }))+'<p>The numbers are different in the new building: it has other devices and another strength of attacks, and there may be several times more false alarms. So after installation the threshold is refined on site. A difference of one or two percent between models proves nothing, and with equal results the simpler or faster one is taken.</p><p>A threshold of 0.5 only looks convenient. What determines it is how many alarms a person has time to check. It is chosen on data the model did not see during training, but before the trial in the new building, otherwise the trial will no longer be honest.</p>';
    }
  };
  P.push(post);
})();
