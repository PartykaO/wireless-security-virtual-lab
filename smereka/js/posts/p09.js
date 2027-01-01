/* Post 9. Acceptance of a contractor's model: explanations, calibration, decision. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const KINDS = ['leak', 'level', 'calib', 'ok'], LEAN = ['n_frames', 'n_beacon', 'rssi_std', 'open_net', 'n_dst', 'rssi_missing'], SEEDS = node ? require('../seeds.js')[9] : Seeds[9];
  const CAUSE = [['leak', 'Модель впізнає запис: спирається на номер вікна або код виробника'], ['level', 'Модель прив’язалася до місця: спирається на середній рівень сигналу'], ['calib', 'Модель добре розрізняє вікна, але завищує ймовірність атаки'], ['ok', 'Суттєвих вад не видно']];
  const ACT = [['back', 'Повернути: прибрати ознаку й перевірити в іншому корпусі'], ['fix', 'Прийняти після калібрування на записах лікарні'], ['take', 'Прийняти'], ['mute', 'Прийняти й підняти поріг до 0,99']];
  const RIGHT = { leak: 'back', level: 'back', calib: 'fix', ok: 'take' };
  const make = v => K.mem(v, 'p9', () => {
    const kind = KINDS[v % 4], s0 = SEEDS[v] ?? 0, r = C.rng(v, 901, s0), all = C.rowsOf(C.campaign(v, 3 + s0)), pos = all.filter(K.isA), neg = all.filter(q => !K.isA(q)), rows = kind === 'calib' ? [...pos, ...r.mix(neg).slice(0, pos.length)] : all;
    const feats = kind === 'leak' ? [...LEAN, 'win', 'vendor'] : kind === 'level' ? [...LEAN, 'rssi_mean'] : C.BASE, sc = M.scaler(rows, feats), X = sc.all(rows), y = rows.map(K.isA);
    const m = kind === 'calib' ? M.logreg(X, y, { l2: 3 }) : kind !== 'leak' ? M.boost(X, y) : M.mlp(X, y, { seed: [v, 7], epochs: 30 }), f = q => m.one(sc.one(q));
    const ours = C.rowsOf(C.fresh(v, 60 + s0, 4)), own = { ...K.quality(rows, X.map(m.one), .5), auc: M.auc(X.map(m.one), y) }, s = ours.map(f), here = K.quality(ours, s, .5), odd = ours.map((q, i) => i).filter(i => (ours[i].session + Math.floor(ours[i].win / 5)) % 2), even = ours.map((q, i) => i).filter(i => !odd.includes(i));
    const iso = M.isotonic(odd.map(i => s[i]), odd.map(i => K.isA(ours[i]))), sE = even.map(i => s[i]), yE = even.map(i => K.isA(ours[i]));
    return { kind, feats, sc, m, f, X, rows, ours, s, own, here, rel: M.reliability(sE, yE), rel2: M.reliability(sE.map(iso), yE), iso, perHour: ours.filter(q => q.y === 'normal').length / 4 * 12 };
  });
  const bg = v => K.mem(v, 'p9b', () => make(v).X.filter((_, i) => i % 23 === 0));
  /* Mean absolute Shapley values over the two attacks that matter most. */
  const global = v => K.mem(v, 'p9g', () => { const d = make(v), r = C.rng(v, 903), S = r.mix(d.rows.filter(q => q.y === 'deauth' || q.y === 'evil_twin')).slice(0, 40), imp = Array(d.feats.length).fill(0); S.forEach(q => M.shapley(d.m.one, d.sc.one(q), bg(v), r, 40).phi.forEach((p, j) => { imp[j] += Math.abs(p) / S.length; })); return d.feats.map((f, j) => [f, imp[j]]).sort((a, b) => b[1] - a[1]); });
  const cases = v => K.mem(v, 'p9c', () => { const d = make(v), r = C.rng(v, 904), I = d.ours.map((_, i) => i), by = p => r.mix(I.filter(p)); return [by(i => d.ours[i].y === 'deauth' && d.s[i] >= .5)[0], by(i => d.ours[i].y === 'deauth' && d.s[i] < .5)[0], by(i => d.ours[i].y === 'evil_twin' && d.s[i] < .5)[0], by(i => d.ours[i].y === 'normal' && d.s[i] >= .5)[0], by(i => d.ours[i].y === 'evil_twin' && d.s[i] >= .5)[0]].filter(i => i !== undefined).slice(0, 4); });
  const local = (v, i) => K.mem(v, 'p9l' + i, () => { const d = make(v), z = M.shapley(d.m.one, d.sc.one(d.ours[i]), bg(v), C.rng(v, 905, i), 240); return { base: z.base, phi: d.feats.map((f, j) => [f, z.phi[j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) }; });
  const TOOLS = [['rec', 'Наші записи'], ['shap', 'На що спирається модель'], ['one', 'Одне рішення'], ['rel', 'Чи можна вірити ймовірності']];
  const post = {
    n: 9, slug: 'post-9', read: 'підрозділи 9.1, 9.3 і 9.4', lab: 3, time: 15, name: 'Приймання чужої моделі', topic: 'Пояснюваність, довіра та оцінювання якості моделей ШІ для кібербезпеки',
    goal: 'Вирішити, чи приймати модель підрядника, і довести це.',
    blank: () => ({ tab: 'rec', used: [], one: 0, cal: false, cause: '', act: '' }), make, global, SEEDS, late: true, wait: 'Відкриваю модель підрядника…',
    warm: (v, a, done) => [() => make(v), ...(a.tab === 'shap' || done ? [() => global(v)] : []), ...(a.tab === 'one' ? [0, 1, 2, 3].map(k => () => { const i = cases(v)[k]; if (i !== undefined) local(v, i); }) : [])], compare: v => [() => global(v)],
    miss: (v, a) => a.used.length < 3 ? 'Скористайтеся щонайменше трьома перевірками.' : !a.cause ? 'Укажіть, що виявила перевірка.' : !a.act ? 'Виберіть рішення.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), g = global(v);
      return [
        { t: 'Висновок перевірки', ok: a.cause === d.kind, w: 6, right: CAUSE.find(c => c[0] === d.kind)[1] + (d.kind === 'calib' ? `. Похибка калібрування ${U.num(d.rel.ece, 3)}, після виправлення ${U.num(d.rel2.ece, 3)}` : d.kind === 'ok' ? `. Повнота ${U.pct(d.here.avg)}, похибка калібрування ${U.num(d.rel.ece, 3)}` : `. Повнота за деавтентифікацією: у підрядника ${U.pct(d.own.rec.deauth)}, у нас ${U.pct(d.here.rec.deauth)}`) },
        { t: 'Рішення', ok: a.act === RIGHT[d.kind], w: 4, right: ACT.find(c => c[0] === RIGHT[d.kind])[1] }];
    },
    brief: v => { const d = make(v); return `<p>Підрядник здає детектор і показує звіт: «Повнота ${UI.pct(d.own.avg)}, ROC-AUC ${UI.num(d.own.auc, 3)} на наших записах». Акт приймання підписуєте ви.</p><p>Ви маєте власні записи з атаками, яких підрядник не бачив. Перевірте, на чому тримаються рішення моделі, і чи можна вірити ймовірності, яку вона показує черговому.</p>`; },
    tool(x) {
      const U = UI, a = x.a, v = x.v; if (!a.used.includes(a.tab)) { a.used = [...a.used, a.tab]; x.save(); }
      x.tool.innerHTML = `<div class="tabs" role="group" aria-label="Перевірка">${TOOLS.map(([k, n]) => `<button type="button" data-t="${k}" aria-pressed="${a.tab === k}">${n}</button>`).join('')}</div><div id="p9b"></div>`;
      const box = U.$('#p9b', x.tool), d = make(v);
      const draw = {
        rec: () => { box.innerHTML = U.table(['Атака', 'Звіт підрядника', 'Наші записи'], C.ATTACKS.map(k => [C.LABEL[k], U.pct(d.own.rec[k]), U.pct(d.here.rec[k])]).concat([['хибних тривог на годину', U.num(d.own.fpr * d.perHour), U.num(d.here.fpr * d.perHour)]]), { cap: 'Поріг 0,5, як радить підрядник' }) + `<p class="hint">У модель входять ознаки: ${d.feats.map(f => `<code>${f}</code>`).join(' ')}</p>`; },
        shap: () => { const g = global(v), top = g[0][1]; box.innerHTML = `<p>Середній внесок ознаки в рішення (значення Шеплі). Узято 40 вікон із деавтентифікацією та двійниками, на яких підрядник показував модель.</p>` + U.bars(g.slice(0, 8).map(([f, z]) => ({ n: C.FNAME[f], v: z, t: U.num(z, 3), cls: 'own' })), top); },
        one: () => { const L = cases(v), i = L[Math.min(a.one, L.length - 1)], z = local(v, i), r = d.ours[i], mx = Math.max(...z.phi.map(q => Math.abs(q[1]))); box.innerHTML = `<div class="tabs" role="group" aria-label="Вікно">${L.map((q, k) => `<button type="button" data-c="${k}" aria-pressed="${q === i}">${C.LABEL[d.ours[q].y][0].toUpperCase() + C.LABEL[d.ours[q].y].slice(1)}, оцінка ${U.num(d.s[q], 2)}</button>`).join('')}</div><p>Насправді це ${C.LABEL[r.y]}. Середня оцінка моделі ${U.num(z.base, 2)}, для цього вікна ${U.num(d.s[i], 2)}. Червоні смуги підштовхнули до тривоги, сині від неї відвели.</p>` + U.bars(z.phi.slice(0, 7).map(([f, p]) => ({ n: `${C.FNAME[f]}: ${f === 'vendor' ? r[f] : U.num(r[f], f.includes('rssi') ? 1 : 0)}`, v: Math.abs(p), t: (p > 0 ? '+' : '−') + U.num(Math.abs(p), 3), cls: p > 0 ? 'foe' : 'own' })), mx); U.$$('[data-c]', box).forEach(b => b.onclick = () => { a.one = +b.dataset.c; x.save(); draw.one(); }); },
        rel: () => { const q = a.cal ? d.rel2 : d.rel; box.innerHTML = `<p>Якщо модель каже «0,7», атака має бути приблизно в 70\u00a0% таких вікон. Тоді точки лежать на прямій.</p><div id="p9r" class="plot"></div><p>Похибка калібрування ECE: <b>${U.num(q.ece, 3)}</b>. У цій вправі прийнятна похибка до 0,015. <button type="button" id="p9k" aria-pressed="${a.cal}">${a.cal ? 'Показати без калібрування' : 'Відкалібрувати на половині наших записів'}</button></p>`; U.plot(U.$('#p9r', box), U.line({ label: 'Діаграма надійності', x: [0, 1], y: [0, 1], h: 260, xl: 'що каже модель', xt: [0, .25, .5, .75, 1].map(t => [t, U.num(t, 2)]), yt: [0, .5, 1].map(t => [t, U.num(t, 1)]), series: [{ cls: 'dim', dash: true, pts: [[0, 0], [1, 1]] }, { cls: 'own', pts: q.bins.filter(b => b.n).map(b => [b.conf, b.acc]) }], marks: q.bins.filter(b => b.n).map(b => ({ x: b.conf, y: b.acc, r: 3 + Math.min(6, Math.sqrt(b.n) / 5), cls: 'own', shape: 'dot', tip: `Модель каже ${U.num(b.conf, 2)}, насправді атак ${U.num(b.acc, 2)}, вікон ${b.n}` })) })); U.$('#p9k', box).onclick = () => { a.cal = !a.cal; x.save(); draw.rel(); }; }
      };
      draw[a.tab]();
      U.$$('[data-t]', x.tool).forEach(b => b.onclick = async () => { a.tab = b.dataset.t; x.save(); if (a.tab === 'shap' || a.tab === 'one') await U.busy(box, 'Рахую внески ознак…', async () => { a.tab === 'shap' ? global(v) : cases(v).forEach(i => local(v, i)); }); x.redraw(); });
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.list({ id: 'p9q', label: 'Що показала перевірка?', options: CAUSE, value: a.cause, off: x.done }) + U.list({ id: 'p9w', label: 'Ваше рішення', options: ACT, value: a.act, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { a.cause = U.radio(x.form, 'p9q') ?? ''; a.act = U.radio(x.form, 'p9w') ?? ''; x.save(); });
    },
    review(x) {
      const U = UI, d = make(x.v), text = { leak: 'Серед найважливіших ознак є відомості про запис. На стенді підрядника атаки йшли за розкладом і з одного адаптера, тож модель відповідала за номером вікна й кодом виробника. У вас розклад і адаптер інші, і повнота впала. Калібрування цього не виправить: модель шукає не те.', level: 'Модель зважає на середній рівень сигналу, бо на стенді порушник щоразу стояв на тому самому місці. У вас відстані інші, і частину атак вона приймає за норму. Потрібна модель без цієї ознаки, перевірена в іншому корпусі.', calib: 'Модель правильно впорядковує вікна й помічає більшість атак. Але її вчили на вибірці, де атак була половина, тому вона завищує ймовірність: каже «0,6» там, де атака буває в одному вікні з багатьох. Калібрування на ваших записах виправляє числа, не змінюючи порядку вікон.', ok: `Модель спирається на ознаки самої атаки, а її ймовірностям можна вірити. ${d.here.avg < d.own.avg - .01 ? 'На ваших записах повнота нижча, ніж у звіті, бо це нове місце, але жодної атаки модель не перестала бачити.' : 'На ваших записах вона працює не гірше, ніж у звіті.'} Відмовляти без причини теж помилка. Після приймання стежте за дрейфом, як у пості 6.` }[d.kind];
      return U.table(['Показник', 'Звіт підрядника', 'Наші записи', 'Після калібрування'], [['Середня повнота', U.pct(d.own.avg), U.pct(d.here.avg), 'залежить від нового порогу'], ['Похибка калібрування', 'не вказано', U.num(d.rel.ece, 3), U.num(d.rel2.ece, 3)], ['Найважливіша ознака', 'не вказано', C.FNAME[global(x.v)[0][0]], 'та сама']]) + `<p>${text}</p>`;
    }
  };
  P.push(post);
})();
