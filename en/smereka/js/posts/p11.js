/* Post 11. The roof radio post: honest split, honest features, a threshold for the price of mistakes. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML, V = node ? require('../uav.js') : Uav;
  const SPLIT = [['rnd', 'Randomly', 'windows of one session get into both training and testing'], ['ses', 'By session', 'the model is tested only on sessions it has not seen']], MODEL = [['LR', 'Logistic regression'], ['RF', 'Random forest']];
  const GRID = Array.from({ length: 19 }, (_, i) => Math.round(5 * i + 5) / 100), HIDE = [['video', 'An aircraft that transmits video over ordinary Wi-Fi'], ['hop', 'An aircraft with a control channel that hops in frequency'], ['fiber', 'An aircraft controlled over optical fiber'], ['loud', 'An aircraft that flies far away and is heard weakly']];
  const PLACE = { 10: 'the surgical building', 4: 'Admissions', 1: 'the warehouse, where the duty officer is alone on the shift' };
  const make = v => K.mem(v, 'p11', () => ({ rows: V.make(v), k: [10, 4, 1][v % 3] }));
  /* Five parts: windows at random, or whole sessions with every kind of source in each part. */
  const parts = (v, s) => K.mem(v, 'p11f' + s, () => { const R = make(v).rows, r = C.rng(v, 1101); if (s === 'rnd') return R.map(() => r.int(0, 4)); const by = {}; for (const c of V.CLASS) r.mix([...new Set(R.filter(q => q.cls === c).map(q => q.session))]).forEach((q, i) => { by[q] = i % 5; }); return R.map(q => by[q.session]); });
  const vec = (r, f) => f.map(k => r[k]), feats = f => V.ALL.filter(k => f.includes(k)), id = (m, f, s) => [m, feats(f).join(), s].join('|');
  const cross = (v, m, f, s) => K.mem(v, 'p11c' + id(m, f, s), () => {
    const R = make(v).rows, F = parts(v, s), g = feats(f), S = Array(R.length);
    for (let q = 0; q < 5; q++) { const tr = R.filter((_, i) => F[i] !== q), y = tr.map(r => r.uav), sc = m === 'LR' ? M.scaler(tr, g) : null, z = sc ? M.logreg(sc.all(tr), y) : M.many(tr.map(r => vec(r, g)), y, 2, { trees: 60, min: 2, seed: [v, 1102, q] }); R.forEach((r, i) => { if (F[i] === q) S[i] = z.one(sc ? sc.one(r) : vec(r, g)); }); }
    return S;
  });
  const conf = (v, m, f, s, t = .5) => M.confusion(cross(v, m, f, s), make(v).rows.map(r => r.uav), t), cost = (v, a, t) => { const c = conf(v, a.m, a.f, a.s, t); return { ...c, cost: c.fp + make(v).k * c.fn }; }, best = (v, a) => GRID.map(t => [t, cost(v, a, t).cost]).sort((p, q) => p[1] - q[1])[0];
  const post = {
    n: 11, slug: 'post-11', lead: 'Cases of lectures 2 and 3', read: 'sections 1.4, 2.7, 3.2 and 3.7', lab: 1, time: 20, name: 'Drone or Wi-Fi', topic: 'Detecting UAVs by features of the radio environment',
    goal: 'Train a UAV detector and report its quality honestly.',
    blank: () => ({ see: 'control', no: 0, f: V.ALL.slice(), m: 'RF', s: 'rnd', log: [], t: .5, f1: '', hide: '' }), make, cross, conf, cost, best, GRID,
    warm: (v, a) => a.log.map(q => () => cross(v, q.m, q.f, q.s)), steps: (v, a) => [() => cross(v, a.m, a.f, a.s)], compare: v => [['RF', V.ALL, 'rnd'], ['RF', V.ALL, 'ses'], ['LR', V.SHAPE, 'ses'], ['RF', V.SHAPE, 'ses']].map(q => () => cross(v, ...q)),
    miss: (v, a) => !a.log.length ? 'Train and evaluate at least one model.' : a.f.length < 3 ? 'Keep at least three features.' : !a.log.some(q => id(q.m, q.f, q.s) === id(a.m, a.f, a.s)) ? 'You have changed the settings. Train and evaluate the model once more.' : a.f1 === '' ? 'Enter the F1 for the customer.' : !a.hide ? 'Say which aircraft the station will not hear.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), [t0, c0] = best(v, a), now = cost(v, a, a.t), hon = conf(v, a.m, a.f, 'ses'), x = U.read(a.f1), z = x > 1.5 ? x / 100 : x, bad = a.f.filter(k => !V.SHAPE.includes(k));
      return [
        { t: 'Split by session', ok: a.s === 'ses', w: 3, right: 'Windows of one session share the distance, antenna and background. With a random split the model recognizes the session, and the estimate is inflated' },
        { t: 'Without the level and the frequency', ok: !bad.length, w: 2, part: bad.length === 1 ? .5 : 0, right: 'The level depends on distance, the frequency on the occupied channel, not on the type of source' },
        { t: 'Threshold for the price of errors', ok: now.cost <= 1.12 * c0, w: 3, right: `A miss costs ${d.k} ${U.plural(d.k, 'false alarm', 'false alarms', 'false alarms')}. The lowest cost is ${U.num(c0)} at a threshold of ${U.num(t0, 2)}, with your threshold it is ${U.num(now.cost)}` },
        { t: 'Estimate for the customer', ok: z !== null && Math.abs(z - hon.f1) <= .012, w: 1, right: `F1 on new sessions: ${U.num(hon.f1, 2)}` },
        { t: 'What the station will not hear', ok: a.hide === 'fiber', w: 1, right: 'A drone flown over optical fiber transmits nothing over the air, so another sensor is needed' }];
    },
    brief: v => { const k = make(v).k; return `<p>There is a radio monitoring station on the roof of the hospital. It splits the recorded signal into windows and calculates eight numbers for each. A model has to be trained to tell UAV signals from Wi-Fi, BLE and background, so that people can be led to shelter in time.</p><p>The station is above ${PLACE[k]}. The management has decided that one missed target costs as much as <b>${k}</b> ${UI.plural(k, 'false alarm', 'false alarms', 'false alarms')}. Choose an honest test and a threshold for this price.</p>`; },
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v), off = x.done;
      x.tool.innerHTML = `<h3>What can be heard on the air</h3><div class="tabs" role="group" aria-label="Source">${V.CLASS.map(c => `<button type="button" data-c="${c}" aria-pressed="${a.see === c}">${U.cap(V.NAME[c])}</button>`).join('')}</div>
        <div class="two"><div><canvas id="p11c" width="560" height="360" role="img" aria-label="Spectrogram: 100 milliseconds horizontally, 84 megahertz vertically"></canvas><p class="hint">100 ms horizontally, 84 MHz vertically. <button type="button" id="p11n" class="link">Another window</button></p></div><div id="p11q"></div></div>
        <h3>Features for the model</h3><div class="feats"><fieldset ${off ? 'disabled' : ''}><legend>Description of the signal</legend>${V.SHAPE.map(f => box(f)).join('')}</fieldset><fieldset ${off ? 'disabled' : ''}><legend>Reception conditions</legend>${['center_mhz', 'level_dbfs'].map(f => box(f)).join('')}</fieldset></div>
        ${U.seg({ id: 'p11m', label: 'Model', options: MODEL, value: a.m, off })}${U.list({ id: 'p11s', label: 'How to set data aside for testing', options: SPLIT, value: a.s, off })}<p><button type="button" class="go" id="p11go" ${off ? 'disabled' : ''}>Train and evaluate</button></p><h3>Log of attempts</h3><div id="p11l"></div><div id="p11t"></div>`;
      function box(f) { return `<label><input type="checkbox" id="p11-${f}" data-f="${f}" ${a.f.includes(f) ? 'checked' : ''}><span><code>${f}</code>${V.FNAME[f]}</span></label>`; }
      const show = () => {
        const L = d.rows.filter(r => r.cls === a.see), q = L[(a.no * 47 + 3) % L.length], md = f => M.quantile(L.map(r => r[f]), .5), lo = f => M.quantile(L.map(r => r[f]), .05), hi = f => M.quantile(L.map(r => r[f]), .95);
        V.picture(U.$('#p11c', x.tool), q, C.rng(v, 1103, a.no, V.CLASS.indexOf(a.see)), U.ink); U.$('#p11q', x.tool).innerHTML = U.table(['Feature', 'This window', 'Usually'], V.SHAPE.map(f => [V.FNAME[f], U.num(q[f], V.DIG[f]), `${U.num(lo(f), V.DIG[f])} – ${U.num(hi(f), V.DIG[f])}`]))+'<p class="hint">Session '+(q.session)+', place '+(q.location)+'.</p>';
      };
      const log = () => {
        U.$('#p11l', x.tool).innerHTML = a.log.length ? U.table(['Attempt', 'Model', 'Split', 'Features removed', 'Precision of the alarms', 'Recall', 'F1'], a.log.map((q, i) => { const c = conf(v, q.m, q.f, q.s), z = V.ALL.filter(f => !q.f.includes(f)); return { cls: id(q.m, q.f, q.s) === id(a.m, a.f, a.s) ? 'now' : '', c: [i + 1, MODEL.find(m => m[0] === q.m)[1].toLowerCase(), SPLIT.find(s => s[0] === q.s)[1].toLowerCase(), z.length ? z.map(f => `<code>${f}</code>`).join(' ') : 'none', U.pct(c.precision), U.pct(c.recall), `<b>${U.num(c.f1, 3)}</b>`] }; })) : '<p class="hint">There have been no attempts yet. Start with a random split, then compare it with the split by session.</p>';
        const on = a.log.some(q => id(q.m, q.f, q.s) === id(a.m, a.f, a.s)), h = U.$('#p11t', x.tool); if (!on) { h.innerHTML = ''; return; }
        h.innerHTML = `<h3>Alarm threshold</h3>${U.range({ id: 'p11r', label: 'Raise an alarm when the probability is at least', min: .05, max: .95, step: .05, value: a.t, fmt: z => U.num(z, 2), off })}<div id="p11g" class="figs"></div><div id="p11p" class="plot"></div>`;
        const paint = () => { const c = cost(v, a, a.t); U.$('#p11g', x.tool).innerHTML = `<div><b>${U.num(c.fp)}</b>false windows</div><div><b>${U.num(c.fn)}</b>missed windows</div><div><b>${U.num(c.cost)}</b>cost: false + ${d.k} × missed</div>`; const pts = GRID.map(t => [t, cost(v, a, t).cost]), top = Math.max(...pts.map(p => p[1])) * 1.05; U.plot('#p11p', U.line({ label: 'Cost of errors depending on the threshold', x: [.05, .95], y: [0, top], h: 210, left: 52, xl: 'threshold', xt: [.1, .3, .5, .7, .9].map(t => [t, U.num(t, 1)]), series: [{ cls: 'own', pts }], refs: [{ x: a.t, t: 'your threshold' }] })); };
        paint(); U.$('#p11r', x.tool).oninput = e => { a.t = +(+e.target.value).toFixed(2); U.$('#p11r-o', x.tool).textContent = U.num(a.t, 2); x.save(); paint(); };
      };
      show(); log();
      U.$$('[data-c]', x.tool).forEach(b => b.onclick = () => { a.see = b.dataset.c; x.save(); U.$$('[data-c]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); show(); }); U.$('#p11n', x.tool).onclick = () => { a.no++; x.save(); show(); };
      const sync = () => { a.f = V.ALL.filter(f => U.$('#p11-' + f, x.tool).checked); a.m = U.radio(x.tool, 'p11m'); a.s = U.radio(x.tool, 'p11s'); x.save(); log(); }; U.$$('[data-f],[name=p11m],[name=p11s]', x.tool).forEach(e => e.onchange = sync);
      U.$('#p11go', x.tool).onclick = async () => { if (a.f.length < 3) { U.say('Keep at least three features.', 'bad'); return; } await U.busy(U.$('#p11l', x.tool), 'Training the model five times…', async () => { cross(v, a.m, a.f, a.s); }); if (!a.log.some(q => id(q.m, q.f, q.s) === id(a.m, a.f, a.s))) a.log = [...a.log, { m: a.m, f: a.f.slice(), s: a.s }].slice(-8); x.save(); log(); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.field({ id: 'p11f', label: 'Which F1 will you state to the customer?', value: a.f1, off: x.done }) + U.list({ id: 'p11h', label: 'Which aircraft will this station not hear at all?', options: HIDE, value: a.hide, off: x.done })+'<p class="hint">F1 is calculated before precision and recall are rounded. In your report, state how the data were split next to the F1. The alarm threshold will be taken from the instrument.</p>';
      x.form.oninput = () => { a.f1 = U.val(x.form, 'p11f'); a.hide = U.radio(x.form, 'p11h') ?? ''; x.save(); };
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, L = [['Your variant', a.m, a.f, a.s, 'now'], ['Forest, all the features, random split', 'RF', V.ALL, 'rnd', ''], ['Forest, all the features, by session', 'RF', V.ALL, 'ses', ''], ['Logistic regression, without the level and the frequency, by session', 'LR', V.SHAPE, 'ses', ''], ['Forest, without the level and the frequency, by session', 'RF', V.SHAPE, 'ses', 'best']], q = conf(v, 'RF', V.ALL, 'rnd').f1 - conf(v, 'RF', V.ALL, 'ses').f1;
      return U.table(['Model and test', 'Precision of the alarms', 'Recall', 'F1'], L.map(([n, m, f, s, c]) => { const z = conf(v, m, f, s); return { cls: c, c: [n, U.pct(z.precision), U.pct(z.recall), U.num(z.f1, 3)] }; }))+'<p>The random split added '+(U.num(q, 3))+' to the F1 of the forest. This is not the quality of the model but a recognized session: 40 windows of one recording have the same distance, receiver error and place. The customer is told the estimate on new sessions.</p><p>The more expensive a miss, the lower the threshold that pays off. There are more alarms, but fewer targets pass unnoticed. The prices in the expected losses, expression (1.5) of lecture 1, are set by the management, not by the model.</p><p>The data are the same as in the file <code>uav_windows_v'+(String(v).padStart(2, '0'))+'.csv</code> of Lab 1. A forest in the browser is trained slightly differently from scikit-learn, and the test folds are different, so the F1 differs in the second or third digit.</p>';
    }
  };
  P.push(post);
})();
