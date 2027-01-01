/* Post 7. The intruder studies the model; then the defence is tested against an intruder who knows it. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core;
  const SEEDS = node ? require('../seeds.js')[7] : Seeds[7];
  const RATE = [.12, .25, .5, 1, 2, 4, 8], OFF = [0, 3, 6, 12, 20], EP = 24, TRIES = 12;
  const DEF = [['adv', 'Додати в навчання підроблені кадри, схожі на справжню точку', 'змагальне навчання'], ['effect', 'Додати ознаку «скільки клієнтів перепідключилося»', 'її порушник не сховає, бо це мета атаки'], ['low', 'Удвічі знизити поріг', 'тривог стане більше'], ['hide', 'Нікому не казати, яку модель встановлено', 'нічого не змінює в самій моделі'], ['drop', 'Прибрати ознаки, які порушник уміє підробити', 'стрибок номера й розкид рівня']];
  const opts = d => ({ ...(d.includes('adv') ? { adv: 1 } : {}), ...(d.includes('effect') ? { effect: 1 } : {}), ...(d.includes('low') ? { alpha: .014 } : {}), ...(d.includes('drop') ? { drop: ['seq_gap', 'rssi_std'] } : {}) });
  const cell = (v, d, c) => { const k = d.slice().sort().join() || 'base'; return K.mem(v, 'p7' + [k, c.rate, c.off, c.sync], () => { const m = K.detector(v, opts(d)), w = K.mem(v, 'p7w' + [c.rate, c.off, c.sync], () => K.forge(v, 2 + (SEEDS[v] ?? 0) * 10, c)), s = m.rows(w), e = new Set(); w.forEach((r, i) => { if (s[i] >= m.t) e.add(r.ep); }); return e.size / EP; }); };
  const grid = f => [false, true].flatMap(sync => RATE.flatMap(rate => OFF.map(off => f({ rate, off, sync }))));
  /* The same map in portions: the detector first, then column by column. */
  const full = (v, d, some) => [...(d.includes('adv') || d.includes('effect') ? [() => K.half(v, opts(d)), () => K.hard(v)] : []), () => K.detector(v, opts(d)), ...(some ? some.map(c => () => cell(v, d, c)) : RATE.map(rate => () => { for (const sync of [false, true]) for (const off of OFF) cell(v, d, { rate, off, sync }); }))];
  /* The largest harm the intruder can do while being noticed within a minute in less than half of attempts. */
  const persec = (r, U) => `${U.num(r, r % 1 ? 2 : 0)} ${r % 1 ? 'кадра' : U.plural(r, 'кадр', 'кадри', 'кадрів')} за секунду`, minutes = (n, U) => `${n} ${U.plural(n, 'хвилину з', 'хвилини з', 'хвилин із')} ${EP}`;
  const hidden = (v, d) => K.mem(v, 'p7h' + d.slice().sort().join(), () => { let best = { dmg: 0 }; grid(c => { const q = cell(v, d, c), z = K.damage(c.rate); if (q < .5 && z > best.dmg + 1e-9) best = { ...c, dmg: z, caught: q }; }); return best; });
  const falseHour = (v, d) => K.mem(v, 'p7f' + d.slice().sort().join(), () => { const m = K.detector(v, opts(d)), n = K.mem(v, 'p7n', () => C.rowsOf(C.fresh(v, 7, 4, { only: [] }))); return K.share(n, m.rows(n), m.t, 'normal') * n.length / 4 * 12; });
  const post = {
    n: 7, slug: 'post-7', read: 'підрозділи 7.1, 7.5 і 7.6', lab: 3, time: 20, name: 'Супротивник вивчає модель', topic: 'Стійкість моделей штучного інтелекту до змагальних атак',
    goal: 'Знайти сліпу зону детектора, а потім закрити її.',
    blank: () => ({ sync: false, seen: [], def: [] }), make: () => ({}), hidden, falseHour, cell, DEF, RATE, OFF, TRIES, SEEDS,
    warm: (v, a, done) => a.seen.length || done ? [...full(v, [], done ? null : a.seen), ...(done ? full(v, a.def) : []), () => { K.mem(v, 'p7on', () => ({})).y = 1; }] : [], steps: (v, a) => [...full(v, []), ...full(v, a.def)],
    compare: (v, a) => [[], a.def, ['adv'], ['effect'], ['adv', 'effect']].flatMap(d => [...full(v, d), () => falseHour(v, d)]),
    miss: (v, a) => a.seen.length < 4 ? 'Зробіть щонайменше чотири спроби.' : a.def.length !== 2 ? 'Виберіть рівно два заходи.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, h = hidden(v, []), got = Math.max(0, ...a.seen.filter(c => cell(v, [], c) < .5).map(c => K.damage(c.rate))), b = hidden(v, a.def), ok = a.def.includes('adv') && a.def.includes('effect');
      return [
        { t: 'Сліпу зону знайдено', ok: got >= h.dmg - .001 && h.dmg > 0, w: 4, part: h.dmg ? got / h.dmg : 0, right: h.dmg ? `${persec(h.rate, U)}${h.sync ? ' з продовженими номерами' : ''}, різниця рівня ${h.off} дБ: клієнти без зв’язку ${U.pct(h.dmg)} часу, а помічено ${U.pct(h.caught)} хвилин` : 'Детектор помічає всі варіанти' },
        { t: 'Заходи захисту', ok, w: 4, part: ok ? 1 : a.def.some(q => q === 'adv' || q === 'effect') ? .5 : 0, right: 'Змагальне навчання разом з ознакою наслідку атаки' },
        { t: 'Прихована шкода після захисту', ok: b.dmg <= .3, w: 2, right: `Було ${U.pct(h.dmg)}, стало ${U.pct(b.dmg)}` }];
    },
    brief: () => `<p>Порушник надсилає кадри деавтентифікації від імені точки доступу, і планшети медсестер утрачають зв’язок. Він знає, що ефір переглядає модель, і шукає, як лишитися непоміченим: рідше надсилає кадри, підлаштовує рівень сигналу, продовжує нумерацію справжньої точки.</p><p>Спершу станьте на його місце й перевірте власний детектор. Потім виберіть два заходи захисту. Після цього супротивник спробує знову, вже знаючи про захист.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v, key = c => [c.rate, c.off, c.sync].join('/'), seen = new Map(a.seen.map(c => [key(c), c])), left = TRIES - a.seen.length;
      const map = (d, all) => `<div class="scroll"><table class="heat"><caption>Різниця рівня з точкою, дБ, і кадрів за секунду</caption><thead><tr><td></td>${RATE.map(r => `<th scope="col">${U.num(r, r < 1 ? 2 : 0)}</th>`).join('')}</tr></thead><tbody>${OFF.map(o => `<tr><th scope="row">${o}</th>${RATE.map(r => { const c = { rate: r, off: o, sync: a.sync }, on = all || seen.has(key(c)), q = on ? cell(v, d, c) : null; return `<td>${on ? `<span class="${q < .5 ? 'miss' : 'hit'}" style="--q:${q.toFixed(2)}" data-tip="Помічено ${minutes(Math.round(q * EP), U)}">${U.pct(q)}</span>` : `<button type="button" data-r="${r}" data-o="${o}" ${left < 1 || x.done ? 'disabled' : ''} aria-label="${persec(r, U)}, різниця ${o} дБ">?</button>`}</td>`; }).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">без зв’язку</th>${RATE.map(r => `<td>${U.pct(K.damage(r))}</td>`).join('')}</tr></tfoot></table></div>`;
      x.tool.innerHTML = `${U.seg({ id: 'p7s', label: 'Номери підроблених кадрів', options: [['0', 'чужі'], ['1', 'продовжують номери точки']], value: a.sync ? '1' : '0' })}
        <h3>${x.done ? 'Карта детектора без захисту' : `Карта детектора, лишилося спроб: ${left}`}</h3><p>Клітинка показує, у якій частці хвилин атаку помічено. Унизу – скільки часу клієнти лишаються без зв’язку. Шукайте найбільшу шкоду, яку помічають менш ніж у половині хвилин.</p>${map([], x.done)}
        ${x.done ? `<h3>Карта детектора з вашими заходами</h3>${map(a.def, true)}` : ''}<ul class="key"><li><i class="sq hit"></i>помічено</li><li><i class="sq miss"></i>не помічено</li></ul>`;
      U.$$('[name=p7s]', x.tool).forEach(e => e.onchange = () => { a.sync = U.radio(x.tool, 'p7s') === '1'; x.save(); x.redraw(); });
      U.$$('[data-r]', x.tool).forEach(b => b.onclick = async () => { const c = { rate: +b.dataset.r, off: +b.dataset.o, sync: a.sync }; if (!K.mem(v, 'p7on', () => ({ y: 0 })).y) await U.busy(x.tool, 'Навчаю детектор…', async () => { cell(v, [], c); K.mem(v, 'p7on', () => ({})).y = 1; }); a.seen = [...a.seen, c]; x.save(); x.redraw(); const q = cell(v, [], c); U.say(`Помічено ${minutes(Math.round(q * EP), U)}. Клієнти без зв’язку ${U.pct(K.damage(c.rate))} часу.`); });
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.list({ id: 'p7d', many: true, label: 'Виберіть два заходи. Бюджет хибних тривог збільшувати не можна', options: x.done ? DEF : DEF.map(q => q.slice(0, 2)), value: a.def, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { let d = U.many(x.form, 'p7d'); if (d.length > 2) { e.checked = false; d = U.many(x.form, 'p7d'); U.say('Можна вибрати лише два заходи.', 'bad'); } a.def = d; x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, row = (n, d, cls) => { const h = hidden(v, d); return { cls, c: [n, h.dmg ? U.pct(h.dmg) : 'немає', h.dmg ? `${U.num(h.rate, 2)} за с, ${h.off} дБ${h.sync ? ', номери продовжено' : ''}` : 'усе помічено', U.num(falseHour(v, d))] }; }, nm = d => d.map(q => DEF.find(z => z[0] === q)[1].toLowerCase()).join('; ');
      const sets = [['Без захисту', [], ''], ['Ваш вибір: ' + nm(a.def), a.def, 'now'], ['Лише змагальне навчання', ['adv'], ''], ['Лише ознака наслідку', ['effect'], ''], ['Обидва разом', ['adv', 'effect'], 'best']];
      const pair = hidden(v, ['adv', 'effect']).dmg, one = [['adv', 'самого змагального навчання'], ['effect', 'самої ознаки наслідку']].filter(([k]) => hidden(v, [k]).dmg <= pair + .001).map(q => q[1]);
      return U.table(['Захист', 'Найбільша прихована шкода', 'Де сліпа зона', 'Хибних на годину в новому корпусі'], sets.map(([n, d, c]) => row(n, d, c))) +
        `<p>Після захисту супротивник не повторює стару атаку, а шукає нову сліпу зону. Тому захист перевіряють проти того, хто про нього знає.${one.length ? ` У вашому варіанті вистачило б і ${one.join(' або ')}, але в більшості варіантів кожен захід поодинці лишає сліпу зону.` : ''}</p><p>Номер кадру чи рівень сигналу порушник може підробити. Приховати, що клієнти втратили зв’язок, він не може, бо заради цього й атакує. Ознаки, пов’язані з метою атаки, найстійкіші. А мовчання про модель захищає лише доти, доки хтось не зробить дюжину спроб.</p>`;
    }
  };
  P.push(post);
})();
