/* Post 11. The roof radio post: honest split, honest features, a threshold for the price of mistakes. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML, V = node ? require('../uav.js') : Uav;
  const SPLIT = [['rnd', 'Випадково', 'вікна одного сеансу потрапляють і в навчання, і в перевірку'], ['ses', 'За сеансами', 'модель перевіряють лише на сеансах, яких вона не бачила']], MODEL = [['LR', 'Логістична регресія'], ['RF', 'Випадковий ліс']];
  const GRID = Array.from({ length: 19 }, (_, i) => Math.round(5 * i + 5) / 100), HIDE = [['video', 'Апарат, що передає відео через звичайний Wi-Fi'], ['hop', 'Апарат із каналом керування, що стрибає частотою'], ['fiber', 'Апарат, яким керують через оптоволокно'], ['loud', 'Апарат, що летить далеко й чутний слабко']];
  const PLACE = { 10: 'операційним корпусом', 4: 'приймальним відділенням', 1: 'складом, де черговий сам на зміні' };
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
    n: 11, slug: 'post-11', lead: 'Кейси лекцій 2 і 3', read: 'підрозділи 1.4, 2.7, 3.2 і 3.7', lab: 1, time: 20, name: 'Дрон чи Wi-Fi', topic: 'Виявлення БпЛА за ознаками радіоефіру',
    goal: 'Навчити детектор БпЛА і чесно назвати його якість.',
    blank: () => ({ see: 'control', no: 0, f: V.ALL.slice(), m: 'RF', s: 'rnd', log: [], t: .5, f1: '', hide: '' }), make, cross, conf, cost, best, GRID,
    warm: (v, a) => a.log.map(q => () => cross(v, q.m, q.f, q.s)), steps: (v, a) => [() => cross(v, a.m, a.f, a.s)], compare: v => [['RF', V.ALL, 'rnd'], ['RF', V.ALL, 'ses'], ['LR', V.SHAPE, 'ses'], ['RF', V.SHAPE, 'ses']].map(q => () => cross(v, ...q)),
    miss: (v, a) => !a.log.length ? 'Навчіть і оцініть хоча б одну модель.' : a.f.length < 3 ? 'Залиште щонайменше три ознаки.' : !a.log.some(q => id(q.m, q.f, q.s) === id(a.m, a.f, a.s)) ? 'Ви змінили налаштування. Навчіть і оцініть модель ще раз.' : a.f1 === '' ? 'Впишіть F1 для замовника.' : !a.hide ? 'Укажіть, який апарат пост не почує.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), [t0, c0] = best(v, a), now = cost(v, a, a.t), hon = conf(v, a.m, a.f, 'ses'), x = U.read(a.f1), z = x > 1.5 ? x / 100 : x, bad = a.f.filter(k => !V.SHAPE.includes(k));
      return [
        { t: 'Поділ за сеансами', ok: a.s === 'ses', w: 3, right: 'Вікна одного сеансу мають спільні відстань, антену й фон. За випадкового поділу модель упізнає сеанс, і оцінка завищена' },
        { t: 'Без рівня й частоти', ok: !bad.length, w: 2, part: bad.length === 1 ? .5 : 0, right: 'Рівень залежить від відстані, частота – від зайнятого каналу, а не від типу джерела' },
        { t: 'Поріг під ціну помилок', ok: now.cost <= 1.12 * c0, w: 3, right: `Пропуск коштує ${d.k} ${U.plural(d.k, 'хибну тривогу', 'хибні тривоги', 'хибних тривог')}. Найменша вартість ${U.num(c0)} за порога ${U.num(t0, 2)}, з вашим порогом ${U.num(now.cost)}` },
        { t: 'Оцінка для замовника', ok: z !== null && Math.abs(z - hon.f1) <= .012, w: 1, right: `F1 на нових сеансах ${U.num(hon.f1, 2)}` },
        { t: 'Кого пост не почує', ok: a.hide === 'fiber', w: 1, right: 'Апарат на оптоволокні нічого не передає в ефір, тому потрібен інший датчик' }];
    },
    brief: v => { const k = make(v).k; return `<p>На даху лікарні працює радіопост. Він ділить запис ефіру на вікна й рахує для кожного вісім чисел. Треба навчити модель відрізняти сигнали БпЛА від Wi-Fi, BLE та фону, щоб вчасно вести людей в укриття.</p><p>Пост стоїть над ${PLACE[k]}. Керівництво вирішило, що одна пропущена ціль коштує стільки, скільки <b>${k}</b> ${UI.plural(k, 'хибна тривога', 'хибні тривоги', 'хибних тривог')}. Виберіть чесну перевірку й поріг під цю ціну.</p>`; },
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v), off = x.done;
      x.tool.innerHTML = `<h3>Що чути в ефірі</h3><div class="tabs" role="group" aria-label="Джерело">${V.CLASS.map(c => `<button type="button" data-c="${c}" aria-pressed="${a.see === c}">${U.cap(V.NAME[c])}</button>`).join('')}</div>
        <div class="two"><div><canvas id="p11c" width="560" height="360" role="img" aria-label="Спектрограма: 100 мілісекунд по горизонталі, 84 мегагерци по вертикалі"></canvas><p class="hint">100 мс по горизонталі, 84 МГц по вертикалі. <button type="button" id="p11n" class="link">Інше вікно</button></p></div><div id="p11q"></div></div>
        <h3>Ознаки для моделі</h3><div class="feats"><fieldset ${off ? 'disabled' : ''}><legend>Опис сигналу</legend>${V.SHAPE.map(f => box(f)).join('')}</fieldset><fieldset ${off ? 'disabled' : ''}><legend>Умови приймання</legend>${['center_mhz', 'level_dbfs'].map(f => box(f)).join('')}</fieldset></div>
        ${U.seg({ id: 'p11m', label: 'Модель', options: MODEL, value: a.m, off })}${U.list({ id: 'p11s', label: 'Як відкласти дані для перевірки', options: SPLIT, value: a.s, off })}<p><button type="button" class="go" id="p11go" ${off ? 'disabled' : ''}>Навчити й оцінити</button></p><h3>Журнал спроб</h3><div id="p11l"></div><div id="p11t"></div>`;
      function box(f) { return `<label><input type="checkbox" id="p11-${f}" data-f="${f}" ${a.f.includes(f) ? 'checked' : ''}><span><code>${f}</code>${V.FNAME[f]}</span></label>`; }
      const show = () => {
        const L = d.rows.filter(r => r.cls === a.see), q = L[(a.no * 47 + 3) % L.length], md = f => M.quantile(L.map(r => r[f]), .5), lo = f => M.quantile(L.map(r => r[f]), .05), hi = f => M.quantile(L.map(r => r[f]), .95);
        V.picture(U.$('#p11c', x.tool), q, C.rng(v, 1103, a.no, V.CLASS.indexOf(a.see)), U.ink); U.$('#p11q', x.tool).innerHTML = U.table(['Ознака', 'Це вікно', 'Звичайно'], V.SHAPE.map(f => [V.FNAME[f], U.num(q[f], V.DIG[f]), `${U.num(lo(f), V.DIG[f])} – ${U.num(hi(f), V.DIG[f])}`])) + `<p class="hint">Сеанс ${q.session}, місце ${q.location}.</p>`;
      };
      const log = () => {
        U.$('#p11l', x.tool).innerHTML = a.log.length ? U.table(['Спроба', 'Модель', 'Поділ', 'Прибрано ознаки', 'Точність тривог', 'Повнота', 'F1'], a.log.map((q, i) => { const c = conf(v, q.m, q.f, q.s), z = V.ALL.filter(f => !q.f.includes(f)); return { cls: id(q.m, q.f, q.s) === id(a.m, a.f, a.s) ? 'now' : '', c: [i + 1, MODEL.find(m => m[0] === q.m)[1].toLowerCase(), SPLIT.find(s => s[0] === q.s)[1].toLowerCase(), z.length ? z.map(f => `<code>${f}</code>`).join(' ') : 'жодної', U.pct(c.precision), U.pct(c.recall), `<b>${U.num(c.f1, 3)}</b>`] }; })) : '<p class="hint">Спроб ще не було. Почніть із випадкового поділу, а потім порівняйте з поділом за сеансами.</p>';
        const on = a.log.some(q => id(q.m, q.f, q.s) === id(a.m, a.f, a.s)), h = U.$('#p11t', x.tool); if (!on) { h.innerHTML = ''; return; }
        h.innerHTML = `<h3>Поріг тривоги</h3>${U.range({ id: 'p11r', label: 'Подавати тривогу, коли ймовірність не менша за', min: .05, max: .95, step: .05, value: a.t, fmt: z => U.num(z, 2), off })}<div id="p11g" class="figs"></div><div id="p11p" class="plot"></div>`;
        const paint = () => { const c = cost(v, a, a.t); U.$('#p11g', x.tool).innerHTML = `<div><b>${U.num(c.fp)}</b>хибних вікон</div><div><b>${U.num(c.fn)}</b>пропущених вікон</div><div><b>${U.num(c.cost)}</b>вартість: хибні + ${d.k} × пропущені</div>`; const pts = GRID.map(t => [t, cost(v, a, t).cost]), top = Math.max(...pts.map(p => p[1])) * 1.05; U.plot('#p11p', U.line({ label: 'Вартість помилок залежно від порога', x: [.05, .95], y: [0, top], h: 210, left: 52, xl: 'поріг', xt: [.1, .3, .5, .7, .9].map(t => [t, U.num(t, 1)]), series: [{ cls: 'own', pts }], refs: [{ x: a.t, t: 'ваш поріг' }] })); };
        paint(); U.$('#p11r', x.tool).oninput = e => { a.t = +(+e.target.value).toFixed(2); U.$('#p11r-o', x.tool).textContent = U.num(a.t, 2); x.save(); paint(); };
      };
      show(); log();
      U.$$('[data-c]', x.tool).forEach(b => b.onclick = () => { a.see = b.dataset.c; x.save(); U.$$('[data-c]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); show(); }); U.$('#p11n', x.tool).onclick = () => { a.no++; x.save(); show(); };
      const sync = () => { a.f = V.ALL.filter(f => U.$('#p11-' + f, x.tool).checked); a.m = U.radio(x.tool, 'p11m'); a.s = U.radio(x.tool, 'p11s'); x.save(); log(); }; U.$$('[data-f],[name=p11m],[name=p11s]', x.tool).forEach(e => e.onchange = sync);
      U.$('#p11go', x.tool).onclick = async () => { if (a.f.length < 3) { U.say('Залиште щонайменше три ознаки.', 'bad'); return; } await U.busy(U.$('#p11l', x.tool), 'Навчаю модель п’ять разів…', async () => { cross(v, a.m, a.f, a.s); }); if (!a.log.some(q => id(q.m, q.f, q.s) === id(a.m, a.f, a.s))) a.log = [...a.log, { m: a.m, f: a.f.slice(), s: a.s }].slice(-8); x.save(); log(); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.field({ id: 'p11f', label: 'Яку F1 ви назвете замовникові?', value: a.f1, off: x.done }) + U.list({ id: 'p11h', label: 'Який апарат цей пост не почує взагалі?', options: HIDE, value: a.hide, off: x.done }) + '<p class="hint">F1 рахують за неокругленими точністю й повнотою. У звіті поруч із F1 назвіть, як відкладено дані. Поріг для тривоги візьмемо з приладу.</p>';
      x.form.oninput = () => { a.f1 = U.val(x.form, 'p11f'); a.hide = U.radio(x.form, 'p11h') ?? ''; x.save(); };
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, L = [['Ваш варіант', a.m, a.f, a.s, 'now'], ['Ліс, усі ознаки, випадковий поділ', 'RF', V.ALL, 'rnd', ''], ['Ліс, усі ознаки, за сеансами', 'RF', V.ALL, 'ses', ''], ['Логістична регресія, без рівня й частоти, за сеансами', 'LR', V.SHAPE, 'ses', ''], ['Ліс, без рівня й частоти, за сеансами', 'RF', V.SHAPE, 'ses', 'best']], q = conf(v, 'RF', V.ALL, 'rnd').f1 - conf(v, 'RF', V.ALL, 'ses').f1;
      return U.table(['Модель і перевірка', 'Точність тривог', 'Повнота', 'F1'], L.map(([n, m, f, s, c]) => { const z = conf(v, m, f, s); return { cls: c, c: [n, U.pct(z.precision), U.pct(z.recall), U.num(z.f1, 3)] }; })) +
        `<p>Випадковий поділ додав до F1 лісу ${U.num(q, 3)}. Це не якість моделі, а впізнаний сеанс: 40 вікон одного запису мають однакові відстань, похибку приймача й місце. Замовникові називають оцінку на нових сеансах.</p><p>Що дорожчий пропуск, то нижчий вигідний поріг. Тривог більшає, зате менше цілей проходить непоміченими. Ціни в очікуваних втратах, вираз (1.5) з лекції\u00a01, визначає керівництво, а не модель.</p><p>Дані ті самі, що у файлі <code>uav_windows_v${String(v).padStart(2, '0')}.csv</code> з лабораторної роботи 1. Ліс у браузері навчається трохи інакше, ніж у scikit-learn, і частини перевірки інші, тому F1 відрізняється в другому-третьому знаку.</p>`;
    }
  };
  P.push(post);
})();
