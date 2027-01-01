/* Post 8. Federated training of ten hospitals with poisoned updates. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const F = C.BASE, H = 10, ROUNDS = 10, HID = 12, SEEDS = node ? require('../seeds.js')[8] : Seeds[8];
  const NAMES = ['Береза', 'Бук', 'Верба', 'Вільха', 'Горобина', 'Граб', 'Липа', 'Осика', 'Тополя', 'Ясен'];
  const RULE = [['avg', 'Зважене середнє (FedAvg)'], ['clip', 'Середнє з обрізанням великих оновлень'], ['median', 'Покоординатна медіана'], ['trim', 'Середнє без двох крайніх з кожного боку']];
  const QUEST = [['no', 'Ні: координатор бачить лише суму, тож окреме оновлення перевірити не може'], ['yes', 'Так: безпечне агрегування лише шифрує канал'], ['norm', 'Так, якщо кожна лікарня сама повідомить величину свого оновлення']];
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
    n: 8, slug: 'post-8', read: 'підрозділи 8.2 і 8.5', lab: 0, time: 20, name: 'Десять лікарень учать одну модель', topic: 'Федеративне та розподілене навчання у бездротових системах',
    goal: 'Знайти лікарні, оновлення яких отруюють спільну модель.',
    blank: () => ({ out: [], rule: 'avg', log: [], q: '' }), make, run, inspect, SEEDS, RULE, NAMES, wait: 'Готую записи десяти лікарень…',
    warm: (v, a) => [() => make(v), () => inspect(v), ...a.log.map(q => () => run(v, q.rule, q.out))], steps: (v, a) => [() => run(v, a.rule, a.out), () => run(v, 'avg', [])], compare: v => [...RULE.map(([r]) => () => run(v, r, [])), () => run(v, 'avg', make(v).bad)],
    miss: (v, a) => !a.log.length ? 'Проведіть хоча б одне навчання.' : !a.out.length ? 'Позначте лікарні, оновлення яких не можна брати.' : !a.q ? 'Дайте відповідь про безпечне агрегування.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), hit = a.out.filter(k => d.bad.includes(k)).length, wrong = a.out.length - hit, end = run(v, a.rule, a.out).at(-1).deauth, no = run(v, 'avg', []).at(-1).deauth;
      return [
        { t: 'Отруєні оновлення', ok: hit === d.bad.length && !wrong, w: 5, part: Math.max(0, hit - wrong) / d.bad.length, right: d.bad.map(k => NAMES[k]).join(', ') + ': мають приклади деавтентифікації, але саме її їхнє оновлення вчить не помічати' },
        { t: 'Модель знову помічає деавтентифікацію', ok: end >= .8, w: 3, right: `Без захисту ${U.pct(no)}, з вашими рішеннями ${U.pct(end)}` },
        { t: 'Безпечне агрегування', ok: a.q === 'no', w: 2, right: QUEST[0][1] }];
    },
    brief: () => `<p>Десять лікарень області разом навчають детектор. Записи ефіру вони не передають, координатор отримує лише зміни чисел моделі й усереднює їх. На початку спільна модель добре помічала всі три атаки. Після кількох раундів вона майже перестала бачити деавтентифікацію.</p><p>Хтось надсилає отруєні оновлення. Перевірте, чи допоможуть стійкі правила усереднення, і знайдіть винних. Зважте, що кожна лікарня бачила не всі атаки.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v;
      const d = make(v), I = inspect(v), pp = z => { const q = Math.round(100 * z) || 0; return (q > 0 ? '+' : '') + U.num(q) + '\u00a0п.'; }, sees = h => C.ATTACKS.filter(t => h.sees[t]).map(t => ({ deauth: 'деавтентифікація', evil_twin: 'двійник', beacon_flood: 'флуд маяками' }[t])).join(', ');
      x.tool.innerHTML = `<h3>Оновлення першого раунду</h3><p>Координатор застосував кожне оновлення окремо й перевірив модель на контрольному наборі. Стовпці з назвами атак показують, на скільки пунктів змінилася повнота. Позначте лікарні, які треба виключити.</p>
        ${U.table(['Виключити', 'Які атаки бачила', 'Деавтенти­фікація', 'Двійник', 'Флуд маяками', 'Величина оновлення', 'Подібність до решти'], I.map(q => ({ cls: x.done && d.bad.includes(q.k) ? 'bad' : '', c: [`<label class="ck"><input type="checkbox" id="p8x${q.k}" data-k="${q.k}" ${a.out.includes(q.k) ? 'checked' : ''} ${x.done ? 'disabled' : ''}>${NAMES[q.k]}</label>`, sees(d.hosp[q.k]), pp(q.d.deauth), pp(q.d.evil_twin), pp(q.d.beacon_flood), U.num(q.norm, 2), U.num(q.cos, 2)] })), { cls: 'chk' })}
        ${U.list({ id: 'p8r', label: 'Як об’єднувати оновлення', options: RULE, value: a.rule, off: x.done })}<p><button type="button" class="go" id="p8go" ${x.done ? 'disabled' : ''}>Провести 10 раундів</button></p><h3>Повнота за деавтентифікацією</h3><p class="hint">Дивіться на кожну атаку окремо. Середнє за трьома могло б приховати, що одну з них модель перестала бачити.</p><div id="p8c" class="plot"></div><div id="p8l"></div>`;
      const chart = () => {
        if (!a.log.length) { U.$('#p8c', x.tool).innerHTML = '<p class="hint">Проведіть перше навчання без виключень, щоб побачити, як псується модель.</p>'; return; }
        const L = a.log.map(q => ({ ...q, h: run(v, q.rule, q.out) }));
        U.plot('#p8c', U.line({ label: 'Повнота за раундами', x: [0, ROUNDS], y: [0, 1], h: 230, xl: 'раунд', yt: [0, .25, .5, .75, 1].map(q => [q, U.pct(q)]), xt: [0, 2, 4, 6, 8, 10].map(q => [q, q]), series: L.map((q, i) => ({ cls: i === L.length - 1 ? 'own' : 'dim', pts: q.h.map((z, t) => [t, z.deauth]) })) }));
        U.$('#p8l', x.tool).innerHTML = U.table(['Спроба', 'Правило', 'Виключено', 'Деавтентифікація', 'Двійник', 'Флуд маяками'], L.map((q, i) => ({ cls: i === L.length - 1 ? 'now' : '', c: [i + 1, RULE.find(r => r[0] === q.rule)[1], q.out.length ? q.out.map(k => NAMES[k]).join(', ') : 'нікого', U.pct(q.h.at(-1).deauth), U.pct(q.h.at(-1).evil_twin), U.pct(q.h.at(-1).beacon_flood)] })));
      };
      chart();
      U.$$('[data-k]', x.tool).forEach(e => e.onchange = () => { const o = U.$$('[data-k]:checked', x.tool).map(q => +q.dataset.k); if (o.length > 5) { e.checked = false; U.say('Без половини лікарень спільне навчання втрачає сенс.', 'bad'); return; } a.out = o; x.save(); post.form(x); });
      U.$$('[name=p8r]', x.tool).forEach(e => e.onchange = () => { a.rule = U.radio(x.tool, 'p8r'); x.save(); post.form(x); });
      U.$('#p8go', x.tool).onclick = async () => { await U.busy(U.$('#p8c', x.tool), 'Десять лікарень навчаються…', async () => { run(v, a.rule, a.out); }); const k = q => q.rule + q.out.join(); if (!a.log.some(q => k(q) === k(a))) a.log = [...a.log, { rule: a.rule, out: a.out.slice() }].slice(-7); else a.log = [...a.log.filter(q => k(q) !== k(a)), { rule: a.rule, out: a.out.slice() }]; x.save(); chart(); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = `<p>Виключено: ${a.out.length ? a.out.map(k => NAMES[k]).join(', ') : 'нікого'}. Правило: ${U.low(RULE.find(r => r[0] === a.rule)[1])}.</p>` + U.list({ id: 'p8q', label: 'Координатор хоче ввімкнути безпечне агрегування. Чи зможе він і далі перевіряти кожне оновлення?', options: QUEST, value: a.q, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { a.q = U.radio(x.form, 'p8q') ?? ''; x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, d = make(v), a = x.a, L = [['Ваше рішення', a.rule, a.out, 'now'], ...RULE.map(([k, n]) => [n + ', усі десять', k, [], '']), ['Середнє без отруєних', 'avg', d.bad, 'best']];
      return U.table(['Навчання', 'Деавтентифікація', 'Двійник', 'Флуд маяками'], L.map(([n, r, o, c]) => { const e = run(v, r, o).at(-1); return { cls: c, c: [n, U.pct(e.deauth), U.pct(e.evil_twin), U.pct(e.beacon_flood)] }; })) +
        `<p>У звіті поясніть, чому середня повнота за трьома атаками приховала б погіршення однієї з них.</p><p>Дехто з чесних учасників теж погіршує виявлення деавтентифікації: такої атаки в їхній мережі не було, і модель її потроху забуває. Отруєне оновлення відрізняється тим, що лікарня має приклади атаки, а модель після неї перестає її бачити. До того ж воно більше за величиною.</p><p>Медіана й обрізане середнє добре відкидають поодинокі крайні значення, але тут не рятують: деавтентифікацію бачили лише четверо чесних учасників, а троє змовників і ті, хто її не бачив, тягнуть модель в інший бік. Найкраще зі стійких правил дало ${U.pct(Math.max(...['clip', 'median', 'trim'].map(r => run(v, r, []).at(-1).deauth)))}, навчання без отруєних оновлень – ${U.pct(run(v, 'avg', d.bad).at(-1).deauth)}. У прикладі з лекції 8 медіана й обрізане середнє допомогли, бо там мітки підмінили лише 4 клієнти з 20.</p>`;
    }
  };
  P.push(post);
})();
