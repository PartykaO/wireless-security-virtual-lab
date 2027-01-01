/* Post 15. Two signals with the same six numbers and different pictures: what a convolutional network sees and what it needs. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML, V = node ? require('../uav.js') : Uav, N = node ? require('../cnn.js') : Cnn;
  const SES = [6, 48], EP = 12, KIND = [['hop', 'Канал керування'], ['sweep', 'Свіп-глушник']], LAY = [[1, 'одна'], [2, 'дві'], [3, 'три']], SEEDS = (node ? require('../seeds.js') : Seeds)[15] ?? {};
  const WHY = [['order', 'Вони не описують, у якому порядку змінюється частота'], ['weak', 'Свіп-глушник чути слабше'], ['few', 'У лісі замало дерев']], SEND = [['raw', 'Усі відліки, бо в них найбільше інформації'], ['six', 'Шість ознак кожного вікна'], ['ans', 'Відповідь моделі та картинку вікна з тривогою']];
  const key = v => v + 1000 * (SEEDS[v] ?? 0);
  /* The same number of windows for few and for many sessions; every epoch takes fresh windows of the same recordings. */
  const set = (v, from, ses, win, tag) => { const X = [], Y = [], Q = []; for (let s = from; s < from + ses; s++) { const S = N.session([key(v), 1501, s], s % 2), r = C.rng(key(v), 1502, s, tag); for (let w = 0; w < win; w++) { const q = N.view(S, r); X.push(q.x); Y.push(s % 2); Q.push(q); } } return { X, Y, Q }; };
  const make = v => K.mem(v, 'p15', () => ({ test: set(v, 100, 40, 5, 0), bytes: v % 2 ? 2 : 4 })), rate = v => N.SPAN * make(v).bytes, right = (f, d) => d.Y.filter((y, i) => (f(i) >= .5 ? 1 : 0) === y).length / d.Y.length;
  const train = (v, k, s, to = EP) => { const o = K.mem(v, `p15n${k}|${s}`, () => ({ net: N.net(k, [key(v), 1503, k, s]), e: 0 })), win = 288 / s; while (o.e < to) { const d = set(v, 0, s, win, ++o.e); o.net.epoch(d.X, d.Y, o.e <= 8 ? .01 : .004); } return o; };
  const plan = (v, k, s) => [...Array.from({ length: EP }, (_, i) => () => train(v, k, s, i + 1)), () => score(v, k, s)];
  const score = (v, k, s) => K.mem(v, `p15r${k}|${s}`, () => { const { net } = train(v, k, s), a = make(v).test, b = set(v, 0, s, 240 / s, 99); return { k, s, size: net.size, ops: 2 * net.ops, same: right(i => net.one(b.X[i]), b), fresh: right(i => net.one(a.X[i]), a) }; });
  /* The forest on the numbers of the lab work, then with one more number. */
  const forest = (v, more) => K.mem(v, 'p15f' + (more ? 7 : 6), () => { const r = C.rng(v, 1504), a = set(v, 0, 48, 6, 1), b = make(v).test, row = q => [...N.numbers(q, r), ...(more ? [N.even(q)] : [])], A = a.Q.map(row), B = b.Q.map(row), m = M.many(A, a.Y, 2, { trees: 60, min: 2, seed: [v, 1505] }); return right(i => m.one(B[i]), b); });
  const six = v => K.mem(v, 'p15q', () => { const r = C.rng(v, 1506), { Q, Y } = make(v).test, R = Q.map(q => N.numbers(q, r)); return [0, 1].map(k => V.SHAPE.map((_, j) => M.quantile(R.filter((_, i) => Y[i] === k).map(x => x[j]), .5))); });
  const post = {
    n: 15, slug: 'post-15', lead: 'Кейс лекції 4', read: 'підрозділи 4.3 і 4.7', lab: 0, project: 2, time: 20, name: 'Стрибки чи свіп', topic: 'Згорткова мережа на спектрограмі',
    goal: 'Навчити згорткову мережу бачити те, чого немає в ознаках.',
    blank: () => ({ see: 'hop', no: 0, k: 1, s: 6, log: [], rf: '', mb: '', why: '', send: '' }), make, set, train, score, forest, six, rate, SES, EP, SEEDS,
    steps: (v, a) => plan(v, a.k, a.s), compare: (v, a) => [...plan(v, a.k, a.s), ...plan(v, 3, 48), () => forest(v, 0), () => forest(v, 1)],
    miss: (v, a) => !a.log.length ? 'Навчіть хоча б одну мережу.' : !a.log.some(q => q.k === a.k && q.s === a.s) ? 'Ви змінили налаштування. Навчіть мережу ще раз.' : a.rf === '' ? 'Впишіть рецептивне поле.' : a.mb === '' ? 'Порахуйте потік сирих відліків.' : !a.why ? 'Поясніть, чому шести ознак замало.' : !a.send ? 'Виберіть, що надсилати в центр.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), m = score(v, a.k, a.s), b = score(v, 3, 48), rf = U.read(a.rf), mb = U.read(a.mb), good = m.fresh >= b.fresh - .06 && m.fresh >= .8;
      return [
        { t: 'Мережа, що працює на нових сеансах', ok: good, w: 3, part: m.fresh >= b.fresh - .16 ? .5 : 0, right: `Ваша мережа правильно відповіла на ${U.pct(m.fresh)} нових вікон. Мережа з трьох згорток на 48 сеансах – на ${U.pct(b.fresh)}` },
        { t: 'Рецептивне поле', ok: rf === N.RF[a.k], w: 2, right: `Для вашої мережі ${N.RF[a.k]}. За формулою (4.15): після першої згортки 3, після другої 8, після третьої 18 клітинок` },
        { t: 'Потік сирих відліків', ok: mb !== null && Math.abs(mb - rate(v)) <= 1, w: 2, right: `84 млн відліків за секунду × ${d.bytes} байти = ${U.num(rate(v))} МБ/с. Картинка вікна займає 576 байтів, це менше ніж 3 кБ/с` },
        { t: 'Чому шести ознак замало', ok: a.why === 'order', w: 2, right: 'Канал керування вибирає частоту випадково, свіп-глушник іде рівними сходинками. Смуга, кількість стрибків і тривалість посилок в обох однакові' },
        { t: 'Що надсилати в центр', ok: a.send === 'ans', w: 1, right: 'Відповідь і картинку тривоги. Для всіх відліків бракує каналу, а шість ознак цих сигналів не розрізняють' }];
    },
    brief: v => `<p>Радіопост на даху чує вузькі посилки, що стрибають частотою. Так звучить канал керування дрона. Так само звучить свіп-глушник, який проходить діапазон сходинками. На дрон ведуть людей в укриття, на глушник шукають передавач.</p><p>Ліс дерев на шести ознаках із поста 11 дає тут лише ${UI.pct(forest(v, 0))} правильних відповідей${forest(v, 0) < .62 ? ': це вгадування' : ''}. Спробуйте показати моделі картинку, тобто спектрограму 24 × 24 клітинки. Для перевірки візьмемо сеанси, яких мережа не бачила.</p>`,
    late: true, warm: v => [() => forest(v, 0), () => six(v)], wait: 'Готую записи…',
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v), off = x.done, q6 = six(v);
      x.tool.innerHTML = `<h3>Дві спектрограми</h3><div class="tabs" role="group" aria-label="Джерело">${KIND.map(([k, n]) => `<button type="button" data-c="${k}" aria-pressed="${a.see === k}">${n}</button>`).join('')}</div>
        <div class="two"><div><canvas id="p15c" width="528" height="528" role="img" aria-label="Спектрограма 24 на 24 клітинки: 200 мілісекунд по горизонталі, 84 мегагерци по вертикалі"></canvas><p class="hint">200 мс по горизонталі, 84 МГц по вертикалі. Рамка показує, скільки бачить один нейрон останнього шару. <button type="button" id="p15x" class="link">Інше вікно</button></p></div><div>${U.table(['Ознака, медіана', 'Канал керування', 'Свіп-глушник'], V.SHAPE.map((f, j) => [V.FNAME[f], U.num(q6[0][j], V.DIG[f]), U.num(q6[1][j], V.DIG[f])]))}</div></div>
        <h3>Згорткова мережа</h3>${U.seg({ id: 'p15k', label: 'Згорток 3 × 3, між ними пулінг 2 × 2', options: LAY, value: a.k, off })}${U.seg({ id: 'p15s', label: 'Сеансів у навчанні, вікон завжди 288', options: SES.map(s => [s, s]), value: a.s, off })}<p><button type="button" class="go" id="p15go" ${off ? 'disabled' : ''}>Навчити 12 епох</button></p><h3>Журнал спроб</h3><div id="p15l"></div>`;
      const show = () => {
        const L = d.test.Q.filter((_, i) => d.test.Y[i] === (a.see === 'hop' ? 0 : 1)), q = L[(a.no * 13 + 2) % L.length], cv = U.$('#p15c', x.tool), g = cv.getContext('2d'), c = cv.width / N.W, rf = N.RF[a.k]; g.globalAlpha = 1; g.fillStyle = U.ink('--ground'); g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = U.ink('--own');
        for (let i = 0; i < q.x.length; i++) { g.globalAlpha = Math.min(1, q.x[i]); g.fillRect(i % N.W * c, (N.H - 1 - Math.floor(i / N.W)) * c, c, c); }
        const b = q.B[Math.floor(q.B.length / 2)], at = (z, n) => Math.max(0, Math.min(n - rf, Math.round(z - rf / 2))), cx = at(b[0] / N.T * N.W, N.W), cy = at((.5 - b[2] / N.SPAN) * N.H, N.H); g.globalAlpha = 1; g.strokeStyle = U.ink('--foe'); g.lineWidth = 4; g.strokeRect(cx * c, cy * c, rf * c, rf * c);
      };
      const log = () => { U.$('#p15l', x.tool).innerHTML = a.log.length ? U.table(['Згорток', 'Сеансів', 'Правильно на тих самих', 'Правильно на нових', 'Параметрів', 'Операцій на вікно, тис.'], a.log.map(q => ({ cls: q.k === a.k && q.s === a.s ? 'now' : '', c: [q.k, q.s, U.pct(q.same), `<b>${U.pct(q.fresh)}</b>`, U.num(q.size), U.num(q.ops / 1000)] }))) : '<p class="hint">Спроб ще не було. Навчання триває кілька секунд.</p>'; };
      show(); log();
      U.$$('[data-c]', x.tool).forEach(b => b.onclick = () => { a.see = b.dataset.c; x.save(); U.$$('[data-c]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); show(); }); U.$('#p15x', x.tool).onclick = () => { a.no++; x.save(); show(); };
      U.$$('[name=p15k],[name=p15s]', x.tool).forEach(e => e.onchange = () => { a.k = +U.radio(x.tool, 'p15k'); a.s = +U.radio(x.tool, 'p15s'); x.save(); show(); log(); });
      U.$('#p15go', x.tool).onclick = async () => { const { k, s } = a, L = plan(v, k, s); await U.busy(U.$('#p15l', x.tool), 'Навчаю мережу…', async say => { for (let i = 0; i < L.length; i++) { await say(i < EP ? `Епоха ${i + 1} із ${EP}` : 'Перевіряю…', (i + .5) / L.length); L[i](); } }); if (!a.log.some(q => q.k === k && q.s === s)) a.log = [...a.log, score(v, k, s)]; x.save(); log(); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = '<p>Для оцінювання візьмемо мережу, яку зараз вибрано в приладі.</p>' + U.field({ id: 'p15r', label: 'Рецептивне поле цієї мережі, клітинок', value: a.rf, off: x.done }) + U.field({ id: 'p15m', label: `Щоб бачити всі 84 МГц, приймач бере 84 млн комплексних відліків за секунду. Один відлік, тобто пара I і Q, займає ${make(x.v).bytes} байти. Скільки це МБ\u2060/\u2060с?`, value: a.mb, off: x.done }) + U.list({ id: 'p15w', label: 'Чому шести ознак замало?', options: WHY, value: a.why, off: x.done }) + U.list({ id: 'p15e', label: 'Що радіопост має надсилати в центр?', options: SEND, value: a.send, off: x.done });
      x.form.oninput = () => { a.rf = U.val(x.form, 'p15r'); a.mb = U.val(x.form, 'p15m'); a.why = U.radio(x.form, 'p15w') ?? ''; a.send = U.radio(x.form, 'p15e') ?? ''; x.save(); };
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, b = score(v, 3, 48), m = score(v, a.k, a.s), few = a.log.find(q => q.k === 3 && q.s === 6), net = q => [U.num(q.size), U.num(q.ops / 1000), U.pct(q.fresh)], word = LAY[a.k - 1][1];
      return U.table(['Модель', 'Що отримує', 'Параметрів', 'Операцій на вікно, тис.', 'Правильно на нових сеансах'], [['Ліс дерев', 'шість ознак', '', '', U.pct(forest(v, 0))], ['Ліс дерев', 'шість ознак і рівність кроків', '', '', U.pct(forest(v, 1))], ...(a.k === 3 && a.s === 48 ? [] : [{ cls: 'now', c: [`Ваша мережа, згорток ${a.k}, сеансів ${a.s}`, 'картинку', ...net(m)] }]), { cls: 'best', c: ['Мережа, згорток 3, сеансів 48', 'картинку', ...net(b)] }]) +
        `<p>Обидва сигнали мають однакову смугу, тривалість посилок і кількість стрибків. Відрізняється порядок. Після першої згортки нейрон бачить квадрат 3 × 3 клітинки, а сусідні посилки часто лежать далі. Після третьої він бачить 18 клітинок, тобто кілька сходинок поспіль.</p><p>${few ? `На шести сеансах мережа з трьох згорток впізнавала знайомі записи у ${U.pct(few.same)} випадків, а нові – у ${U.pct(few.fresh)}. ` : 'Навчіть мережу з трьох згорток на шести сеансах і порівняйте в журналі відповіді на тих самих і на нових сеансах. '}Вікон у навчанні однаково, але сеансів у вісім разів менше, тож мережа запам’ятовує фон окремих записів.</p><p>Глибока мережа потрібна тоді, коли записів багато, а форму важко описати числом. Тут вистачило б однієї нової ознаки: частки рівних кроків між сусідніми посилками. Ліс із нею дає ${U.pct(forest(v, 1))} і не потребує картинок. Проте про таку ознаку треба здогадатися, а мережа обійшлася без підказки.</p><p>Операції пораховано, як у таблиці 4.7: множення з додаванням – дві.</p>`;
    }
  };
  P.push(post);
})();
