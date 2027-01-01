/* Post 4. An autoencoder that knows only normal traffic meets an attack absent from the training data. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const KIND = ['deauth', 'auth_flood', 'probe_flood'], NECK = [1, 2, 3, 5, 8], MAXE = 60, F = C.BASE;
  const TYPES = [['deauth', 'Підроблені кадри деавтентифікації від імені точки доступу'], ['auth_flood', 'Потік запитів автентифікації, що займає пам’ять точки'], ['probe_flood', 'Потік запитів зондування'], ['reboot', 'Звичайне перезавантаження точки доступу'], ['spot', 'Точка доступу на телефоні відвідувача']];
  const PLAN = [['cls', 'Лише класифікатор'], ['ae', 'Лише автоенкодер'], ['both', 'Обидва: тривога від будь-якого']];
  const SEEDS = node ? require('../seeds.js')[4] : Seeds[4];
  const make = v => K.mem(v, 'p4', () => {
    const u = KIND[(v + (SEEDS[v] ?? 0)) % 3], tag = SEEDS[v] ? 160 + SEEDS[v] : 2, rows = K.campaign(v), known = rows.filter(r => r.y !== 'deauth'), learn = known.filter(r => r.session % 3), hold = rows.filter(r => r.y === 'normal' && r.session % 3 === 0);
    const night = C.fresh(v, tag, 3, u === 'deauth' ? {} : { extra: u, only: ['evil_twin', 'beacon_flood', u] }), test = C.rowsOf(night);
    const nor = learn.filter(r => r.y === 'normal'), sc = M.scaler(nor, F);
    return { u, learn, hold, night, test, sc, X: sc.all(nor), V: sc.all(hold), T: sc.all(test) };
  });
  const cls = v => K.mem(v, 'p4c', () => { const d = make(v), m = M.fit('HGB', d.learn, F, [v, 7]); return { m, hold: m.rows(d.hold), test: m.rows(d.test) }; });
  /* Training continues from where it stopped; the same number of epochs always gives the same network. */
  function ae(v, m, epochs) {
    const d = make(v), k = K.mem(v, 'p4ae' + m, () => ({ net: M.autoencoder(F.length, m, [v, m]), hist: [], snaps: {} }));
    const loss = Z => Z.reduce((s, x) => s + k.net.err(x), 0) / Z.length;
    while (k.hist.length < epochs) { k.net.epoch(d.X, null, .005, 64); k.hist.push([loss(d.X), loss(d.V)]); if (k.hist.length % 10 === 0) k.snaps[k.hist.length] = { w: k.net.get(), hold: d.V.map(k.net.err), test: d.T.map(k.net.err) }; }
    const parts = i => { const n = M.autoencoder(F.length, m, [v, m]); n.set(k.snaps[epochs].w); return n.parts(d.T[i]); };
    return { hist: k.hist.slice(0, epochs), ...k.snaps[epochs], parts };
  }
  const grow = (v, m, ep) => Array.from({ length: ep / 10 }, (_, i) => () => ae(v, m, 10 * i + 10));
  const scheme = (v, a, plan) => {
    const d = make(v), c = cls(v), e = ae(v, a.m, a.ep), al = 1 - a.pct / 100, half = plan === 'both' ? al / 2 : al, tc = M.threshold(c.hold, half), te = M.threshold(e.hold, half);
    const hit = d.test.map((_, i) => (plan !== 'ae' && c.test[i] >= tc) || (plan !== 'cls' && e.test[i] >= te) ? 1 : 0), types = [d.u, 'evil_twin', 'beacon_flood'].filter((t, i, z) => z.indexOf(t) === i);
    return { ...K.quality(d.test, hit, 1, types), types };
  };
  const post = {
    n: 4, slug: 'post-4', read: 'підрозділ 4.5', lab: 2, time: 20, name: 'Атака, якої не було в навчанні', topic: 'Глибоке навчання для аналізу мережевого та радіочастотного трафіку',
    goal: 'Навчити автоенкодер на звичайному ефірі та впізнати нову атаку.',
    blank: () => ({ m: 2, ep: 0, tried: {}, pct: 99, type: '', plan: '', sel: -1 }), make, ae, cls, scheme, TYPES, NECK, SEEDS,
    warm: (v, a) => a.ep ? [() => make(v), ...grow(v, a.m, a.ep)] : [], steps: v => [() => cls(v), ...grow(v, NECK.at(-1), MAXE)],
    miss: (v, a) => !a.ep ? 'Навчіть автоенкодер.' : !a.type ? 'Назвіть, що сталося вночі.' : !a.plan ? 'Виберіть, хто стоятиме на чергуванні.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), h = ae(v, a.m, a.ep).hist.at(-1)[1], ref = ae(v, NECK.at(-1), MAXE).hist.at(-1)[1], s = Object.fromEntries(PLAN.map(([p]) => [p, scheme(v, a, p)]));
      return [
        { t: 'Мережу навчено достатньо', ok: h <= Math.max(.22, ref * 2.6), w: 2, right: `Похибка на відкладених записах ${U.num(h, 2)}. Мережа, що стискає ознаки до ${NECK.at(-1)} чисел, після ${MAXE} епох дає ${U.num(ref, 2)}` },
        { t: 'Поріг за часткою хибних тривог', ok: a.pct >= 98 && a.pct <= 99.7, w: 1, right: '99-й перцентиль похибки на звичайних вікнах дає близько 1\u00a0% хибних тривог' },
        { t: 'Нову атаку названо', ok: a.type === d.u, w: 4, right: TYPES.find(t => t[0] === d.u)[1] },
        { t: 'Хто стоїть на чергуванні', ok: a.plan === 'both', w: 3, right: `Обидва: найслабше місце пари ${U.pct(Math.min(...Object.values(s.both.rec)))}, класифікатора ${U.pct(Math.min(...Object.values(s.cls.rec)))}, автоенкодера ${U.pct(Math.min(...Object.values(s.ae.rec)))}` }];
    },
    brief: () => `<p>Класифікатор навчено на двох атаках: двійнику точки доступу та флуді маяками. Уночі персонал скаржився на зв’язок, а класифікатор мовчав: такої атаки він ніколи не бачив.</p><p>Навчіть автоенкодер. Ця нейронна мережа стискає ознаки вікна до кількох чисел і відновлює їх. Вона бачила тільки звичайний ефір, тому на незвичному вікні похибка реконструкції може бути більшою. Причини похибка не називає: спершу перегляньте кадри. Знайдіть такі вікна в нічному записі та з’ясуйте, що сталося.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v);
      x.tool.innerHTML = `${U.seg({ id: 'p4m', label: 'До скількох чисел стискати 11 ознак', options: NECK.map(m => [m, m]), value: a.m, off: x.done })}
        <p><button type="button" class="go" id="p4go" ${x.done || a.ep >= MAXE ? 'disabled' : ''}>${a.ep ? 'Навчати ще 10 епох' : 'Навчати 10 епох'}</button> <span class="hint">Пройдено епох: ${a.ep} з ${MAXE}</span></p>
        <div id="p4l" class="plot"></div>${Object.keys(a.tried).length > 1 ? U.bars(Object.entries(a.tried).map(([m, [e, z]]) => ({ n: `${m} ${U.plural(+m, 'число', 'числа', 'чисел')}, ${e} епох`, v: z, t: U.num(z, 2), cls: +m === a.m ? 'own' : 'dim' })), .6, 'Похибка на відкладених записах', true) : ''}${a.ep ? `${U.range({ id: 'p4p', label: 'Перцентиль похибки на звичайних вікнах, від якого подавати тривогу', min: 90, max: 99.9, step: .1, value: a.pct, fmt: z => U.num(z, 1), off: x.done })}<h3>Нічний запис</h3><p>Кожна позначка – вікно одного передавача. Натисніть на ту, що вище від порога, і подивіться кадри.</p><div id="p4n" class="plot"></div><div id="p4w"></div>` : ''}`;
      if (a.ep) { const h = ae(v, a.m, a.ep).hist, top = Math.min(1.2, Math.max(...h.map(q => q[1])) * 1.05); U.plot(U.$('#p4l', x.tool), U.line({ label: 'Похибка реконструкції за епохами', x: [0, MAXE], y: [0, top], h: 190, xl: 'епоха', series: [{ cls: 'dim', pts: h.map((q, i) => [i + 1, q[0]]) }, { cls: 'own', pts: h.map((q, i) => [i + 1, q[1]]), end: h.length > 8 ? `відкладені записи: ${U.num(h.at(-1)[1], 2)}` : '', dy: 24 }] })); }
      else U.$('#p4l', x.tool).innerHTML = '<p class="hint">Тут з’явиться похибка реконструкції.</p>';
      const paint = () => {
        const e = ae(v, a.m, a.ep), t = M.threshold(e.hold, 1 - a.pct / 100), lg = z => Math.log10(Math.max(.003, z)), pts = d.test.map((r, i) => ({ r, i, x: (r.session - 10) * 60 + r.win, y: lg(e.test[i]), al: e.test[i] >= t }));
        U.plot(U.$('#p4n', x.tool), U.line({ label: 'Похибка реконструкції кожного вікна за ніч', x: [0, 180], y: [-2.6, 1.4], h: 270, left: 40, xl: 'хвилини запису', xt: [0, 36, 72, 108, 144, 180].map(q => [q, U.num(q / 12)]), yt: [-2, -1, 0, 1].map(q => [q, U.num(Math.pow(10, q), Math.max(0, -q))]), series: [], refs: [{ y: lg(t), t: 'поріг ' + U.num(t, 2) }], marks: pts.filter(p => p.al || p.i % 3 === 0).map(p => ({ x: p.x, y: p.y, r: p.al ? 4.5 : 2.2, cls: (p.al ? 'unk' : 'dim') + (p.i === a.sel ? ' sel' : ''), tip: p.al ? `${U.who(v, p.r.ta, p.r.session)}: похибка ${U.num(e.test[p.i], 2)}` : '', attr: p.al ? `data-w="${p.i}" role="button"` : '' })) }), h => U.choose(h, m => { a.sel = +m.dataset.w; x.save(); paint(); }));
        const w = U.$('#p4w', x.tool), n = pts.filter(p => p.al).length;
        if (a.sel < 0 || !d.test[a.sel]) { w.innerHTML = `<p class="hint">Вікон над порогом: ${n}. Виберіть одне з них.</p>`; return; }
        const r = d.test[a.sel], er = e.parts(a.sel), top = F.map((f, j) => [f, er[j]]).sort((p, q2) => q2[1] - p[1]).slice(0, 4), sum = er.reduce((s, z) => s + z, 0);
        w.innerHTML = `<h3>${/^AP-/.test(r.ta) ? 'Точка ' : 'Передавач з адресою '}${U.who(v, r.ta, r.session)}, вікно ${r.win + 1} запису ${r.session - 9}</h3><div class="two"><div>${U.bars(top.map(([f, z]) => ({ n: C.FNAME[f], v: z / sum, t: U.pct(z / sum), cls: 'unk' })), 1, 'Що мережа не змогла відновити')}</div><div>${U.table(['Ознака', 'У вікні', 'Звичайне значення'], top.slice(0, 3).map(([f]) => { const z = d.learn.filter(p => p.y === 'normal').map(p => p[f]).filter(p => !Number.isNaN(p)); return [C.FNAME[f], U.num(r[f], f.includes('rssi') ? 1 : 0), U.num(M.quantile(z, .05), 0) + ' – ' + U.num(M.quantile(z, .95), 0)]; }))}</div></div>${U.frames(r)}`;
      };
      if (a.ep) paint();
      U.$$('[name=p4m]', x.tool).forEach(e => e.onchange = () => { a.m = +U.radio(x.tool, 'p4m'); a.ep = a.tried[a.m]?.[0] ?? 0; a.sel = -1; x.save(); x.redraw(); });
      U.$('#p4go', x.tool).onclick = async () => { await U.busy(x.tool, 'Навчаю автоенкодер…', async () => { ae(v, a.m, a.ep + 10); }); a.ep += 10; a.tried = { ...a.tried, [a.m]: [a.ep, ae(v, a.m, a.ep).hist.at(-1)[1]] }; x.save(); x.redraw(); };
      const p = U.$('#p4p', x.tool); if (p) p.oninput = () => { a.pct = +p.value; U.$('#p4p-o', x.tool).textContent = U.num(a.pct, 1); x.save(); clearTimeout(p.h); p.h = setTimeout(paint, 90); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.list({ id: 'p4t', label: 'Що сталося вночі?', options: TYPES, value: a.type, off: x.done }) + U.list({ id: 'p4s', label: 'Хто стоятиме на чергуванні далі?', options: PLAN, value: a.plan, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { a.type = U.radio(x.form, 'p4t') ?? ''; a.plan = U.radio(x.form, 'p4s') ?? ''; x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, d = make(v), weak = Object.entries(scheme(v, a, 'ae').rec).sort((p, q) => p[1] - q[1])[0];
      return U.table(['На чергуванні', ...scheme(v, a, 'cls').types.map(t => C.LABEL[t] + (t === d.u ? ' (нова)' : '')), 'Хибні тривоги'], PLAN.map(([p, n]) => { const s = scheme(v, a, p); return { cls: p === 'both' ? 'best' : '', c: [n, ...s.types.map(t => U.pct(s.rec[t])), U.pct(s.fpr, 1)] }; })) +
        `<p>Класифікатор шукає схожість із прикладами, які йому показали. Нова атака ні на що з них не схожа, тож він упевнено відповідає «норма». Автоенкодер прикладів атак не бачив узагалі, зате помічає все незвичне.</p><p>${weak[1] < .8 ? `Він також має слабке місце: ${C.LABEL[weak[0]]}. Помічено лише ${U.pct(weak[1])} таких вікон, бо частина з них майже не відрізняється від звичайних. ${weak[0] === 'beacon_flood' ? 'У прикладі з лекції 4 слабке місце те саме.' : 'У прикладі з лекції 4 слабким місцем був флуд маяками. На інших даних воно інше, тому його шукають щоразу.'}` : 'Він не скаже, яка саме це атака, тому пояснювати тривогу доведеться людині.'} Два детектори доповнюють один одного, а дозволені хибні тривоги ділять між ними порівну.</p>`;
    }
  };
  P.push(post);
})();
