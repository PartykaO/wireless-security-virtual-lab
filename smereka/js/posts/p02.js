/* Post 2. Leakage: identifiers, absolute signal level and the way of splitting the data. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const ALL = [...C.FEATURES, ...C.LEAKS], ALPHA = .01, SEEDS = node ? require('../seeds.js')[2] : Seeds[2];
  const NOTE = { n_frames: 'скільки кадрів почув сенсор', n_beacon: 'точка надсилає близько 49 за вікно', n_deauth: 'кадри, що від’єднують клієнта', n_probe: 'клієнт шукає відомі мережі', rssi_mean: 'залежить від відстані до сенсора', rssi_std: 'росте, коли з однієї адреси передають два пристрої', rssi_missing: 'приймач не записав рівень', seq_gap: 'найбільший розрив між сусідніми номерами', open_net: 'у маяку немає ознаки шифрування', n_dst: 'кільком пристроям чи всім одразу', bssid_same_ssid: 'скільки адрес оголошують ту саму назву', age_win: 'як давно сенсор знає цей передавач', win: 'котре п’ятисекундне вікно від початку запису', vendor: 'за першими байтами MAC-адреси', session: 'який це сеанс за рахунком' };
  const SPLIT = [['rnd', 'Випадково', 'вікна одного сеансу потрапляють і в навчання, і в перевірку'], ['ses', 'За сеансами', 'весь сеанс запису або навчальний, або перевірний'], ['plc', 'За корпусами', 'перевіряємо на корпусі, якого модель не бачила']];
  const WHY = [['desk', 'Порушник щоразу стояв за тим самим столом, тож модель запам’ятала рівень сигналу від того місця'], ['noise', 'Рівень сигналу вимірюють неточно, тому ознака містить лише шум'], ['few', 'Рівень сигналу записано не для всіх кадрів']];
  const key = { rnd: r => r.rnd, ses: r => r.session, plc: r => r.place };
  const data = v => K.mem(v, 'p2rows', () => { const r = C.rng(v, 21); return K.campaign(v).map(x => ({ ...x, rnd: r.int(0, 3) })); });
  const next = v => K.mem(v, 'p2new', () => C.rowsOf(C.fresh(v, SEEDS[v] ? 100 + SEEDS[v] : 1, 4)));
  const code = (f, s) => ALL.filter(k => f.includes(k)).join() + '|' + s;
  /* What the team would write in its report for this configuration. */
  const paper = (v, f, s) => K.mem(v, 'p2p' + code(f, s), () => { const q = K.cross('HGB', data(v), ALL.filter(k => f.includes(k)), key[s], [v, 7]), t = M.threshold(K.normals(q.rows, q.scores), ALPHA); return { ...K.quality(q.rows, q.scores, t), t }; });
  /* What happens in a building nobody has recorded before. */
  const real = (v, f, s) => K.mem(v, 'p2r' + code(f, s), () => { const g = ALL.filter(k => f.includes(k)), d = K.mem(v, 'p2m' + g.join(), () => M.fit('HGB', data(v), g, [v, 7])), n = next(v); return K.quality(n, d.rows(n), paper(v, f, s).t); });
  /* Twelve raw frames with typical recording defects. */
  const audit = v => K.mem(v, 'p2a', () => {
    const r = C.rng(v, 22), row = data(v).filter(x => x.n_beacon > 30 && x.y === 'normal')[r.int(5, 60)], f = C.framesAgain(row).filter(x => !Number.isNaN(x.rssi)).slice(4, 14).map(x => ({ ...x, bad: '' }));
    const i = r.int(2, 4), j = r.int(6, 8); f[i] = { ...f[i], rssi: r.pick([0, 127]), bad: 'недостовірний рівень' }; f.splice(j, 0, { ...f[j - 1], bad: 'дублікат попереднього кадру' }); const k = r.pick([1, 5, 9].filter(q => !f[q].bad)); f[k] = { ...f[k], t: f[k].t - 3600, bad: 'час із минулої години' };
    return { row, f };
  });
  const post = {
    n: 2, slug: 'post-2', read: 'підрозділи 2.4, 2.6 і 2.7', lab: 1, time: 20, name: 'Що модель насправді вивчила', topic: 'Дані та ознаки для інтелектуального аналізу бездротового середовища',
    goal: 'Підготувати дані так, щоб оцінка на папері справдилася в новому корпусі.',
    blank: () => ({ f: ALL.slice(), s: 'rnd', log: [], bad: [], why: '' }), make: v => ({ audit: audit(v) }), paper, real, ALL, SEEDS,
    warm: (v, a) => a.log.map(q => () => paper(v, q.f, q.s)), steps: (v, a) => [() => paper(v, a.f, a.s), () => real(v, a.f, a.s)], compare: v => [[ALL, 'rnd'], [ALL, 'plc'], [C.FEATURES, 'plc'], [C.BASE, 'plc']].flatMap(([f, s]) => [() => paper(v, f, s), () => real(v, f, s)]),
    miss: (v, a) => !a.bad.length ? 'Позначте зіпсовані рядки запису.' : !a.log.length ? 'Оцініть хоча б один набір ознак.' : a.f.length < 3 ? 'Залиште щонайменше три ознаки.' : !a.why ? 'Поясніть, чому рівень сигналу шкодить в іншому корпусі.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, bad = audit(v).f.map((x, i) => x.bad ? i : -1).filter(i => i >= 0), hit = bad.filter(i => a.bad.includes(i)).length, extra = a.bad.length - hit, leaks = a.f.filter(f => C.LEAKS.includes(f)), p = paper(v, a.f, a.s), z = real(v, a.f, a.s);
      return [
        { t: 'Зіпсовані рядки запису', ok: hit === bad.length && !extra, w: 2, part: Math.max(0, hit - extra) / bad.length, right: audit(v).f.map((x, i) => x.bad ? `рядок ${i + 1}: ${x.bad}` : '').filter(Boolean).join('; ') },
        { t: 'Без ознак, за якими можна впізнати запис', ok: !leaks.length, w: 3, right: 'Номер вікна, код виробника й номер сеансу описують, як проводили запис, а не атаку' },
        { t: 'Поділ за корпусами', ok: a.s === 'plc', w: 2, right: 'Лише перевірка на іншому корпусі схожа на роботу в новому місці' },
        { t: 'Без середнього рівня сигналу', ok: !a.f.includes('rssi_mean'), w: 1, right: 'Рівень залежить від того, де стояв порушник. Розкид рівня (rssi_std) лишають' },
        { t: 'Пояснення про рівень сигналу', ok: a.why === 'desk', w: 1, right: WHY[0][1] },
        { t: 'Оцінку не завищено', ok: p.avg - z.avg <= .08, w: 1, right: `На папері ${U.pct(p.avg)}, у новому корпусі ${U.pct(z.avg)}` }];
    },
    brief: () => `<p>У трьох корпусах записали по три сеанси ефіру. Атаки щоразу проводила та сама команда: з одного столу, з одного адаптера, за одним розкладом. Модель показує майже 100\u00a0%. У новому корпусі, де її поставлять завтра, вона ще не працювала.</p><p>Приберіть із даних те, що видає стенд, і виберіть чесний спосіб перевірки. Потім відвезіть модель у новий корпус.</p>`,
    tool(x) {
      const U = UI, a = x.a, A = audit(x.v), grp = [['Кількість кадрів', ['n_frames', 'n_beacon', 'n_deauth', 'n_probe', 'n_dst']], ['Рівень сигналу', ['rssi_mean', 'rssi_std', 'rssi_missing']], ['Поведінка передавача', ['seq_gap', 'open_net', 'bssid_same_ssid', 'age_win']], ['Відомості про запис', ['win', 'vendor', 'session']]];
      x.tool.innerHTML = `<h3>Фрагмент запису з корпусу «${C.PLACES[A.row.place]}»</h3><p>Позначте рядки, які не можна передавати в навчання як є.</p><div class="scroll"><table class="fr marks"><thead><tr><th>Вада</th><th>Час, с</th><th>Тип кадру</th><th>Номер</th><th>Рівень, дБм</th></tr></thead><tbody>${A.f.map((f, i) => `<tr class="${x.done && f.bad ? 'bad' : ''}"><td><input type="checkbox" id="p2d${i}" data-d="${i}" aria-label="Рядок ${i + 1}" ${a.bad.includes(i) ? 'checked' : ''} ${x.done ? 'disabled' : ''}></td><td>${U.num(f.t + A.row.win * 5 + 3600, 3)}</td><td>${C.SUBNAME[f.st]}</td><td>${f.seq}</td><td>${U.num(f.rssi, 1)}</td></tr>`).join('')}</tbody></table></div>
        <h3>Ознаки для моделі</h3><div class="feats">${grp.map(([t, l]) => `<fieldset ${x.done ? 'disabled' : ''}><legend>${t}</legend>${l.map(f => `<label><input type="checkbox" id="p2-${f}" data-f="${f}" ${a.f.includes(f) ? 'checked' : ''}><span><code>${f}</code>${C.FNAME[f]}<small>${NOTE[f]}</small></span></label>`).join('')}</fieldset>`).join('')}</div>
        ${U.list({ id: 'p2s', label: 'Як відкласти дані для перевірки', options: SPLIT, value: a.s, off: x.done })}
        <p><button type="button" class="go" id="p2go" ${x.done ? 'disabled' : ''}>Навчити й оцінити</button></p><h3>Журнал спроб</h3><p>Середня повнота за трьома атаками, коли модель помиляється на 1\u00a0% звичайних вікон. Щоб побачити вплив самого поділу, оцініть той самий набір ознак двічі: випадково і за корпусами.</p><div id="p2log"></div>`;
      const log = () => { U.$('#p2log', x.tool).innerHTML = a.log.length ? U.table(['Спроба', 'Поділ', 'Прибрано ознаки', 'Деавтентифікація', 'Двійник', 'Флуд маяками', 'Середня'], a.log.map((q, i) => { const p = paper(x.v, q.f, q.s), off = ALL.filter(f => !q.f.includes(f)); return { cls: code(q.f, q.s) === code(a.f, a.s) ? 'now' : '', c: [i + 1, SPLIT.find(s => s[0] === q.s)[1].toLowerCase(), off.length ? off.map(f => `<code>${f}</code>`).join(' ') : 'жодної', ...C.ATTACKS.map(k => U.pct(p.rec[k])), `<b>${U.pct(p.avg)}</b>`] }; })) : '<p class="hint">Спроб ще не було. Почніть з усіх ознак і випадкового поділу, щоб побачити, звідки взялися майже 100\u00a0%.</p>'; };
      log();
      U.$$('[data-d]', x.tool).forEach(e => e.onchange = () => { a.bad = U.$$('[data-d]:checked', x.tool).map(q => +q.dataset.d); x.save(); });
      const sync = () => { a.f = ALL.filter(f => U.$('#p2-' + f, x.tool).checked); a.s = U.radio(x.tool, 'p2s'); x.save(); x.form && post.form(x); };
      U.$$('[data-f],[name=p2s]', x.tool).forEach(e => e.onchange = sync);
      U.$('#p2go', x.tool).onclick = async () => { sync(); if (a.f.length < 3) { U.say('Залиште щонайменше три ознаки.', 'bad'); return; } await U.busy(U.$('#p2log', x.tool), 'Навчаю модель кілька разів, щораз відкладаючи іншу частину даних…', async () => { paper(x.v, a.f, a.s); }); if (!a.log.some(q => code(q.f, q.s) === code(a.f, a.s))) a.log = [...a.log, { f: a.f.slice(), s: a.s }].slice(-8); x.save(); log(); };
    },
    form(x) {
      const U = UI, a = x.a, off = ALL.filter(f => !a.f.includes(f));
      x.form.innerHTML = `<p>У новий корпус поїде модель без ознак: ${off.length ? off.map(f => `<code>${f}</code>`).join(' ') : 'жодної не прибрано'}. Поділ для оцінки: ${SPLIT.find(s => s[0] === a.s)[1].toLowerCase()}.</p>` + U.list({ id: 'p2w', label: 'Чому середній рівень сигналу шкодить в іншому корпусі?', options: WHY, value: a.why, off: x.done });
      U.$$('[name=p2w]', x.form).forEach(e => e.onchange = () => { a.why = U.radio(x.form, 'p2w'); x.save(); });
    },
    review(x) {
      const U = UI, a = x.a, v = x.v, best = C.BASE, rows = [['Ваш варіант', a.f, a.s], ['Усі ознаки, випадковий поділ', ALL, 'rnd'], ['Усі ознаки, поділ за корпусами', ALL, 'plc'], ['Без ідентифікаторів, поділ за корпусами', C.FEATURES, 'plc'], ['Без ідентифікаторів і рівня, за корпусами', best, 'plc']];
      return U.table(['Підготовка даних', 'На папері', 'У новому корпусі', 'Різниця'], rows.map(([n, f, s], i) => { const p = paper(v, f, s), z = real(v, f, s); return { cls: i === 4 ? 'best' : '', c: [n, U.pct(p.avg), U.pct(z.avg), (q => (q > 0 ? '+' : '') + U.num(q) + ' п.')(Math.round(100 * z.avg) - Math.round(100 * p.avg))] }; })) +
        `<p>Другий і третій рядки мають ті самі ознаки, тож різниця між ними показує лише вплив поділу. Нижче видно, що дає вилучення ознак.</p><p>Команда проводила атаки за розкладом, тому номер вікна підказував відповідь. Той самий адаптер мав той самий код виробника. У новому корпусі розклад і адаптер інші, і підказка зникла.</p><p>Випадковий поділ цього не показує: сусідні вікна одного сеансу майже однакові, тож модель «перевіряють» на тому, що вона вже бачила. Перевірка на іншому корпусі суворіша, зате її числу можна вірити.</p>`;
    }
  };
  P.push(post);
})();
