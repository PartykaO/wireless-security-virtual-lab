/* Post 3. Choosing a model and a threshold under an alarm budget. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const KINDS = ['LR', 'kNN', 'RF', 'HGB', 'MLP'], SEEDS = node ? require('../seeds.js')[3] : Seeds[3];
  const make = v => K.mem(v, 'p3', () => { const r = C.rng(v, 301), rows = K.campaign(v), perHour = Math.round(rows.filter(x => x.y === 'normal').length / 9 * 12), budget = r.pick([30, 40, 50, 60]); return { rows, perHour, budget, alpha: budget / perHour }; });
  const trained = (v, kind) => K.mem(v, 'p3' + kind, () => {
    const d = make(v), t0 = Date.now(), q = K.cross(kind, d.rows, C.BASE, K.byPlace, [v, 7]), full = M.fit(kind, d.rows, C.BASE, [v, 7]), t1 = performance.now(); full.rows(q.rows.slice(0, 1000));
    const ms = performance.now() - t1, y = q.rows.map(K.isA), n = K.normals(q.rows, q.scores), t = M.threshold(n, d.alpha);
    return { ...q, full, ms, y, n, t, pr: M.pr(q.scores, y), q: K.quality(q.rows, q.scores, t), took: Date.now() - t0 };
  });
  const at = (v, kind, t) => { const m = trained(v, kind), q = K.quality(m.rows, m.scores, t); return { ...q, hour: q.fpr * make(v).perHour }; };
  const night = v => K.mem(v, 'p3new', () => C.rowsOf(C.fresh(v, SEEDS[v] ? 130 + SEEDS[v] : 3, 4)));
  const real = (v, kind, t) => { const n = night(v), q = K.quality(n, trained(v, kind).full.rows(n), t); return { ...q, hour: q.fpr * n.filter(x => x.y === 'normal').length / 4 * 12 }; };
  const best = v => Math.max(...KINDS.map(k => trained(v, k).q.avg));
  /* Slider position 0..1000 moves over the sorted scores of normal windows, so both ends stay useful. */
  const toT = (v, kind, pos) => { const n = K.mem(v, 'p3s' + kind, () => [...trained(v, kind).n].sort((a, b) => b - a)), i = Math.round(Math.pow(pos / 1000, 3) * (n.length - 1)); return n[i] + 1e-9; };
  const post = {
    n: 3, slug: 'post-3', read: 'підрозділи 3.2, 3.3, 3.7 і 3.8', lab: 1, time: 20, name: 'Модель і поріг', topic: 'Машинне навчання для виявлення аномалій і загроз у бездротових мережах',
    goal: 'Вибрати модель і поріг, за якого черговий встигає перевіряти тривоги.',
    blank: () => ({ run: false, kind: '', pos: 520, weak: '' }), make, trained, at, real, KINDS, toT, SEEDS,
    warm: (v, a) => a.run ? KINDS.map(k => () => trained(v, k)) : [], steps: v => KINDS.map(k => () => trained(v, k)), compare: v => KINDS.map(k => () => real(v, k, trained(v, k).t)),
    miss: (v, a) => !a.run ? 'Навчіть моделі.' : !a.kind ? 'Виберіть модель.' : !a.weak ? 'Укажіть, яку атаку модель пропускає найчастіше.' : '',
    weakest: (v, a) => { const q = at(v, a.kind, toT(v, a.kind, a.pos)).rec; return C.ATTACKS.slice().sort((x, y) => q[x] - q[y]); },
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, d = make(v), q = at(v, a.kind, toT(v, a.kind, a.pos)), b = best(v), m = trained(v, a.kind), w = post.weakest(v, a), gap = q.rec[w[1]] - q.rec[w[0]];
      return [
        { t: 'Вибір моделі', ok: m.q.avg >= b - .025, w: 3, right: `За цього бюджету найбільшу повноту мають: ${KINDS.filter(k => trained(v, k).q.avg >= b - .025).map(k => M.MNAME[k]).join(', ')}` },
        { t: 'Тривог не більше за бюджет', ok: q.hour <= d.budget * 1.02, w: 3, right: `Бюджет ${d.budget} хибних тривог на годину, ваш поріг дає ${U.num(q.hour)}` },
        { t: 'Бюджет використано', ok: q.hour >= d.budget * .6 || q.avg >= m.q.avg - .01, w: 2, right: `Поріг ${U.num(m.t, 2)} дає ${U.num(at(v, a.kind, m.t).hour)} ${U.plural(Math.round(at(v, a.kind, m.t).hour), 'тривогу', 'тривоги', 'тривог')} і повноту ${U.pct(m.q.avg)}` },
        { t: 'Найслабше місце моделі', ok: a.weak === w[0] || gap < .02 && a.weak === w[1], w: 2, right: `${C.LABEL[w[0]]}: виявлено ${U.pct(q.rec[w[0]])}` }];
    },
    brief: v => { const d = make(v); return `<p>Дані вже підготовлено так, як у пості 2: без ідентифікаторів і рівня сигналу, з перевіркою на чужому корпусі. Сенсор переглядає близько <b>${UI.num(d.perHour)}</b> звичайних вікон за годину. Черговий готовий розбирати щонайбільше <b>${d.budget}</b> хибних тривог на годину, тобто ${UI.num(100 * d.budget / d.perHour, 2)}\u00a0% звичайних вікон.</p><p>Навчіть п’ять моделей і поставте поріг, за якого черговий устигає, а модель помічає якнайбільше.</p>`; },
    tool(x) {
      const U = UI, a = x.a, v = x.v, d = make(v);
      if (!a.run) { x.tool.innerHTML = `<div class="blank"><p>Кожна модель навчиться тричі: щораз один корпус лишається для перевірки.</p><button type="button" class="go" id="p3go">Навчити п’ять моделей</button></div>`; U.$('#p3go', x.tool).onclick = async () => { await U.busy(x.tool, 'Навчаю…', async say => { for (let i = 0; i < 5; i++) { await say('Навчаю: ' + M.MNAME[KINDS[i]], i / 5); trained(v, KINDS[i]); } }); a.run = true; x.save(); x.redraw(); }; return; }
      const cur = a.kind || 'LR', K5 = KINDS.map(k => [k, trained(v, k)]);
      x.tool.innerHTML = `${U.table(['Модель', 'Деавтентифікація', 'Двійник', 'Флуд маяками', 'Середня', '1000 вікон, мс', 'Чисел у моделі'], K5.map(([k, m]) => ({ cls: k === a.kind ? 'now' : '', c: [cap(M.MNAME[k]), ...C.ATTACKS.map(q => U.pct(m.q.rec[q])), `<b>${U.pct(m.q.avg)}</b>`, U.num(m.ms, m.ms < 10 ? 1 : 0), U.num(m.full.size)] })), { cap: `Повнота за бюджету ${d.budget} хибних тривог на годину` })}<p class="hint">Час: скільки мілісекунд ваш браузер один раз оцінював 1000 вікон. На іншому пристрої число буде іншим.</p>
        ${U.seg({ id: 'p3k', label: 'Модель', options: KINDS.map(k => [k, cap(M.MNAME[k])]), value: a.kind, off: x.done })}
        <h3>Повнота і точність тривог</h3><p>Точність – частка справжніх серед тривог. Що ближче крива до правого верхнього кута, то краще. Показано лише цей кут.</p><div id="p3pr" class="plot"></div>
        <h3>Поріг</h3><p>Кожна риска – вікно, на якому модель перевіряли. Вікна праворуч від порога стають тривогами.</p><div id="p3h" class="plot"></div>
        ${U.range({ id: 'p3t', label: 'Посуньте поріг', min: 0, max: 1000, step: 1, value: 1000 - a.pos, fmt: () => '', off: x.done || !a.kind })}<div id="p3n" aria-live="polite"></div>`;
      const curve = m => { const q = m.pr.points.filter(p => p[0] >= .5 && p[1] >= .5).map(p => [p[0], p[1]]); return q.length ? [[.5, q[0][1]], ...q] : [[.5, .5]]; };
      const pr = () => U.plot('#p3pr', U.line({ label: 'Криві повнота – точність п’яти моделей', x: [.5, 1], y: [.5, 1], xt: [.5, .6, .7, .8, .9, 1].map(t => [t, U.pct(t)]), yt: [.5, .75, 1].map(t => [t, U.pct(t)]), xl: 'повнота: частка помічених вікон з атакою', series: K5.filter(([k]) => k !== a.kind).map(([k, m]) => ({ cls: 'dim', pts: curve(m) })).concat(a.kind ? [{ cls: 'own', pts: curve(trained(v, a.kind)) }] : []), marks: a.kind ? [(() => { const t = toT(v, a.kind, a.pos), c = M.confusion(trained(v, a.kind).scores, trained(v, a.kind).y, t); return { x: c.recall, y: c.precision, cls: 'own', shape: 'sq', r: 6, tip: `Ваш поріг: повнота ${U.pct(c.recall)}, точність ${U.pct(c.precision)}` }; })()] : [] }));
      const hist = () => { if (!a.kind) { U.$('#p3h', x.tool).innerHTML = '<p class="hint">Спершу виберіть модель.</p>'; U.$('#p3n', x.tool).innerHTML = ''; return; }
        const m = trained(v, a.kind), t = toT(v, a.kind, a.pos), lo = z => Math.log10(Math.max(1e-3, z) / Math.max(1e-3, 1 - z)), q = at(v, a.kind, t), r = C.rng(v, 303), pts = m.rows.map((w, i) => [w, lo(m.scores[i])]), nor = r.mix(pts.filter(p => p[0].y === 'normal')).slice(0, 700), X0 = -3, X1 = 3;
        U.plot('#p3h', W => { const L = 118, S = z => L + (Math.max(X0, Math.min(X1, z)) - X0) / (X1 - X0) * (W - L - 12), lanes = [['normal', nor, 'own'], ...C.ATTACKS.map(k => [k, pts.filter(p => p[0].y === k), 'foe'])], h = 34; return `<svg width="${W}" height="${lanes.length * h + 34}" role="img" aria-label="Оцінки моделі за видами вікон">${lanes.map(([k, l, c], i) => `<text class="note" x="0" y="${i * h + 24}">${{ normal: 'норма', deauth: 'деавтентиф.', evil_twin: 'двійник', beacon_flood: 'маяки' }[k]}</text><path class="tick ${c}" d="${l.map(p => `M${S(p[1]).toFixed(1)} ${i * h + 8}v22`).join('')}"/>`).join('')}<line class="ref" x1="${S(lo(t))}" x2="${S(lo(t))}" y1="2" y2="${lanes.length * h + 6}"/><text class="note" x="${S(lo(t)) + (lo(t) > 1 ? -6 : 6)}" y="${lanes.length * h + 18}" text-anchor="${lo(t) > 1 ? 'end' : 'start'}">поріг ${U.num(t, 3)}</text></svg>`; });
        U.$('#p3n', x.tool).innerHTML = `<div class="figs"><div class="${q.hour > d.budget * 1.02 ? 'over' : ''}"><b>${U.num(q.hour)}</b>хибних тривог на годину з ${d.budget} дозволених</div>${C.ATTACKS.map(k => `<div><b>${U.pct(q.rec[k])}</b>${C.LABEL[k]}</div>`).join('')}</div>`; };
      pr(); hist();
      U.$$('[name=p3k]', x.tool).forEach(e => e.onchange = () => { a.kind = U.radio(x.tool, 'p3k'); x.save(); x.redraw(); });
      const s = U.$('#p3t', x.tool); s.oninput = () => { a.pos = 1000 - s.value; x.save(); hist(); clearTimeout(s.h); s.h = setTimeout(pr, 150); };
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = `<p>${a.kind ? `Вибрано: ${M.MNAME[a.kind]}.` : 'Модель ще не вибрано.'} Ця модель і поріг підуть із вами в «Нічну зміну». Поки пост не виконано, там діє типовий поріг: 0,7\u00a0% хибних тривог.</p>` + U.list({ id: 'p3w', label: 'Яку атаку вибрана модель пропускає найчастіше?', options: C.ATTACKS.map(k => [k, C.LABEL[k][0].toUpperCase() + C.LABEL[k].slice(1)]), value: a.weak, off: x.done });
      U.$$('[name=p3w]', x.form).forEach(e => e.onchange = () => { a.weak = U.radio(x.form, 'p3w'); x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, t = toT(v, a.kind, a.pos);
      return U.table(['Модель', 'Поріг', 'Повнота на перевірці', 'Повнота в новому корпусі', 'Хибних на годину'], [[`Ваша: ${M.MNAME[a.kind]}`, a.kind, t], ...KINDS.map(k => [cap(M.MNAME[k]) + ', поріг за бюджетом', k, trained(v, k).t])].map(([n, k, z], i) => { const p = at(v, k, z), r = real(v, k, z); return { cls: i ? '' : 'now', c: [n, U.num(z, 3), U.pct(p.avg), U.pct(r.avg), U.num(r.hour)] }; })) +
        `<p>У новому корпусі числа інші: там інші пристрої й інша сила атак, а хибних тривог може бути в кілька разів більше. Тому після встановлення поріг уточнюють на місці. Різниця в один-два відсотки між моделями нічого не доводить, і за рівних результатів беруть простішу або швидшу.</p><p>Поріг 0,5 зручний лише на вигляд. Його визначає те, скільки тривог устигне перевірити людина. Обирають його на даних, яких модель не бачила під час навчання, але до випробування в новому корпусі, інакше випробування вже не буде чесним.</p>`;
    }
  };
  P.push(post);
})();
