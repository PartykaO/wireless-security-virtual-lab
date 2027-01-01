/* Post 13. A source type the model has never met: the answer "I do not know", then groups of the unknown windows. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML, V = node ? require('../uav.js') : Uav;
  const F = V.SHAPE, HID = (node ? require('../seeds.js') : Seeds)[13] ?? {}, WHY = [['must', 'Вона завжди вибирає один із відомих типів, навіть якщо не підходить жоден'], ['weak', 'Сигнал був заслабкий, щоб виміряти ознаки'], ['few', 'У лісі замало дерев']], TYPE = ['control', 'video', 'wifi', 'ble'];
  const hidden = v => HID[v] ?? (v % 2 ? 'control' : 'ble');
  const make = (v, h = hidden(v)) => K.mem(v, 'p13' + h, () => {
    const R = V.make(v), kn = R.filter(r => r.cls !== h), neu = R.filter(r => r.cls === h), cl = V.CLASS.filter(c => c !== h), g = C.rng(v, 1301, V.CLASS.indexOf(h)), keep = new Set(cl.flatMap(c => g.mix([...new Set(kn.filter(r => r.cls === c).map(r => r.session))]).slice(0, 4)));
    const tr = kn.filter(r => !keep.has(r.session)), old = kn.filter(r => keep.has(r.session)), vec = r => F.map(k => r[k]), m = M.many(tr.map(vec), tr.map(r => cl.indexOf(r.cls)), 4, { trees: 80, seed: [v, 1302] }), see = r => { const p = m.all(vec(r)), k = p.indexOf(Math.max(...p)); return { ...r, p: p[k], say: cl[k] }; };
    return { h, cl, base: tr.map(r => see(r).p).sort((p, q) => p - q), neu: neu.map(see), old: old.map(see) };
  });
  /* Zero means the usual closed classifier: it always answers. */
  const cut = (d, q) => !q ? 0 : d.base[Math.min(d.base.length - 1, Math.floor(q / 100 * d.base.length))], part = (l, t) => l.filter(r => r.p < t).length / l.length, at = (v, q, h) => { const d = make(v, h), t = cut(d, q); return { t, neu: part(d.neu, t), old: part(d.old, t) }; }, good = z => z.neu >= .7 && z.old <= .3;
  /* DBSCAN on two features in a logarithmic scale; a group needs eight neighbours within the radius. */
  const xy = r => [Math.log10(r.hops_per_s + 1), Math.log10(r.burst_ms)];
  function dbscan(Q, e, min = 8) {
    const n = Q.length, L = Array(n).fill(-2), near = i => { const o = []; for (let j = 0; j < n; j++) { const a = Q[i][0] - Q[j][0], b = Q[i][1] - Q[j][1]; if (a * a + b * b <= e * e) o.push(j); } return o; }; let c = 0;
    for (let i = 0; i < n; i++) { if (L[i] !== -2) continue; const s = near(i); if (s.length < min) { L[i] = -1; continue; } L[i] = c; for (let k = 0; k < s.length; k++) { const j = s[k]; if (L[j] === -1) L[j] = c; if (L[j] !== -2) continue; L[j] = c; const t = near(j); if (t.length >= min) for (const q of t) if (L[q] < 0) s.push(q); } c++; }
    return L;
  }
  const groups = (v, q, e) => K.mem(v, `p13g${q}|${e}`, () => {
    const d = make(v), t = cut(d, q), W = [...d.neu.map(r => ({ ...r, neu: 1 })), ...d.old].filter(r => r.p < t), L = dbscan(W.map(xy), e), n = Math.max(-1, ...L) + 1, G = Array.from({ length: n }, (_, k) => W.filter((_, i) => L[i] === k)).map(l => ({ l, share: l.filter(r => r.neu).length / l.length, of: l.filter(r => r.neu).length / Math.max(1, W.filter(r => r.neu).length) })).sort((p, z) => z.l.length - p.l.length);
    return { W, G, lone: L.filter(z => z < 0).length, id: W.map(r => G.findIndex(g => g.l.includes(r))) };
  });
  const post = {
    n: 13, slug: 'post-13', lead: 'Кейс лекції 5', read: 'підрозділи 3.5, 5.1 і 5.6', lab: 2, time: 20, name: 'Такого сигналу я не знаю', topic: 'Розпізнавання невідомого типу передавача',
    goal: 'Навчити класифікатор відповідати «не знаю» і впізнати новий сигнал.',
    blank: () => ({ q: 0, e: .4, g: '', type: '', why: '' }), make, at, good, groups, hidden, TYPE, wait: 'Навчаю класифікатор…',
    warm: v => [() => make(v)], compare: v => TYPE.map(h => () => make(v, h)),
    miss: (v, a) => a.g === '' ? 'Виберіть групу з новим сигналом.' : !a.type ? 'Назвіть новий сигнал.' : !a.why ? 'Поясніть, чому модель помилялася без порога.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), z = at(v, a.q), g = groups(v, a.q, a.e).G[Number(a.g)], fine = !!g && g.share >= .75 && g.of >= .5, call = d.neu.filter(r => r.say === d.neu[0].say).length / d.neu.length, ask = Array.from({ length: 30 }, (_, i) => i + 1).filter(q => good(at(v, q)));
      return [
        { t: 'Поріг упевненості', ok: good(z), w: 3, part: good(z) ? 1 : z.neu >= .5 && z.old <= .35 ? .5 : 0, right: `Підходить ${ask[0]}–${ask.at(-1)}\u00a0%. За вашого порога «не знаю» отримали ${U.pct(z.neu)} нових вікон і ${U.pct(z.old)} відомих` },
        { t: 'Група з новим сигналом', ok: fine, w: 2, right: g ? `У вибраній групі ${U.pct(g.share)} вікон справді нові. Новий тип повторюється в багатьох сеансах, а помилки на відомих типах походять з кількох` : 'Нової групи не вибрано' },
        { t: 'Тип нового сигналу', ok: a.type === d.h, w: 3, right: U.cap(V.NAME[d.h]) + (d.h === 'control' ? ': вузькі посилки по 1–2 мс і понад сотню стрибків за секунду' : d.h === 'ble' ? ': дуже короткі посилки, близько 40 стрибків за секунду, майже весь час тиша. Це не БпЛА' : ': широка смуга й щільний потік') },
        { t: 'Чому модель помилялася', ok: a.why === 'must', w: 2, right: WHY[0][1] }];
    },
    brief: v => { const d = make(v), T = {}; d.neu.forEach(r => { T[r.say] = (T[r.say] ?? 0) + 1; }); const [k, n] = Object.entries(T).sort((p, q) => q[1] - p[1])[0]; return `<p>Радіопост на даху вміє розрізняти чотири джерела: ${d.cl.map(c => V.NAME[c]).join(', ')}. Уночі з’явився сигнал, якого не було в навчанні. У ${UI.pct(n / d.neu.length)} його вікон класифікатор відповів «${V.NAME[k]}».</p><p>Навчіть його відповідати «не знаю». Потім знайдіть серед незнайомих вікон групу, яка повторюється, і з’ясуйте, що це за передавач.</p><p>Це два різні висновки. «Не знаю» означає лише, що сигнал не схожий на відомі класи. Щоб назвати технологію, потрібні додаткові ознаки.</p>`; },
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v), off = x.done;
      x.tool.innerHTML = `<h3>Коли відповідати «не знаю»</h3>${U.range({ id: 'p13q', label: 'Поріг упевненості: навчальних вікон нижче від нього', min: 0, max: 30, step: 1, value: a.q, fmt: z => U.num(z) + '\u00a0%', off })}<div id="p13f" class="figs"></div><div id="p13h" class="plot"></div><ul class="key"><li><i class="ci unk"></i>нічні вікна нового сигналу</li><li><i class="sq own"></i>нічні вікна відомих джерел</li></ul>
        <h3>Вікна з відповіддю «не знаю»</h3>${U.range({ id: 'p13e', label: 'Радіус групування DBSCAN', min: .03, max: .4, step: .01, value: a.e, fmt: z => U.num(z, 2), off })}<div id="p13p" class="plot"></div><p class="hint">По вертикалі – тривалість посилки, мс. Обидві осі логарифмічні. Номер стоїть посередині групи.</p><div id="p13g"></div>`;
      const top = () => {
        const z = at(v, a.q); U.$('#p13f', x.tool).innerHTML = `<div class="${z.neu < .7 ? 'over' : ''}"><b>${U.pct(z.neu)}</b>нових вікон отримали «не знаю», треба від 70\u00a0%</div><div class="${z.old > .3 ? 'over' : ''}"><b>${U.pct(z.old)}</b>відомих вікон теж отримали «не знаю», треба до 30\u00a0%</div>`;
        const B = 20, H = l => { const h = Array(B).fill(0); l.forEach(r => { h[Math.min(B - 1, Math.floor((r.p - .2) / .8 * B))] += 1 / l.length; }); return h; }, hn = H(d.neu), ho = H(d.old), m = Math.max(...hn, ...ho), st = h => h.flatMap((q, i) => [[.2 + .8 * i / B, q], [.2 + .8 * (i + 1) / B, q]]);
        U.plot('#p13h', U.line({ label: 'Розподіл упевненості моделі', x: [.2, 1], y: [0, m * 1.1], h: 190, xl: 'упевненість моделі', xt: [.2, .4, .6, .8, 1].map(q => [q, U.num(q, 1)]), yt: [0, m / 2, m].map(q => [q, U.pct(q)]), series: [{ cls: 'own', pts: st(ho) }, { cls: 'unk', pts: st(hn) }], refs: z.t ? [{ x: z.t, t: 'поріг' }] : [] }));
      };
      const low = () => {
        const g = groups(v, a.q, a.e), show = g.G.slice(0, 8), T = [1, 10, 100].map(q => [Math.log10(q + 1), U.num(q)]), Y = [.1, .3, 1, 3, 10, 30].map(q => [Math.log10(q), U.num(q, q < 1 ? 1 : 0)]);
        U.plot('#p13p', w => U.line({ label: 'Вікна з відповіддю «не знаю»: стрибки частоти й тривалість посилки', x: [0, 2.35], y: [-1.4, 1.9], h: 280, xl: 'стрибків частоти за секунду', xt: T, yt: Y, series: [], marks: g.W.filter((_, i) => i % 2 === 0).map((r, i) => ({ x: xy(r)[0], y: xy(r)[1], r: 2.6, cls: g.id[2 * i] < 0 ? 'dim' : 'own', shape: 'dot' })), refs: [] })(w).replace('</svg>', () => { const L = 44, R = 14, H = 280, X = q => L + q / 2.35 * (w - L - R), Yp = q => 16 + (1 - (q + 1.4) / 3.3) * (H - 60); return show.map((q, k) => { const c = q.l.map(xy), mx = c.reduce((s, z) => s + z[0], 0) / c.length, my = c.reduce((s, z) => s + z[1], 0) / c.length; return `<g class="tagn"><circle cx="${X(mx).toFixed(1)}" cy="${Yp(my).toFixed(1)}" r="12"/><text x="${X(mx).toFixed(1)}" y="${(Yp(my) + 5).toFixed(1)}" text-anchor="middle">${k + 1}</text></g>`; }).join('') + '</svg>'; }));
        const md = (l, f) => M.quantile(l.map(r => r[f]), .5);
        U.$('#p13g', x.tool).innerHTML = show.length ? U.table(['№', 'Сеансів', 'Стрибків за с', 'Посилка, мс', 'Смуга, МГц', 'Весь запис, МГц', 'Частка часу', 'Вікон'], show.map((q, k) => ({ cls: String(a.g) === String(k) ? 'now' : '', c: [k + 1, new Set(q.l.map(r => r.session)).size, ...['hops_per_s', 'burst_ms', 'bandwidth_mhz', 'span_mhz', 'duty_cycle'].map(f => U.num(md(q.l, f), V.DIG[f])), q.l.length] }))) + `<p class="hint">У таблиці медіани: смуга однієї посилки і смуга за весь запис. Вікон поза групами: ${g.lone}. Звичайні значення кожного джерела показано в пості 11.</p>` : `<p class="hint">Груп немає. ${a.q ? 'Збільшіть радіус або частку «не знаю».' : 'Поки що модель відповідає завжди. Посуньте верхній повзунок.'}</p>`;
      };
      top(); low(); const late = f => { clearTimeout(late.h); late.h = setTimeout(f, 90); }, reset = () => { if (a.g !== '') { a.g = ''; } post.form(x); };
      U.$('#p13q', x.tool).oninput = e => { a.q = +e.target.value; U.$('#p13q-o', x.tool).textContent = U.num(a.q) + '\u00a0%'; x.save(); late(() => { top(); low(); reset(); }); }; U.$('#p13e', x.tool).oninput = e => { a.e = +(+e.target.value).toFixed(2); U.$('#p13e-o', x.tool).textContent = U.num(a.e, 2); x.save(); late(() => { low(); reset(); }); };
    },
    form(x) {
      const U = UI, a = x.a, n = Math.min(8, groups(x.v, a.q, a.e).G.length);
      x.form.innerHTML = U.select({ id: 'p13n', label: 'У якій групі новий сигнал?', options: Array.from({ length: n }, (_, i) => [i, `Група ${i + 1}`]), value: a.g, off: x.done }) + U.list({ id: 'p13t', label: 'Що це за сигнал?', options: TYPE.map(t => [t, U.cap(V.NAME[t])]), value: a.type, off: x.done }) + U.list({ id: 'p13w', label: 'Чому без порога модель упевнено помилялася?', options: WHY, value: a.why, off: x.done });
      x.form.onchange = () => { const g = U.val(x.form, 'p13n'), was = a.g; a.g = g; a.type = U.radio(x.form, 'p13t') ?? ''; a.why = U.radio(x.form, 'p13w') ?? ''; x.save(); if (String(was) !== String(g)) U.$$('#p13g tbody tr', x.tool).forEach((r, i) => r.classList.toggle('now', String(i) === String(g))); };
    },
    review(x) {
      const U = UI, v = x.v, rows = TYPE.map(h => { const d = make(v, h), z = at(v, 5, h), T = {}; d.neu.forEach(r => { T[r.say] = (T[r.say] ?? 0) + 1; }); const [k, n] = Object.entries(T).sort((p, q) => q[1] - p[1])[0]; return { h, z, k, n: n / d.neu.length }; }), worst = rows.slice().sort((p, q) => p.z.neu - q.z.neu)[0];
      return U.table(['Приховали від навчання', 'Без порога модель каже', '«Не знаю» для нового', '«Не знаю» для відомих'], rows.map(r => ({ cls: r.h === hidden(v) ? 'now' : '', c: [U.cap(V.NAME[r.h]), `${V.NAME[r.k]}, ${U.pct(r.n)}`, U.pct(r.z.neu), U.pct(r.z.old)] })), { cap: 'Поріг, нижче від якого 5\u00a0% навчальних вікон, як у лабораторній роботі 2' }) +
        `<p>Класифікатор ділить увесь простір ознак між відомими типами, тому новий сигнал потрапляє до найближчого сусіда. Канал керування він сприймає як BLE: обидва вузькі й стрибають частотою. Відеоканал плутає з Wi-Fi: обидва широкі. Пропущений БпЛА в такому разі виглядає як упевнена відповідь.</p><p>Найгірше модель визнає новим ${worst.h === 'ble' ? 'BLE' : worst.h === 'wifi' ? 'Wi-Fi' : V.NAME[worst.h]}: за порога 5\u00a0% «не знаю» отримали лише ${U.pct(worst.z.neu)} його вікон. Низький поріг пропускає нове, високий забирає роботу в детектора на відомому. Групування показує, чи незнайомі вікна повторюються: новий тип утворює щільну групу з багатьох сеансів.</p><p>Це правило відхилення (5.15) з лекції\u00a05. У її практичному завданні найбільша ймовірність лісу не відрізняла чужі передавачі від своїх: AUROC 0,47. Тут вона допомагає, хоч і не для всіх джерел: сигнали різних типів відрізняються значно сильніше, ніж передавачі одного типу.</p>`;
    }
  };
  P.push(post);
})();
