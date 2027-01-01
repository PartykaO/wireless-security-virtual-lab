/* Post 1. Base rate: why a "99% accurate" system can flood the shift with false alarms. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core;
  const TASKS = {
    rule: ['Find an access point named SMEREKA-MED whose address is not in the registry', 'Check whether mandatory PMF is on at all access points', 'Warn that the RADIUS server certificate expires in 7 days', 'Find access points with firmware that has an announced vulnerability'],
    model: ['Notice an unusual rhythm of frames from a device not seen before', 'Find out whether the same transmitter is behind a familiar MAC address', 'Tell a slow series of forged frames from ordinary disconnections', 'Notice a gradual change in the behavior of hundreds of clients'],
    human: ['Switch off an access point in the operating room', 'Report an incident outside the hospital', 'Write in the conclusion that it is an attack, not a failure', 'Allow the model to be retrained on new data']
  };
  const WHO = [['rule', 'Rule'], ['model', 'Model'], ['human', 'Person']];
  function make(v) {
    return K.mem(v, 'p1', () => {
      for (let t = 0; ; t++) {
        const r = C.rng(v, 101, t), sensors = r.int(2, 5), tx = r.int(6, 12), V = sensors * tx * 720 * 8, A = r.int(16, 44), men = r.pick([1, 1, 2, 2, 3]), min = r.pick([4, 5, 6, 8, 10]), cap = Math.round(men * 480 / min);
        const offers = r.mix([{ tpr: .99, fpr: .01 }, { tpr: r.pick([.93, .95, .96]), fpr: .001 }, { tpr: r.pick([.82, .86, .88]), fpr: r.pick([.0001, .00015, .0002]) }, { tpr: r.pick([.3, .4, .45]), fpr: .00001 }]).map(o => { const f = (V - A) * o.fpr, h = A * o.tpr; return { ...o, f, h, all: f + h, prec: h / (f + h), fits: f + h <= cap }; });
        if (offers.some(o => Math.abs(o.all - cap) / cap < .15)) continue;
        const best = offers.map((o, i) => [o, i]).filter(([o]) => o.fits).sort((a, b) => b[0].tpr - a[0].tpr)[0][1];
        const ask = offers.findIndex(o => o.fpr === .01), tasks = r.mix(Object.entries(TASKS).flatMap(([w, l]) => r.mix(l).slice(0, 2).map(t => ({ t, w }))));
        return { sensors, tx, V, A, men, min, cap, offers, best, ask, tasks };
      }
    });
  }
  const near = (x, y, rel, abs = 0) => x !== null && Math.abs(x - y) <= Math.max(abs, rel * Math.abs(y));
  const post = {
    n: 1, slug: 'post-1', read: 'sections 1.4 and 1.6', lab: 1, time: 10, name: 'Should you trust a “99%” promise?', topic: 'Applying artificial intelligence to wireless network security tasks',
    goal: 'Choose the system whose alarms the shift can actually handle.',
    blank: () => ({ f: '', p: '', pick: '', who: {}, view: 0, tpr: .95, lf: -3 }), make,
    miss: (v, a) => a.f === '' || a.p === '' ? 'Enter both calculations.' : a.pick === '' ? 'Choose a system.' : make(v).tasks.some((_, i) => !a.who[i]) ? 'Distribute all six tasks.' : '',
    judge(v, a) {
      const d = make(v), o = d.offers[d.ask], U = node ? require('../ui.js') : UI, ok = d.tasks.filter((t, i) => a.who[i] === t.w).length;
      return [
        { t: 'False alarms per shift', ok: near(U.read(a.f), o.f, .05), w: 2, right: `(${U.num(d.V)} − ${d.A}) ordinary windows × ${U.num(o.fpr * 100)}% ≈ ${U.num(o.f)}` },
        { t: 'Precision of the alarms, formula (1.6)', ok: near(U.read(a.p), o.prec * 100, .15, .15), w: 2, right: `${U.num(o.h, 1)} of ${U.num(o.all)} ${U.plural(Math.round(o.all), 'alarms', 'alarms', 'alarms')}, that is ${U.num(o.prec * 100, 1)}%` },
        { t: 'Choice of system', ok: Number(a.pick) === d.best && a.pick !== '', w: 3, right: `System ${d.best + 1}: of those that fit into ${d.cap} checks it notices the most attacks` },
        { t: `Distribution of tasks: ${ok} of 6`, ok: ok >= 5, w: 3, part: ok / 6, right: d.tasks.map(t => `${t.t}: ${WHO.find(w => w[0] === t.w)[1].toLowerCase()}`).join('; ') }];
    },
    brief: v => { const d = make(v), U = UI; return `<p>The “Smereka” hospital is buying a system that looks for attacks in Wi-Fi. Four vendors promise different things. ${{ 2: 'Two sensors', 3: 'Three sensors', 4: 'Four sensors', 5: 'Five sensors' }[d.sensors]} listen to the air, and each one tracks ${d.tx} transmitters. Every 5 seconds the system scores a separate window for each transmitter, which adds up to <b>${U.num(d.V)}</b> windows in an 8-hour shift. Only <b>${d.A}</b> of them contain an attack; the rest are ordinary.</p><p>Checking one alarm takes ${d.min} min, and the shift has ${['one duty officer', 'two duty officers', 'three duty officers'][d.men - 1]}. In total <b>${d.cap}</b> ${U.plural(d.cap, 'alarm', 'alarms', 'alarms')} can be checked.</p><p>You need the system that notices the most attacks without raising more alarms per shift than the staff can check. Count genuine and false alarms together.</p>`; },
    tool(x) {
      const d = make(x.v), U = UI, a = x.a;
      x.tool.innerHTML = `<div class="tabs" role="group" aria-label="System">${d.offers.map((o, i) => `<button type="button" data-of="${i}" aria-pressed="${a.view === i}">System ${i + 1}</button>`).join('')}<button type="button" data-of="4" aria-pressed="${a.view === 4}">Your own numbers</button></div>
        <div class="two"><div><canvas id="p1f" width="600" height="600" role="img" aria-label="Ten thousand random windows of a shift"></canvas></div><div id="p1n"></div></div>
        <h3>Who should do each task</h3><p>Not everything should be given to a model. Part of the work is done more reliably by a simple rule, and some decisions must be made by a person.</p><div class="scroll"><table class="tb trio"><thead><tr><th scope="col">Task</th>${WHO.map(w => `<th scope="col">${w[1]}</th>`).join('')}</tr></thead><tbody>${d.tasks.map((t, i) => `<tr class="${x.done && a.who[i] !== t.w ? 'bad' : ''}"><th scope="row">${t.t}</th>${WHO.map(([k, n]) => `<td><input type="radio" name="p1w${i}" id="p1w${i}${k}" value="${k}" aria-label="${n}: ${U.esc(t.t)}" ${a.who[i] === k ? 'checked' : ''} ${x.done ? 'disabled' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      U.$$('.trio input', x.tool).forEach(e => e.onchange = () => { d.tasks.forEach((_, i) => { a.who[i] = U.radio(x.tool, 'p1w' + i); }); x.save(); });
      const own = () => ({ tpr: a.tpr, fpr: Math.pow(10, a.lf) }), cur = () => a.view === 4 ? own() : d.offers[a.view];
      const paint = () => {
        const o = cur(), cv = U.$('#p1f', x.tool), g = cv.getContext('2d'), col = U.ink, r = C.rng(x.v, 102, a.view), N = 10000, at = Math.max(1, Math.round(N * d.A / d.V)), hits = r.chance(o.tpr) ? at : Math.round(at * o.tpr), fa = Math.round((N - at) * o.fpr + (r.u() < ((N - at) * o.fpr) % 1 ? .5 : -.49)), cells = r.mix([...Array(N).keys()]);
        g.clearRect(0, 0, 600, 600); g.fillStyle = col('--own-soft'); for (let i = 0; i < N; i++) g.fillRect((i % 100) * 6 + .5, Math.floor(i / 100) * 6 + .5, 5, 5);
        const put = (c, fill, dia) => { const X = (c % 100) * 6 + 3, Y = Math.floor(c / 100) * 6 + 3, s = dia ? 11 : 6; g.beginPath(); if (dia) { g.moveTo(X, Y - s); g.lineTo(X + s, Y); g.lineTo(X, Y + s); g.lineTo(X - s, Y); } else g.arc(X, Y, s, 0, 7); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 2; g.strokeStyle = col('--ground'); g.stroke(); };
        cells.slice(at, at + Math.max(0, fa)).forEach(c => put(c, col('--unk'))); cells.slice(0, at).forEach((c, i) => put(c, col('--foe'), true));
        U.$('#p1n', x.tool).innerHTML = `<h3>10 000 random windows of a shift</h3><ul class="key"><li><i class="sq own"></i>ordinary window</li><li><i class="ci unk"></i>false alarm: ${U.num(Math.max(0, fa))}</li><li><i class="di foe"></i>window with an attack: ${at}</li></ul>
          <p>The system notices <b>${U.pct(o.tpr)}</b> of the windows with an attack. It marks an ordinary window by mistake in <b>${U.num(o.fpr * 100, o.fpr < .001 ? 3 : o.fpr < .01 ? 2 : 1)}%</b> of cases.</p>
          ${a.view === 4 ? U.range({ id: 'p1t', label: 'Attacks noticed', min: .2, max: .999, step: .001, value: a.tpr, fmt: z => U.pct(z, 1) }) + U.range({ id: 'p1l', label: 'False alarms on ordinary windows', min: -5, max: -1.5, step: .05, value: a.lf, fmt: z => U.num(100 * Math.pow(10, z), 3) + '%' })+'<p>That is <b>'+(U.num((d.V - d.A) * o.fpr + d.A * o.tpr))+'</b> alarms per shift. <b>'+(U.pct(d.A * o.tpr / ((d.V - d.A) * o.fpr + d.A * o.tpr), 1))+'</b> of them are genuine.</p>' : '<p class="hint">The picture shows only part of the shift. Calculate the totals for the task yourself, and use “Your own numbers” to see how they change.</p>'}`;
        if (a.view === 4) { const f = (id, k, fmt) => { const e = U.$('#' + id, x.tool); e.oninput = () => { a[k] = +e.value; x.save(); clearTimeout(f.t); f.t = setTimeout(() => { paint(); U.$('#' + id, x.tool)?.focus(); }, 120); U.$('#' + id + '-o', x.tool).textContent = fmt(+e.value); }; }; f('p1t', 'tpr', z => U.pct(z, 1)); f('p1l', 'lf', z => U.num(100 * Math.pow(10, z), 3) + '%'); }
      };
      U.$$('[data-of]', x.tool).forEach(b => b.onclick = () => { a.view = +b.dataset.of; x.save(); U.$$('[data-of]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); paint(); }); paint();
    },
    form(x) {
      const d = make(x.v), U = UI, a = x.a, o = d.offers[d.ask];
      x.form.innerHTML = U.field({ id: 'p1a', label: `How many false alarms per shift will system ${d.ask + 1} give?`, value: a.f, off: x.done }) + U.field({ id: 'p1b', label: `What is the precision of its alarms, that is, the share of genuine ones, %?`, value: a.p, off: x.done }) +
        U.list({ id: 'p1c', label: 'Which system should be installed?', options: d.offers.map((q, i) => [i, `System ${i + 1}`]), value: a.pick, off: x.done })+'<p class="hint">Calculate the precision from unrounded numbers of alarms and round only the answer. Assign the six tasks in the table of the instrument.</p>';
      x.form.oninput = () => { a.f = U.val(x.form, 'p1a'); a.p = U.val(x.form, 'p1b'); a.pick = U.radio(x.form, 'p1c') ?? ''; x.save(); };
    },
    review(x) {
      const d = make(x.v), U = UI;
      return U.table(['System', 'Attacks noticed', 'False per shift', 'Precision of the alarms', 'Can they be checked in time?'], d.offers.map((o, i) => ({ cls: i === d.best ? 'best' : '', c: [i + 1, U.pct(o.tpr), U.num(o.f), U.pct(o.prec, 1), o.fits ? 'yes' : 'no'] })))+'<p>An attack occurs in one window out of '+(U.num(d.V / d.A))+'. So even 1% of errors on ordinary windows gives tens of times more false alarms than genuine ones. The system with the fewest false alarms is not always the best either: it is silent because it misses most of the attacks.</p><p>A rule checks what can be described exactly: an address in the registry, a setting, an expiry date. A model looks for what is hard to describe. Decisions that stop treatment or have legal consequences stay with a person.</p>';
    }
  };
  P.push(post);
})();
