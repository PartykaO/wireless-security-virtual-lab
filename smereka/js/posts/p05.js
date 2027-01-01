/* Post 5. Radio fingerprint of infusion pumps: device defects against room effects. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, R = node ? require('../rf.js') : RF, M = node ? require('../ml.js') : ML;
  const NP = 6, NF = 8, SEEDS = node ? require('../seeds.js')[5] : Seeds[5];
  const make = v => K.mem(v, 'p5', () => {
    const r = C.rng(v, 501, SEEDS[v] ?? 0), batch = () => { const h = R.device(r); return { ...h, cfo: h.cfo * .4 }; }, pumps = Array.from({ length: NP }, batch), rooms = pumps.map(() => R.room(r));
    const near = q => { const k = r.uni(.85, 1.15), a = r.norm(0, .3), c = Math.cos(a), s = Math.sin(a); return { level: q.level + r.norm(0, 1.6), h1: [k * (q.h1[0] * c - q.h1[1] * s), k * (q.h1[0] * s + q.h1[1] * c)] }; };
    const burst = (hw, ch, tag) => Array.from({ length: NF }, () => ({ ...tag, ...R.measure(R.frame(hw, ch, r, r.uni(16, 27))) }));
    const ref = []; for (let d = 0; d < 4; d++) pumps.forEach((h, i) => ref.push(...burst(R.warm(h, r), near(rooms[i]), { dev: i, day: d })));
    const alien = Array.from({ length: 5 }, (_, i) => burst(R.warm(batch(), r), R.room(r), { dev: r.int(0, NP - 1) })).flat();
    const trip = pumps.flatMap((h, i) => burst(R.warm(h, r), R.room(r), { dev: i }));
    const [clone, moved] = r.mix([...Array(NP).keys()]), tonight = pumps.map((h, i) => { const w = R.warm(h, r); return burst(i === clone ? { ...batch(), cfo: w.cfo + r.norm(0, .15) } : w, i === moved ? R.room(r) : near(rooms[i]), { dev: i }); });
    return { ref, alien, trip, tonight, clone, moved };
  });
  const system = (v, f, days) => K.mem(v, 'p5s' + f.join() + days, () => {
    const d = make(v), m = R.model(d.ref.filter(q => q.day < days), f), dist = q => m.dist(q, q.dev), own = d.ref.filter(q => q.day === 3).map(dist);
    return { m, own, alien: d.alien.map(dist), trip: d.trip.map(dist), night: d.tonight.map(b => M.quantile(b.map(dist), .5)), acc: d.ref.filter(q => q.day === 3).filter(q => m.near(q)[0] === q.dev).length / (NP * NF) };
  });
  const rate = (l, t) => l.filter(z => z > t).length / l.length;
  /* A fair threshold: between the farthest own frames and the nearest foreign ones. */
  const fair = s => { const a = M.quantile(s.own, .95), b = M.quantile(s.alien, .1); return b > a ? Math.sqrt(a * b) : a; };
  const post = {
    n: 5, slug: 'post-5', read: 'підрозділи 5.2, 5.5 і 5.6', lab: 2, time: 20, name: 'Радіовідбиток насоса', topic: 'Інтелектуальна ідентифікація бездротових пристроїв і радіосигналів',
    goal: 'Знайти підроблений насос за вадами його передавача.',
    blank: () => ({ f: R.FEATS.slice(), days: 1, t: 3, trip: false, see: 0, clone: '' }), make, system, fair, SEEDS,
    miss: (v, a) => !a.f.length ? 'Залиште хоча б одну ознаку.' : a.clone === '' ? 'Назвіть підроблений насос.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), s = system(v, a.f, a.days), stab = a.f.filter(f => R.STABLE.includes(f)), room = a.f.filter(f => !R.STABLE.includes(f));
      return [
        { t: 'Без ознак, що описують палату', ok: !room.length, w: 3, right: 'Рівень сигналу і відбиття змінюються, щойно насос перевезуть' },
        { t: 'Вади передавача використано', ok: stab.length >= 3, w: 1, right: 'Самої частоти замало: порушник підлаштував її під справжній насос' },
        { t: 'Навчання за кілька днів', ok: a.days === 3, w: 2, right: 'За один день система не бачить, як насос змінюється від температури' },
        { t: 'Поріг', ok: rate(s.own, a.t) <= .05 && rate(s.alien, a.t) >= .9, w: 1, right: `Відхилено своїх ${U.pct(rate(s.own, a.t))}, чужих ${U.pct(rate(s.alien, a.t))}. Потрібно не більше 5\u00a0% і не менше 90\u00a0%` },
        { t: 'Підроблений насос', ok: Number(a.clone) === d.clone && a.clone !== '', w: 3, right: `Насос ${d.clone + 1}. Насос ${d.moved + 1} справжній, його перевезли в іншу палату` }];
    },
    brief: () => `<p>MAC-адресу інфузійного насоса скопіювати легко. Дрібні вади його передавача скопіювати значно важче: зсув несучої частоти, нерівне підсилення гілок I та Q, похибку кута між ними.</p><p>Уночі в мережі було шість насосів. Рівно один із них підроблений, і порушник підлаштував його частоту під справжню. Ще один насос медсестра перевезла в іншу палату. Налаштуйте систему, що розрізнить ці два випадки.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v);
      x.tool.innerHTML = `<div class="feats flat"><fieldset ${x.done ? 'disabled' : ''}><legend>За якими ознаками впізнавати</legend>${R.FEATS.map(f => `<label><input type="checkbox" id="p5-${f}" data-f="${f}" ${a.f.includes(f) ? 'checked' : ''}><span>${R.NAME[f]}</span></label>`).join('')}</fieldset></div>
        ${U.seg({ id: 'p5d', label: 'Навчити на записах', options: [[1, 'одного дня'], [3, 'трьох днів']], value: a.days, off: x.done })}<div id="p5v"></div>
        ${U.range({ id: 'p5t', label: 'Поріг відстані до еталона', min: .5, max: 12, step: .1, value: a.t, fmt: z => U.num(z, 1), off: x.done })}
        <h3>Шість насосів цієї ночі</h3><div id="p5n"></div>
        <div class="tabs" role="group" aria-label="Насос">${d.tonight.map((_, i) => `<button type="button" data-s="${i}" aria-pressed="${a.see === i}">Насос ${i + 1}</button>`).join('')}</div><div class="two"><div id="p5c" class="plot"></div><div id="p5q"></div></div>`;
      const paint = () => {
        const s = system(v, a.f, a.days), own = rate(s.own, a.t), al = rate(s.alien, a.t);
        U.$('#p5v', x.tool).innerHTML = `<div class="figs"><div class="${own > .05 ? 'over' : ''}"><b>${U.pct(own)}</b>своїх насосів помилково відхилено на четвертий день, треба до 5\u00a0%</div><div class="${al < .9 ? 'over' : ''}"><b>${U.pct(al)}</b>чужих адаптерів відхилено, ${U.pct(1 - al)} прийнято за своїх; відхиляти треба від 90\u00a0%</div><div class="${a.trip && rate(s.trip, a.t) > .1 ? 'over' : ''}"><b>${a.trip ? U.pct(rate(s.trip, a.t)) : '?'}</b>${a.trip ? 'своїх насосів відхилено після переїзду' : `<button type="button" id="p5m" ${x.done ? 'disabled' : ''}>Перевезти насоси в інші палати</button>`}</div></div>`;
        const b = U.$('#p5m', x.tool); if (b) b.onclick = () => { a.trip = true; x.save(); paint(); };
        U.$('#p5n', x.tool).innerHTML = U.bars(s.night.map((z, i) => ({ n: `Насос ${i + 1}`, v: Math.min(z, 14), t: U.num(z, 1) + (z > a.t ? ', чужий' : ', свій'), cls: z > a.t ? 'unk' : 'own' })), 14, 'Відстань до еталона', true);
        const i = a.see, ref = d.ref.filter(q => q.dev === i && q.day < 3), now = d.tonight[i];
        const mid = l => { const c = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; l.forEach(q => q.eq.forEach(([I, Q]) => { const k = I > 0 ? (Q > 0 ? 0 : 3) : (Q > 0 ? 1 : 2); c[k][0] += I; c[k][1] += Q; c[k][2]++; })); return c.map(q => [q[0] / q[2], q[1] / q[2]]); }, big = c => c.map(([I, Q], k) => [R.QP[k][0] + 4 * (I - R.QP[k][0]), R.QP[k][1] + 4 * (Q - R.QP[k][1])]);
        const A = big(mid(ref)), B = big(mid(now));
        U.plot(U.$('#p5c', x.tool), W => { const w = Math.min(W, 340), S = z => w / 2 + z * w / 2.9, path = c => 'M' + c.map(([I, Q]) => S(I).toFixed(1) + ' ' + S(-Q).toFixed(1)).join('L') + 'Z'; return `<svg width="${w}" height="${w}" role="img" aria-label="Сузір’я насоса ${i + 1}: еталон і ця ніч"><line class="grid" x1="0" x2="${w}" y1="${w / 2}" y2="${w / 2}"/><line class="grid" y1="0" y2="${w}" x1="${w / 2}" x2="${w / 2}"/>${now.slice(0, 3).flatMap(q => q.eq.filter((_, n) => n > 128)).map(([I, Q]) => `<circle class="mk dim" cx="${S(I).toFixed(1)}" cy="${S(-Q).toFixed(1)}" r="1.6"/>`).join('')}<path class="ln own" d="${path(A)}"/><path class="ln unk" stroke-dasharray="6 4" d="${path(B)}"/>${A.map(([I, Q]) => U.shape('sq', S(I), S(-Q), 5, 'own')).join('')}${B.map(([I, Q]) => U.shape('dot', S(I), S(-Q), 5, 'unk')).join('')}</svg>`; });
        const avg = (l, f) => { if (f === 'echoArg') { const sx = l.reduce((q, z) => q + Math.sin(z[f] * Math.PI / 180), 0), cx = l.reduce((q, z) => q + Math.cos(z[f] * Math.PI / 180), 0); return Math.atan2(sx, cx) * 180 / Math.PI; } return l.reduce((q, z) => q + z[f], 0) / l.length; };
        U.$('#p5q', x.tool).innerHTML = `<ul class="key"><li><i class="sq own"></i>еталон насоса ${i + 1}</li><li><i class="ci unk"></i>цієї ночі</li></ul>${U.table(['Ознака', 'Еталон', 'Цієї ночі'], R.FEATS.map(f => [R.NAME[f], U.num(avg(ref, f), f === 'echo' ? 2 : 1), U.num(avg(now, f), f === 'echo' ? 2 : 1)]))}<p class="hint">Кути фігури – середні точки сигналу. Їхнє відхилення від ідеального квадрата збільшено вчетверо.</p>`;
      };
      paint();
      U.$$('[data-f]', x.tool).forEach(e => e.onchange = () => { const f = R.FEATS.filter(q => U.$('#p5-' + q, x.tool).checked); if (!f.length) { e.checked = true; U.say('Потрібна хоча б одна ознака.', 'bad'); return; } a.f = f; x.save(); paint(); });
      U.$$('[name=p5d]', x.tool).forEach(e => e.onchange = () => { a.days = +U.radio(x.tool, 'p5d'); x.save(); paint(); });
      U.$('#p5t', x.tool).oninput = e => { a.t = +e.target.value; U.$('#p5t-o', x.tool).textContent = U.num(a.t, 1); x.save(); paint(); };
      U.$$('[data-s]', x.tool).forEach(b => b.onclick = () => { a.see = +b.dataset.s; x.save(); U.$$('[data-s]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); paint(); });
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.list({ id: 'p5a', label: 'Який насос підроблений?', options: Array.from({ length: NP }, (_, i) => [i, `Насос ${i + 1}`]), value: a.clone, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { a.clone = U.radio(x.form, 'p5a'); x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, d = make(v), all = system(v, R.FEATS, 3), one = system(v, R.FEATS, 1), sets = [['Ваша система', x.a.f, x.a.days, x.a.t], ['Усі ознаки, один день', R.FEATS, 1, null], ['Усі ознаки, три дні', R.FEATS, 3, null], ['Лише частота, три дні', ['cfo'], 3, null], ['Вади передавача, три дні', R.STABLE, 3, null]];
      return U.table(['Система', 'Поріг', 'Відхилено після переїзду', `Підробка, насос ${d.clone + 1}`, `Перевезений, насос ${d.moved + 1}`], sets.map(([n, f, day, t], i) => { const s = system(v, f, day), z = t ?? fair(s), w = k => s.night[k] > z ? 'чужий' : 'свій'; return { cls: i === 4 ? 'best' : i ? '' : 'now', c: [n, U.num(z, 1), U.pct(rate(s.trip, z)), w(d.clone), w(d.moved)] }; })) +
        `<p>Рівень сигналу й відбиття описують палату, а не насос. Система, яка на них зважає, після переїзду відхиляє ${U.pct(rate(all.trip, fair(all)))} кадрів справжніх насосів. А за записами одного дня вона не знає, як насос змінюється від температури, тому поріг доводиться ставити дуже високо${one.night[d.clone] > fair(one) ? '' : ', і підробка проходить'}.</p><p>Частоту порушник підлаштовує програмно. Дисбаланс амплітуд і фаз теж можна підробити цифровим спотворенням сигналу, але для цього треба точно виміряти саме цей насос. Тому разом ці ознаки надійніші за саму частоту.</p>`;
    }
  };
  P.push(post);
})();
