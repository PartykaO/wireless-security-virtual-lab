/* Post 1. Base rate: why a "99 % accurate" system can flood the shift with false alarms. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core;
  const TASKS = {
    rule: ['Знайти точку з назвою SMEREKA-MED, адреси якої немає в реєстрі', 'Перевірити, чи на всіх точках увімкнено обов’язковий PMF', 'Попередити, що сертифікат сервера RADIUS спливає за 7 днів', 'Знайти точки з прошивкою, для якої оголошено вразливість'],
    model: ['Помітити незвичний ритм кадрів приладу, якого раніше не бачили', 'З’ясувати, чи за знайомою MAC-адресою стоїть той самий передавач', 'Відрізнити повільну серію підроблених кадрів від звичайних від’єднань', 'Помітити поступову зміну поведінки сотень клієнтів'],
    human: ['Вимкнути точку доступу в операційній', 'Повідомити про інцидент за межі лікарні', 'Записати у висновку, що це атака, а не збій', 'Дозволити перенавчання моделі на нових даних']
  };
  const WHO = [['rule', 'Правило'], ['model', 'Модель'], ['human', 'Людина']];
  function make(v) {
    return K.mem(v, 'p1', () => {
      for (let t = 0; ; t++) {
        const r = C.rng(v, 101, t), sensors = r.int(2, 5), tx = r.int(6, 12), V = sensors * tx * 720 * 8, A = r.int(16, 44), men = r.pick([1, 1, 2, 2, 3]), min = r.pick([4, 5, 6, 8, 10]), cap = Math.round(men * 480 / min);
        const offers = r.mix([{ tpr: .99, fpr: .01 }, { tpr: r.pick([.93, .95, .96]), fpr: .001 }, { tpr: r.pick([.82, .86, .88]), fpr: r.pick([.0001, .00015, .0002]) }, { tpr: r.pick([.3, .4, .45]), fpr: .00001 }]).map(o => { const f = (V - A) * o.fpr, h = A * o.tpr; return { ...o, f, h, all: f + h, prec: h / (f + h), fits: f + h <= cap }; });
        if (offers.some(o => Math.abs(o.all - cap) / cap < .15)) continue;
        const best = offers.map((o, i) => [o, i]).filter(([o]) => o.fits).sort((a, b) => b[0].tpr - a[0].tpr)[0][1];
        const ask = offers.findIndex(o => o.fpr === .01), tasks = r.mix(Object.entries(TASKS).flatMap(([w, l]) => r.mix(l).slice(0, 2).map(t => ({ t, w }))));
        return { sensors, tx, V, A, men, min, cap, offers, best, ask, tasks };
      }
    });
  }
  const near = (x, y, rel, abs = 0) => x !== null && Math.abs(x - y) <= Math.max(abs, rel * Math.abs(y));
  const post = {
    n: 1, slug: 'post-1', read: 'підрозділи 1.4 і 1.6', lab: 1, time: 10, name: 'Чи вірити обіцянці «99\u00a0%»', topic: 'Застосування штучного інтелекту в задачах безпеки бездротових мереж',
    goal: 'Вибрати систему, з тривогами якої впорається чергова зміна.',
    blank: () => ({ f: '', p: '', pick: '', who: {}, view: 0, tpr: .95, lf: -3 }), make,
    miss: (v, a) => a.f === '' || a.p === '' ? 'Впишіть обидва розрахунки.' : a.pick === '' ? 'Виберіть систему.' : make(v).tasks.some((_, i) => !a.who[i]) ? 'Розподіліть усі шість завдань.' : '',
    judge(v, a) {
      const d = make(v), o = d.offers[d.ask], U = node ? require('../ui.js') : UI, ok = d.tasks.filter((t, i) => a.who[i] === t.w).length;
      return [
        { t: 'Хибні тривоги за зміну', ok: near(U.read(a.f), o.f, .05), w: 2, right: `(${U.num(d.V)} − ${d.A}) звичайних вікон × ${U.num(o.fpr * 100)} % ≈ ${U.num(o.f)}` },
        { t: 'Точність тривог, формула (1.6)', ok: near(U.read(a.p), o.prec * 100, .15, .15), w: 2, right: `${U.num(o.h, 1)} із ${U.num(o.all)} ${U.plural(Math.round(o.all), 'тривоги', 'тривог', 'тривог')}, тобто ${U.num(o.prec * 100, 1)} %` },
        { t: 'Вибір системи', ok: Number(a.pick) === d.best && a.pick !== '', w: 3, right: `Система ${d.best + 1}: з тих, що вкладаються у ${d.cap} перевірок, вона помічає найбільше атак` },
        { t: `Розподіл завдань: ${ok} із 6`, ok: ok >= 5, w: 3, part: ok / 6, right: d.tasks.map(t => `${t.t}: ${WHO.find(w => w[0] === t.w)[1].toLowerCase()}`).join('; ') }];
    },
    brief: v => { const d = make(v), U = UI; return `<p>Лікарня «Смерека» купує систему, що шукає атаки у Wi-Fi. Чотири постачальники обіцяють різне. ${{ 2: 'Два сенсори', 3: 'Три сенсори', 4: 'Чотири сенсори', 5: 'П’ять сенсорів' }[d.sensors]} слухають ефір, і кожен стежить за ${d.tx} передавачами. Для кожного передавача система що 5 секунд оцінює окреме вікно, тож за 8-годинну зміну набирається <b>${U.num(d.V)}</b> вікон. Атака є лише у <b>${d.A}</b> з них, решта звичайні.</p><p>Перевірка однієї тривоги триває ${d.min} хв, на зміні ${['один черговий', 'двоє чергових', 'троє чергових'][d.men - 1]}. Разом вони встигнуть перевірити <b>${d.cap}</b> ${U.plural(d.cap, 'тривогу', 'тривоги', 'тривог')}.</p><p>Потрібна система, яка помічає найбільше атак і дає за зміну не більше тривог, ніж устигнуть перевірити. Рахуйте справжні й хибні тривоги разом.</p>`; },
    tool(x) {
      const d = make(x.v), U = UI, a = x.a;
      x.tool.innerHTML = `<div class="tabs" role="group" aria-label="Система">${d.offers.map((o, i) => `<button type="button" data-of="${i}" aria-pressed="${a.view === i}">Система ${i + 1}</button>`).join('')}<button type="button" data-of="4" aria-pressed="${a.view === 4}">Свої числа</button></div>
        <div class="two"><div><canvas id="p1f" width="600" height="600" role="img" aria-label="Десять тисяч випадкових вікон зміни"></canvas></div><div id="p1n"></div></div>
        <h3>Кому доручити кожне завдання</h3><p>Не все варто віддавати моделі. Частину роботи надійніше виконає просте правило, а частину рішень має ухвалити людина.</p><div class="scroll"><table class="tb trio"><thead><tr><th scope="col">Завдання</th>${WHO.map(w => `<th scope="col">${w[1]}</th>`).join('')}</tr></thead><tbody>${d.tasks.map((t, i) => `<tr class="${x.done && a.who[i] !== t.w ? 'bad' : ''}"><th scope="row">${t.t}</th>${WHO.map(([k, n]) => `<td><input type="radio" name="p1w${i}" id="p1w${i}${k}" value="${k}" aria-label="${n}: ${U.esc(t.t)}" ${a.who[i] === k ? 'checked' : ''} ${x.done ? 'disabled' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      U.$$('.trio input', x.tool).forEach(e => e.onchange = () => { d.tasks.forEach((_, i) => { a.who[i] = U.radio(x.tool, 'p1w' + i); }); x.save(); });
      const own = () => ({ tpr: a.tpr, fpr: Math.pow(10, a.lf) }), cur = () => a.view === 4 ? own() : d.offers[a.view];
      const paint = () => {
        const o = cur(), cv = U.$('#p1f', x.tool), g = cv.getContext('2d'), col = U.ink, r = C.rng(x.v, 102, a.view), N = 10000, at = Math.max(1, Math.round(N * d.A / d.V)), hits = r.chance(o.tpr) ? at : Math.round(at * o.tpr), fa = Math.round((N - at) * o.fpr + (r.u() < ((N - at) * o.fpr) % 1 ? .5 : -.49)), cells = r.mix([...Array(N).keys()]);
        g.clearRect(0, 0, 600, 600); g.fillStyle = col('--own-soft'); for (let i = 0; i < N; i++) g.fillRect((i % 100) * 6 + .5, Math.floor(i / 100) * 6 + .5, 5, 5);
        const put = (c, fill, dia) => { const X = (c % 100) * 6 + 3, Y = Math.floor(c / 100) * 6 + 3, s = dia ? 11 : 6; g.beginPath(); if (dia) { g.moveTo(X, Y - s); g.lineTo(X + s, Y); g.lineTo(X, Y + s); g.lineTo(X - s, Y); } else g.arc(X, Y, s, 0, 7); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 2; g.strokeStyle = col('--ground'); g.stroke(); };
        cells.slice(at, at + Math.max(0, fa)).forEach(c => put(c, col('--unk'))); cells.slice(0, at).forEach((c, i) => put(c, col('--foe'), true));
        U.$('#p1n', x.tool).innerHTML = `<h3>10\u202f000 випадкових вікон зміни</h3><ul class="key"><li><i class="sq own"></i>звичайне вікно</li><li><i class="ci unk"></i>хибна тривога: ${U.num(Math.max(0, fa))}</li><li><i class="di foe"></i>вікно з атакою: ${at}</li></ul>
          <p>Система помічає <b>${U.pct(o.tpr)}</b> вікон з атакою. Звичайне вікно вона позначає помилково у <b>${U.num(o.fpr * 100, o.fpr < .001 ? 3 : o.fpr < .01 ? 2 : 1)}\u00a0%</b> випадків.</p>
          ${a.view === 4 ? U.range({ id: 'p1t', label: 'Помічає атак', min: .2, max: .999, step: .001, value: a.tpr, fmt: z => U.pct(z, 1) }) + U.range({ id: 'p1l', label: 'Хибні тривоги на звичайних вікнах', min: -5, max: -1.5, step: .05, value: a.lf, fmt: z => U.num(100 * Math.pow(10, z), 3) + '\u00a0%' }) + `<p>За зміну це <b>${U.num((d.V - d.A) * o.fpr + d.A * o.tpr)}</b> тривог. Справжніх серед них <b>${U.pct(d.A * o.tpr / ((d.V - d.A) * o.fpr + d.A * o.tpr), 1)}</b>.</p>` : '<p class="hint">На малюнку лише частина зміни. Загальні числа для завдання порахуйте самостійно, а у «Своїх числах» перевірте, як вони змінюються.</p>'}`;
        if (a.view === 4) { const f = (id, k, fmt) => { const e = U.$('#' + id, x.tool); e.oninput = () => { a[k] = +e.value; x.save(); clearTimeout(f.t); f.t = setTimeout(() => { paint(); U.$('#' + id, x.tool)?.focus(); }, 120); U.$('#' + id + '-o', x.tool).textContent = fmt(+e.value); }; }; f('p1t', 'tpr', z => U.pct(z, 1)); f('p1l', 'lf', z => U.num(100 * Math.pow(10, z), 3) + '\u00a0%'); }
      };
      U.$$('[data-of]', x.tool).forEach(b => b.onclick = () => { a.view = +b.dataset.of; x.save(); U.$$('[data-of]', x.tool).forEach(q => q.setAttribute('aria-pressed', q === b)); paint(); }); paint();
    },
    form(x) {
      const d = make(x.v), U = UI, a = x.a, o = d.offers[d.ask];
      x.form.innerHTML = U.field({ id: 'p1a', label: `Скільки хибних тривог за зміну дасть система ${d.ask + 1}?`, value: a.f, off: x.done }) + U.field({ id: 'p1b', label: `Яка точність її тривог, тобто частка справжніх, %?`, value: a.p, off: x.done }) +
        U.list({ id: 'p1c', label: 'Яку систему поставити?', options: d.offers.map((q, i) => [i, `Система ${i + 1}`]), value: a.pick, off: x.done }) +
        `<p class="hint">Точність рахуйте за неокругленими кількостями тривог, округліть лише відповідь. Шість завдань розподіліть у таблиці приладу.</p>`;
      x.form.oninput = () => { a.f = U.val(x.form, 'p1a'); a.p = U.val(x.form, 'p1b'); a.pick = U.radio(x.form, 'p1c') ?? ''; x.save(); };
    },
    review(x) {
      const d = make(x.v), U = UI;
      return U.table(['Система', 'Помічає атак', 'Хибних за зміну', 'Точність тривог', 'Встигнуть перевірити?'], d.offers.map((o, i) => ({ cls: i === d.best ? 'best' : '', c: [i + 1, U.pct(o.tpr), U.num(o.f), U.pct(o.prec, 1), o.fits ? 'так' : 'ні'] }))) +
        `<p>Атака трапляється в одному вікні з ${U.num(d.V / d.A)}. Тому навіть 1\u00a0% помилок на звичайних вікнах дає в десятки разів більше хибних тривог, ніж справжніх. Система з найменшою кількістю хибних тривог теж не завжди найкраща: вона мовчить, бо пропускає більшість атак.</p><p>Правило перевіряє те, що можна точно описати: адресу в реєстрі, налаштування, строк дії. Модель шукає те, що описати важко. Рішення, які зупиняють лікування або мають юридичні наслідки, лишаються за людиною.</p>`;
    }
  };
  P.push(post);
})();
