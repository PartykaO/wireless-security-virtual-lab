/* Post 12. The satellite receiver on the roof: jamming, shading, spoofing, and an alarm that survives a move to another receiver. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const T = 360, SAT = 7, SEEDS = (node ? require('../seeds.js') : Seeds)[12] ?? {};
  const EVENT = [['jam', 'Глушіння'], ['shade', 'Затінення частини неба'], ['spoof', 'Підміна сигналу']];
  const IND = [['cn0', 'C/N₀'], ['agc', 'АРП'], ['jam', 'завади'], ['hacc', 'похибка']], VIEW = [['agc', 'Лічильник АРП'], ['jam', 'Показник завад'], ['used', 'Супутників у розв’язку'], ['hacc', 'Заявлена похибка, м'], ['pos', 'Зсув від відомого місця, м']];
  const SIGN = { cn0: -1, agc: -1, jam: 1, hacc: 1 }, SPOOF = [['ref', 'Порівняти координати з незалежним джерелом: відомим місцем або датчиком руху'], ['low', 'Знизити поріг для C/N₀'], ['more', 'Дочекатися, доки приймач знайде більше супутників'], ['acc', 'Довіритися заявленій похибці, адже вона мала']];
  const mean = z => z.reduce((s, x) => s + x, 0) / z.length, sd = z => { const m = mean(z); return Math.sqrt(mean(z.map(x => (x - m) * (x - m)))); }, med = z => { const s = z.slice().sort((p, q) => p - q), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  /* Two receivers hear the same six minutes; the second has another scale of the gain counter and a weaker antenna. */
  const make = v => K.mem(v, 'p12', () => {
    const r = C.rng(v, 1201, SEEDS[v] ?? 0), len = { jam: r.int(42, 56), shade: r.int(30, 40), spoof: r.int(38, 48) }, ev = []; let t = r.int(114, 132);
    for (const k of r.mix(['jam', 'shade', 'spoof'])) { ev.push({ k, a: t, b: t + len[k] }); t += len[k] + r.int(18, 26); }
    const env = Array.from({ length: T }, (_, i) => { const e = ev.find(q => i >= q.a && i < q.b); return e ? { k: e.k, g: Math.min(1, (i - e.a + 1) / 3, (e.b - i) / 3), s: i - e.a } : { k: '', g: 0, s: 0 }; });
    const deep = r.uni(10, 16), hid = r.mix([0, 1, 2, 3, 4, 5, 6]).slice(0, 3), dip = hid.map(() => r.uni(12, 18)), even = r.uni(46.5, 49), drift = r.uni(2, 4), agcJ = r.uni(.26, .4), agcS = r.uni(.02, .05), jamJ = r.uni(45, 90), hJ = r.uni(4, 9), hS = r.uni(1.5, 2.2), base = Array.from({ length: SAT }, (_, i) => 46 - 1.9 * i + r.uni(-1, 1)), wob = base.map(() => 0);
    const cn0 = env.map(e => base.map((b, i) => { wob[i] = .96 * wob[i] + r.norm(0, .22); let x = b + wob[i]; if (e.k === 'jam') x -= deep * e.g * (1 + .06 * (i - 3)); if (e.k === 'shade' && hid.includes(i)) x -= dip[hid.indexOf(i)] * e.g; if (e.k === 'spoof') x += (even + .3 * wob[i] - x) * e.g; return x; })), A = r.uni(3200, 4300), J = r.uni(8, 14), H = r.uni(1.3, 2), N = r.int(14, 17); let h = H, p = 0;
    const one = o => { const n = C.rng(v, 1202, o.id); h = H; return { id: o.id, cn0: cn0.map(c => c.map(x => Math.max(6, x + o.cn + n.norm(0, o.noise)))), agc: env.map(e => Math.round(o.agc * A * (1 - (e.k === 'jam' ? agcJ : e.k === 'spoof' ? agcS : 0) * e.g + n.norm(0, .0035)))), jam: env.map(e => Math.max(0, Math.round(o.jam * (J + (e.k === 'jam' ? jamJ : e.k === 'spoof' ? 1.5 : 0) * e.g + n.norm(0, .7))))), used: env.map(e => Math.max(4, Math.round(N - o.lost - (e.k === 'jam' ? 10 : e.k === 'shade' ? 4 : e.k === 'spoof' ? -1 : 0) * e.g + n.norm(0, .35)))), hacc: env.map(e => { const to = H * (e.k === 'jam' ? hJ : e.k === 'shade' ? hS : e.k === 'spoof' ? .8 : 1); h += (to - h) * (to > h ? .22 : .3); return Math.round(o.hacc * (h + n.norm(0, .02)) * 100) / 100; }), pos: env.map(e => (e.k === 'spoof' ? drift * e.s : e.k === 'jam' ? 2.2 * h * e.g : 0) + Math.abs(n.norm(.9, .4))) }; };
    return { ev, env, two: [one({ id: 1, cn: 0, noise: .35, agc: 1, jam: 1, lost: 0, hacc: 1 }), one({ id: 2, cn: -r.uni(4.5, 7.5), noise: .7, agc: r.uni(.45, .65), jam: r.uni(3, 5), lost: 6, hacc: 1.4 })] };
  });
  const raw = (rec, k) => k === 'cn0' ? rec.cn0.map(mean) : rec[k], floor = { cn0: () => .5, agc: m => .01 * m, jam: () => 1, hacc: m => .02 * m };
  /* Threshold: k sigma from the baseline. Relative: every receiver has its own baseline. Absolute: the numbers of the first receiver go to the second. */
  const line = (rec, o) => { const b = raw(rec, o.ind).slice(0, o.base), m = mean(b); return m + SIGN[o.ind] * o.k * Math.max(sd(b), floor[o.ind](m)); };
  const alarm = (v, i, o) => { const d = make(v), x = raw(d.two[i], o.ind), t = line(d.two[o.rel === 'own' ? i : 0], o); return x.map(z => SIGN[o.ind] < 0 ? z < t : z > t); };
  const rate = (v, on) => { const { env, ev } = make(v), e = ev.find(q => q.k === 'jam'), J = [...Array(T).keys()].filter(t => t >= e.a && t < e.b), first = J.find(t => on[t]), near = t => ev.some(q => q.k !== 'shade' && t >= q.a - 1 && t < q.b + 8); return { hit: J.filter(t => on[t]).length / J.length, fp: on.filter((z, t) => z && !near(t)).length, wait: first === undefined ? NaN : first - e.a }; };
  const test = (v, i, o) => rate(v, alarm(v, i, o)), good = q => q.hit >= .9 && q.fp <= 5, SURE = { ind: 'agc', rel: 'own', base: 100, k: 4 };
  /* Two models for the review: a forest checked by blocks of a minute and an isolation forest that knows only the quiet baseline
     (its threshold leaves two alarms in the hundred quiet seconds). */
  const table = rec => { const f = ['cn0', 'agc', 'jam', 'hacc'].map(k => { const x = raw(rec, k), m = med(x.slice(0, 100)); return k === 'cn0' || k === 'jam' ? x.map(z => z - m) : x.map(z => z / m); }), s = rec.cn0.map(sd); return Array.from({ length: T }, (_, t) => [...f.map(z => z[t]), s[t]]); };
  const learned = v => K.mem(v, 'p12m', () => {
    const d = make(v), X = table(d.two[0]), y = d.env.map(e => e.k === 'jam' ? 1 : 0), all = y.reduce((s, q) => s + q, 0), on = Array(T).fill(false); let most = 0;
    for (let b = 0; b < T; b += 60) { const tr = [...Array(T).keys()].filter(t => t < b || t >= b + 60); most = Math.max(most, 1 - tr.filter(t => y[t]).length / all); if (!tr.some(t => y[t])) continue; const m = M.many(tr.map(t => X[t]), tr.map(t => y[t]), 2, { trees: 60, seed: [v, 1203, b] }); for (let t = b; t < Math.min(T, b + 60); t++) on[t] = m.one(X[t]) >= .5; }
    const f = M.iforest(X.slice(0, 100), { seed: [v, 1204] }), s = X.map(f.one), t = s.slice(0, 100).sort((p, q) => p - q)[97], odd = s.map(z => z > t);
    return { forest: rate(v, on), most, alone: rate(v, odd), kind: Object.fromEntries(d.ev.map(e => [e.k, odd.slice(e.a, e.b).filter(Boolean).length / (e.b - e.a)])) };
  });
  const post = {
    n: 12, slug: 'post-12', lead: 'Блок про GNSS до лекції 6', read: 'підрозділи 3.6, 6.2 і 6.5', lab: 2, time: 20, name: 'Приймач каже, що все добре', topic: 'Виявлення глушіння й підміни супутникової навігації',
    goal: 'Відрізнити глушіння GNSS від затінення й підміни та налаштувати тривогу.',
    blank: () => ({ ev: ['', '', ''], view: 'agc', ind: 'cn0', rel: 'one', base: 200, k: 4, spoof: '' }), make, test, good, learned, SEEDS, SURE, IND,
    compare: v => [() => learned(v)],
    miss: (v, a) => a.ev.some(q => !q) ? 'Назвіть причину кожної з трьох подій.' : !a.spoof ? 'Укажіть, як виявити підміну.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), n = d.ev.filter((e, i) => e.k === a.ev[i]).length, o = test(v, 0, a), z = test(v, 1, a), say = q => `помічено ${U.pct(q.hit)} часу глушіння, хибних секунд ${q.fp}`;
      return [
        { t: `Причини подій: ${n} із 3`, ok: n === 3, w: 3, part: n / 3, right: d.ev.map((e, i) => `${'АБВ'[i]}: ${EVENT.find(q => q[0] === e.k)[1].toLowerCase()}`).join('; ') },
        { t: 'Тривога на вашому приймачі', ok: good(o), w: 2, right: `${U.cap(say(o))}. АРП і показник завад не реагують на затінення, а C/N₀ і похибка реагують` },
        { t: 'Тривога на іншому приймачі', ok: good(z), w: 3, right: `${U.cap(say(z))}. Поріг відносно власного базового рівня переноситься, абсолютне число – ні` },
        { t: 'Базова ділянка без подій', ok: a.base <= d.ev[0].a, w: 1, right: `Перша подія почалася на ${d.ev[0].a}-й секунді, тож базовий рівень беруть з ${d.ev[0].a > 100 ? 'перших 100' : 'перших 50'} секунд` },
        { t: 'Як помітити підміну', ok: a.spoof === 'ref', w: 1, right: 'За незалежним джерелом. Приймач сам показує сильні супутники, малу похибку й хибне місце' }];
    },
    brief: () => `<p>На гелікоптерному майданчику лікарні працює приймач GNSS. Щосекунди він записує для семи супутників C/N₀, тобто відношення потужності сигналу до густини шуму, а також лічильник автоматичного регулювання підсилення (АРП), показник завад і заявлену похибку. Приймач стоїть нерухомо, його координати відомі.</p><p>За шість хвилин сталися три події: А, Б і В. Для кожної виберіть найімовірніше пояснення в межах цієї симуляції. Зсув координат сам по собі причини не встановлює. Потім налаштуйте тривогу на глушіння так, щоб вона працювала й на сусідньому приймачі іншої моделі.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v), R = d.two[0], off = x.done, bands = d.ev.map((e, i) => ({ a: e.a, b: e.b, t: 'АБВ'[i] })), xt = [0, 60, 120, 180, 240, 300, 360].map(q => [q, U.num(q)]);
      x.tool.innerHTML = `<h3>C/N₀ семи супутників, дБ-Гц</h3><div id="p12a" class="plot"></div><h3>Інші показники приймача</h3><div class="tabs" role="group" aria-label="Показник">${VIEW.map(([k, n]) => `<button type="button" data-w="${k}" aria-pressed="${a.view === k}">${n}</button>`).join('')}</div><div id="p12b" class="plot"></div>
        <h3>Тривога на глушіння</h3><div class="pol">${U.seg({ id: 'p12i', label: 'За яким показником', options: IND, value: a.ind, off })}${U.seg({ id: 'p12r', label: 'Поріг для кожного приймача', options: [['one', 'одне число для всіх'], ['own', 'від власного базового рівня']], value: a.rel, off })}${U.seg({ id: 'p12s', label: 'Базовий рівень за перші', options: [[50, '50 с'], [100, '100 с'], [200, '200 с']], value: a.base, off })}${U.range({ id: 'p12k', label: 'Відхилення від базового рівня, σ', min: 1, max: 10, step: .5, value: a.k, fmt: z => U.num(z, z % 1 ? 1 : 0), off })}</div><div id="p12t"></div>`;
      const cn = R.cn0.map(mean); U.plot('#p12a', U.line({ label: 'C/N₀ семи супутників і їхнє середнє', x: [0, T], y: [10, 55], h: 240, xl: 'секунди', xt, bands, series: [...Array.from({ length: SAT }, (_, i) => ({ cls: 'dim', pts: R.cn0.map((c, t) => [t, c[i]]) })), { cls: 'own', pts: cn.map((c, t) => [t, c]), end: 'середнє', dy: -10 }] }));
      const view = () => { const s = R[a.view], lo = Math.min(...s), hi = Math.max(...s), p = (hi - lo) * .08 || 1; U.plot('#p12b', U.line({ label: VIEW.find(q => q[0] === a.view)[1], x: [0, T], y: [Math.max(0, lo - p), hi + p], h: 200, left: 52, xl: 'секунди', xt, bands, series: [{ cls: 'own', pts: s.map((z, t) => [t, z]) }] })); };
      const res = () => { U.$('#p12t', x.tool).innerHTML = U.table(['Приймач', 'Помічено часу глушіння', 'Хибних секунд', 'Затримка'], [0, 1].map(i => { const q = test(v, i, a); return { cls: good(q) ? 'best' : '', c: [i ? 'сусідній, іншої моделі' : 'ваш', U.pct(q.hit), U.num(q.fp), Number.isNaN(q.wait) ? 'немає' : `${q.wait} с`] }; })) + '<p class="hint">Потрібно щонайменше 90\u00a0% і не більше 5 хибних секунд на обох приймачах.</p>'; };
      view(); res();
      U.$$('[data-w]', x.tool).forEach(b => b.onclick = () => { a.view = b.dataset.w; x.save(); U.$$('[data-w]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); view(); });
      [['p12i', 'ind', String], ['p12r', 'rel', String], ['p12s', 'base', Number]].forEach(([id, k, f]) => U.$$(`[name=${id}]`, x.tool).forEach(e => e.onchange = () => { a[k] = f(U.radio(x.tool, id)); x.save(); res(); }));
      U.$('#p12k', x.tool).oninput = e => { a.k = +e.target.value; U.$('#p12k-o', x.tool).textContent = U.num(a.k, a.k % 1 ? 1 : 0); x.save(); res(); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = [0, 1, 2].map(i => U.select({ id: 'p12e' + i, label: `Подія ${'АБВ'[i]}`, options: EVENT, value: a.ev[i], off: x.done })).join('') + U.list({ id: 'p12p', label: 'Як виявити підміну, якщо сам приймач її не бачить?', options: SPOOF, value: a.spoof, off: x.done });
      x.form.onchange = () => { a.ev = [0, 1, 2].map(i => U.val(x.form, 'p12e' + i)); a.spoof = U.radio(x.form, 'p12p') ?? ''; x.save(); };
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, m = learned(v), row = (n, o, c) => { const q = test(v, 0, o), z = test(v, 1, o); return { cls: c, c: [n, U.pct(q.hit), U.num(q.fp), U.pct(z.hit), U.num(z.fp)] }; }, S = k => ({ ...SURE, ind: k }), f = m.forest, g = m.alone, line = test(v, 0, SURE);
      return '<p>У звіті для кожної події наведіть два спостереження й одне інше можливе пояснення.</p>' + U.table(['Тривога', 'Ваш приймач: помічено', 'хибних с', 'Інший: помічено', 'хибних с'], [row('Ваше налаштування', a, 'now'), row('Середнє C/N₀, від базового рівня', S('cn0'), ''), row('Заявлена похибка, від базового рівня', S('hacc'), ''), row('Показник завад, від базового рівня', S('jam'), ''), row('АРП, від базового рівня', SURE, 'best'), row('АРП, одне число для всіх', { ...SURE, rel: 'one' }, ''), { cls: '', c: ['Випадковий ліс, перевірка блоками по 60 с', U.pct(f.hit), U.num(f.fp), 'не перевіряли', ''] }, { cls: '', c: ['Isolation Forest, знає лише тихий ефір', U.pct(g.hit), U.num(g.fp), 'не перевіряли', ''] }]) +
        `<p>Глушіння підіймає шум для всіх супутників одразу: C/N₀ падає в усіх, АРП зменшує підсилення, показник завад росте. Затінення закриває частину неба, тому слабшають лише окремі супутники, а АРП не змінюється. Підміна найтихіша: сигнали сильні й майже однакові, похибка мала, а координати повзуть геть від відомого місця.</p><p>${f.hit < .5 ? `Випадковий ліс ${f.hit < .005 ? 'не помітив глушіння зовсім' : `помітив лише ${U.pct(f.hit)} часу глушіння`}. ${m.most > .995 ? 'Усе глушіння потрапило в один блок перевірки, тож у навчанні не лишилося жодного прикладу' : `${U.pct(m.most)} глушіння потрапило в один блок перевірки, тож у навчанні прикладів майже не лишилося`}. Подія в записі одна, і моделі нема на чому вчитися. Простому порогу приклади не потрібні` : line.hit >= f.hit - .02 ? 'Простий поріг на АРП тут не поступається випадковому лісу. Подія одна, ознака очевидна, і модель нічого не додає' : 'Ліс помітив трохи більше секунд, ніж простий поріг, але йому потрібні розмічені приклади глушіння, а порогу – ні'}. Isolation Forest знає лише тихий ефір і тривожиться на все незвичне: на ${U.pct(m.kind.jam)} часу глушіння, ${U.pct(m.kind.shade)} затінення і ${U.pct(m.kind.spoof)} підміни. Причини він не називає.</p><p>Один запис з однією атакою не доводить, що тривога працюватиме завжди. У лабораторній роботі 2 ті самі показники беруть із реального запису приймача, а тут запис змодельовано.</p>`;
    }
  };
  P.push(post);
})();
