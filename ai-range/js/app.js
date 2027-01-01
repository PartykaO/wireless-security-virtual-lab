/* Pages, saved answers and the common frame of a post. */
(() => {
  'use strict';
  const U = UI, app = U.$('#app'), VERSION = 1, PREFIX = 'aiws.smereka.';
  const byN = n => POSTS.find(p => p.n === n);
  POSTS.sort((a, b) => a.n - b.n);

  /* ---------- Answers of the variant, kept in this browser ---------- */
  const mem = {};
  const box = { get(k) { try { return localStorage.getItem(PREFIX + k) ?? mem[k] ?? null; } catch { return mem[k] ?? null; } }, set(k, s) { mem[k] = s; try { localStorage.setItem(PREFIX + k, s); } catch { } } };
  let v = 1, data = { posts: {} };
  const good = n => Number.isInteger(n) && n >= 1 && n <= 99;
  function open(n) { v = n; Kit.forget(); try { data = JSON.parse(box.get('v' + n)) || {}; } catch { data = {}; } data.posts ||= {}; box.set('last', String(n)); }
  const save = () => box.set('v' + v, JSON.stringify(data)), LN = document.documentElement.lang;
  const state = n => { const p = byN(n), s = data.posts[n] ||= { a: p.blank(), done: false, note: '', tries: 0 }; s.a = { ...p.blank(), ...s.a }; return s; };
  const result = n => { const s = data.posts[n]; return s?.done ? s.score : null; };
  const score = list => { const W = list.reduce((s, c) => s + c.w, 0), G = list.reduce((s, c) => s + c.w * (c.ok ? 1 : Math.max(0, Math.min(1, c.part ?? 0))), 0); return Math.round(100 * G / W) / 10; };
  window.Site = { get v() { return v; }, get data() { return data; }, state, result, score, save, box, detectorOf };

  /* The detector the student brought from the posts to the night shift. */
  function detectorOf(d = data) { const a = d.posts?.[3], b = d.posts?.[7]; return { kind: a?.done && a.a.kind ? a.a.kind : 'HGB', pos: a?.done ? a.a.pos : null, adv: !!(b?.done && b.a.def.includes('adv')), effect: !!(b?.done && b.a.def.includes('effect')), policy: d.posts?.[10]?.done ? d.posts[10].a.p : null, from: { model: !!a?.done, guard: !!b?.done, policy: !!d.posts?.[10]?.done } }; }

  const nextPost = () => POSTS.find(p => result(p.n) === null)?.n ?? null;
  const LAB = { 0: 'Самостійна робота', 1: 'Лабораторна робота\u00a01', 2: 'Лабораторна робота\u00a02', 3: 'Лабораторна робота\u00a03' };
  const work = p => p.project ? `Тема курсового проєкту\u00a0${p.project}` : LAB[p.lab], ALL = POSTS.length;
  /* Which posts belong to a lecture and what they prepare for. */
  const PLACE = [[1, [1]], [2, [2, 11]], [3, [3, 11, 12, 13]], [4, [4, 15]], [5, [5, 13]], [6, [6, 12, 17]], [7, [7, 14]], [8, [8, 16]], [9, [9, 14]], [10, [10]]];

  /* ---------- Start page ---------- */
  function start() {
    const nx = nextPost(), did = POSTS.filter(p => result(p.n) !== null).length, begun = did > 0 || Object.keys(data.posts).length > 0;
    const row = p => { const r = result(p.n), s = data.posts[p.n]; return `<li><a href="#${p.slug}" class="${r !== null ? 'got' : s ? 'open' : ''}"><b>${p.n}</b><strong>${p.name}</strong><em>${r !== null ? U.num(r, r % 1 ? 1 : 0) + ' з 10' : s ? 'розпочато' : p.time + ' хв'}</em><span>${p.goal} ${p.project ? 'Курсовий,\u00a0тема\u00a0' + p.project + '.' : p.lab ? 'ЛР\u00a0' + p.lab + '.' : 'Самостійна\u00a0робота.'}</span></a></li>`; };
    app.innerHTML = `<section class="hero"><div class="wrap"><div><p class="by">Львівська політехніка · Ольга Партика</p><h1>Кіберполігон «Смерека»</h1><p>Керуйте захистом Wi-Fi у вигаданій лікарні. Навчіть детектор атак, перевірте його на нових даних і вирішіть, які тривоги потребують уваги. Усі 17 модулів працюють у браузері на синтетичних даних.</p><div class="acts"><a class="btn demo-link" href="#demo">Спробувати демо</a><a class="btn" href="#${nx ? 'post-' + nx : 'shift'}">${nx ? (begun ? 'Продовжити з поста ' + nx : 'Почати з поста 1') : 'Провести нічну зміну'}</a></div><p class="hint">Демо триває хвилину. Реєстрація й номер варіанта не потрібні.</p>${begun ? `<p class="hint">Варіант ${v}. Виконано постів ${did} із ${ALL}.</p>` : ''}</div>
      ${Plan.draw(n => ({ name: byN(n).name, done: result(n) !== null, next: n === nx }))}</div></section>
      <div class="wrap"><a class="tactical-launch" href="tactical.html"><img src="tactical.png" width="50" height="50" alt="" loading="lazy">SMEREKA Tactical Range →</a></div>
      <section class="band"><div class="wrap"><h2>Десять постів за темами курсу</h2><ol class="posts">${POSTS.filter(p => p.n <= 10).map(row).join('')}</ol><h2 style="margin-top:44px">Радіопост на даху: дрони, GNSS і невідомі сигнали</h2><p>Сім постів за кейсами лекцій, новими лабораторними роботами й темами курсового проєкту.</p><ol class="posts">${POSTS.filter(p => p.n > 10).map(row).join('')}</ol></div></section>
      <section class="band night"><div class="wrap"><div><h2>Нічна зміна</h2><p>Година на чергуванні проти порушника, який змінює тактику. У стрічку потрапляє лише те, що помітила ваша модель з постів 3 і 7. Решту доведеться з’ясовувати зі скарг персоналу та власних перевірок.</p><p><a class="btn main" href="#shift">Заступити на зміну</a></p></div><dl><dt>Аналітик моделі</dt><dd>стежить за порогом, пояснює тривоги, перенавчає модель</dd><dt>Оператор ефіру</dt><dd>перевіряє кадри й радіовідбитки</dd><dt>Радіопост</dt><dd>шукає передавач порушника</dd><dt>Керівник зміни</dt><dd>дозволяє обмеження й повідомляє про інцидент</dd></dl></div></section>
      <section class="faculty"><div class="wrap">
        <div><h2>Про авторку</h2><p>Ольга Партика викладає на кафедрі захисту інформації Національного університету «Львівська політехніка». Вона розробила «Смереку» для курсу «Штучний інтелект у безпеці бездротових мереж».</p></div>
        <div><h2>Як використати на занятті</h2><p>Запропонуйте групі порівняти п’ять моделей за однакового ліміту хибних тривог. Потім змініть умови й обговоріть, чи варто залишати той самий поріг. Викладачі інших університетів можуть вільно використовувати полігон на заняттях із посиланням на сайт.</p><p><a href="#post-3">До вправи з п’ятьма моделями</a></p></div>
      </div></section>
      <section class="band"><div class="wrap"><h2>Полігон і лабораторні роботи</h2><div class="cols" style="margin-top:20px">${[1, 2, 3].map(l => `<div><h3>ЛР ${l}</h3><p>${{ 1: 'Дані, модель і чесна оцінка', 2: 'Аналіз сигналів і невідомі загрози', 3: 'Стійкість і пояснюваність моделі' }[l]}</p><ul>${POSTS.filter(p => p.lab === l).map(p => `<li><a href="#${p.slug}">Пост ${p.n}. ${p.name}</a></li>`).join('')}</ul></div>`).join('')}</div><p>Пости 11, 13 і 14 беруть ті самі вікна, що й файл <code>uav_windows_v${String(v).padStart(2, '0')}.csv</code> з лабораторних робіт. У пості 12 запис приймача змодельовано, а справжній <code>GNSS_08_real.csv</code> ви розбираєте в лабораторній роботі\u00a02. Скриптів на Python полігон не замінює: він показує ті самі явища наживо. «Нічну зміну» призначено для підсумкового заняття командою.</p>
      <h2 style="margin-top:44px">Лекції й пости</h2>${U.table(['Лекція', 'Пости', 'Для чого'], PLACE.map(([l, n]) => [l, n.map(k => `<a href="#post-${k}">${k}. ${byN(k).name}</a>`).join('<br>'), [...new Set(n.map(k => work(byN(k))))].join('<br>')]))}</div></section>`;
  }

  /* Steps of an instruction: the words come first, the picture may be tall. */
  const steps = l => l.map((q, i) => `<li><b>${i + 1}. ${q.t}</b><p>${q.p}</p><img src="guide/${q.img}" alt="${U.esc(q.alt)}" loading="lazy" width="900" height="${q.h}"></li>`).join('');

  /* ---------- Frame of a post ---------- */
  const tick = ok => ok ? '<svg viewBox="0 0 24 24" role="img" aria-label="Правильно"><rect width="24" height="24" fill="var(--own)"/><path d="M6 12.5l4 4 8-9" fill="none" stroke="var(--on)" stroke-width="3"/></svg>' : '<svg viewBox="0 0 24 24" role="img" aria-label="Неправильно"><path d="M12 0l12 12-12 12L0 12z" fill="var(--foe)"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.6"/></svg>';
  const pts = (w, l) => { const z = Math.round(w * 100 / l.reduce((q, k) => q + k.w, 0)) / 10; return U.num(z, z % 1 ? 1 : 0); };
  /* Long calculations go in small portions: a slow phone keeps answering and the bar moves. */
  const portions = async (list, say) => { for (let i = 0; i < list.length; i++) { await say('', (i + .5) / list.length); list[i](); } };
  let cur = null;
  function post(n) {
    const p = byN(n), s = state(n), c = CASES[n], g = GUIDE[n] ?? [], prev = byN(n - 1), next = byN(n + 1);
    save();
    app.innerHTML = `<div class="wrap"><section class="head"><div class="crumbs"><a href="#start">Мапа полігону</a><span>Пост ${n} із ${ALL}, варіант ${v}</span></div><h1>${p.name}</h1><p>${p.lead ?? 'Тема ' + n}. ${p.topic}. Теорія: ${p.read}. ${work(p)}, близько ${p.time} хвилин.</p></section>
      ${g.length ? `<details class="how"><summary>Як виконати: ${g.length} ${U.plural(g.length, 'крок', 'кроки', 'кроків')} зі скриншотами</summary><ol class="steps" tabindex="0" aria-label="Кроки">${steps(g)}</ol></details>` : ''}
      <div class="work"><h2 class="sr" id="hb">Ситуація</h2><section class="brief" aria-labelledby="hb"></section><h2 class="sr" id="ht">Прилад</h2><section class="tool" aria-labelledby="ht"></section><h2 class="sr" id="hf">Ваші рішення</h2><section class="form" aria-labelledby="hf"><div class="ask"></div><div class="fix"></div></section></div><div id="after"></div>
      <section class="case" aria-label="Справжній випадок"><div><h2>${c.t}</h2><p><b>${c.q}</b></p></div><div><p>${c.p}</p><p>Джерело: ${c.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('; ')}.</p></div></section>
      <div class="next">${prev ? `<a class="btn" href="#${prev.slug}">Пост ${prev.n}. ${prev.name}</a>` : '<span></span>'}${next ? `<a class="btn" href="#${next.slug}">Пост ${next.n}. ${next.name}</a>` : '<a class="btn" href="#shift">Нічна зміна</a>'}</div></div>`;
    const x = cur = { v, a: s.a, get done() { return s.done; }, tool: U.$('.tool', app), form: U.$('.ask', app), save, redraw() { if (cur !== x) return; const y = scrollY; p.tool(x); p.form(x); foot(); scrollTo(0, y); } };
    const brief = () => { U.$('.brief', app).innerHTML = p.brief(v); }; if (!p.late) brief();
    /* The explanations are kept in the language of the page; after a switch they are written again. */
    const check = () => { s.checks = p.judge(v, s.a).map(q => ({ t: q.t, ok: !!q.ok, w: q.w, part: q.part, right: q.right })); s.l = LN; };
    const foot = () => {
      const f = U.$('.fix', app);
      f.innerHTML = s.done ? '<p style="color:inherit">Рішення зафіксовано. Розбір нижче.</p>' : '<button type="button" class="go">Зафіксувати рішення і побачити розбір</button><p role="status"></p>';
      const b = U.$('button', f); if (b) b.onclick = async () => { const m = p.miss(v, s.a); if (m) { U.$('p', f).textContent = m; return; } await U.busy(U.$('.tool', app), 'Перевіряю ваше рішення…', async say => { await portions(p.steps?.(v, s.a) ?? [], say); check(); }); s.score = score(s.checks); s.tries = (s.tries || 0) + 1; s.done = true; s.at = new Date().toISOString(); save(); x.redraw(); after(); U.$('.review', app)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    };
    const after = async () => {
      const h = U.$('#after', app); if (!s.done) { h.innerHTML = ''; return; }
      h.innerHTML = `<section class="review" tabindex="-1"><div class="score"><b>${U.num(s.score, s.score % 1 ? 1 : 0)}</b><span>із 10 балів${s.tries > 1 ? `, спроба ${s.tries}` : ''}</span></div><ul class="checks">${s.checks.map(q => `<li>${tick(q.ok)}<strong>${q.t}</strong><span>${pts(q.w * (q.ok ? 1 : Math.max(0, Math.min(1, q.part ?? 0))), s.checks)} із ${pts(q.w, s.checks)}</span><p>${q.right}.</p></li>`).join('')}</ul><h2>Що насправді відбулося</h2><div id="rev" class="working"></div>
        <section class="done"><h2>Ваш висновок</h2><label for="note">Що вирішило справу, у чому ви помилилися і чого за цими даними встановити не можна?</label><textarea id="note" maxlength="3000">${U.esc(s.note)}</textarea><div class="acts"><button type="button" class="go" id="dl">Зберегти JSON для звіту</button><button type="button" id="cp">Скопіювати JSON</button><button type="button" id="re">Пройти ще раз</button></div><p class="hint">Файл ${file(n)} додайте до звіту у ВНС. У ньому ваші рішення, бали й висновок, без імені.</p></section></section>`;
      const note = U.$('#note', h); note.oninput = () => { s.note = note.value; save(); };
      U.$('#dl', h).onclick = () => U.save(file(n), JSON.stringify(pack(n), null, 1)); U.$('#cp', h).onclick = () => U.copy(JSON.stringify(pack(n), null, 1));
      U.$('#re', h).onclick = () => { const t = s.tries; data.posts[n] = { a: p.blank(), done: false, note: s.note, tries: t }; save(); post(n); scrollTo(0, 0); };
      const R = U.$('#rev', h); await U.busy(R, 'Порівнюю з іншими рішеннями…', async say => { await portions(p.compare?.(v, s.a) ?? [], say); const t = p.review(x); await U.pause(); R.innerHTML = t; });
    };
    /* After a reload the models of this post are trained again before anything is drawn. */
    (async () => {
      const on = Kit.mem(v, 'on' + n, () => ({ y: 0 })), list = on.y ? [] : p.warm?.(v, s.a, s.done) ?? [];
      if (list.length) { x.tool.innerHTML = '<div class="blank"></div>'; await U.busy(x.tool, p.wait ?? 'Відновлюю ваші розрахунки…', say => portions(list, say)); if (cur !== x) return; }
      if (s.done && (s.l ?? 'uk') !== LN) { x.tool.innerHTML = '<div class="blank"></div>'; await U.busy(x.tool, p.wait ?? 'Відновлюю ваші розрахунки…', async say => { await portions(p.steps?.(v, s.a) ?? [], say); check(); }); save(); if (cur !== x) return; }
      on.y = 1; if (p.late) brief(); x.redraw(); after();
    })();
  }
  const file = n => `AIWS_P${String(n).padStart(2, '0')}_v${String(v).padStart(2, '0')}.json`;
  const pack = n => { const s = data.posts[n], p = byN(n); return { type: 'AIWS_post', version: VERSION, post: n, variant: v, title: p.name, source: 'synthetic', saved: new Date().toISOString(), tries: s.tries, answers: s.a, score: s.score, checks: s.checks.map(c => ({ 'Перевірка': c.t, 'Збіглося': c.ok ? 'так' : 'ні' })), 'Висновок': s.note }; };
  window.Site.pack = pack;

  /* ---------- Other pages ---------- */
  function about() {
    app.innerHTML = `<div class="wrap"><section class="head"><h1>Про полігон</h1></section><h2 class="sr">Що справжнє, а що вигадане</h2><section class="cols" style="margin-block:18px 30px"><div><h3>Що тут справжнє</h3><p>Моделі навчаються у вашому браузері: логістична регресія, найближчі сусіди, ліс, бустинг, Isolation Forest, DBSCAN, нейронна мережа, автоенкодер, згорткова мережа, FedAvg. Ознаки <span class="nb">Wi-Fi</span> рахуються з окремих кадрів 802.11 за правилами лекції\u00a02. Вікна радіопоста на даху створює той самий генератор, що й скрипт <code>ai_lab_data.py</code>.</p></div><div><h3>Що змодельовано</h3><p>Лікарня «Смерека», ефір, пристрої, порушник і запис приймача GNSS вигадані. Кадри й сигнали створює генератор, тому частки помилок не можна переносити на справжні мережі. Числа відрізняються від прикладів у лекціях: порівнюйте висновки, а не відсотки. Рекурентних мереж і трансформерів із лекції\u00a04 на полігоні немає.</p></div><div><h3>Чого полігон не робить</h3><p>Він нічого не передає в ефір, не керує обладнанням і не містить засобів для атаки. Відповіді й файли лишаються у вашому браузері, доки ви самі їх не збережете.</p></div></section>
      <h2>Дані</h2><p>Номер варіанта від 1 до 99 повністю визначає записи, тож однаковий варіант дає однакові дані на будь-якому комп’ютері. На спільному комп’ютері після роботи натисніть «Стерти відповіді».</p><p><button type="button" id="wipe">Стерти відповіді варіанта ${v}</button></p>
      <h2 style="margin-top:30px">Джерела</h2><ul>${Object.entries(CASES).map(([n, c]) => `<li>Пост ${n}: ${c.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('; ')}</li>`).join('')}</ul><p>Шрифти Golos Text, Sofia Sans і JetBrains Mono поширюються за ліцензією SIL Open Font License 1.1.</p><p>Для викладача: <a href="#teacher">перевірка робіт</a>.</p><p style="margin-bottom:50px">Правила виконання: досліджуйте лише власну або лабораторну мережу з дозволу власника.</p></div>`;
    U.$('#wipe', app).onclick = e => { if (e.target.dataset.sure) { data = { posts: {} }; save(); Kit.forget(); U.say(`Відповіді варіанта ${v} стерто.`); location.hash = 'start'; } else { e.target.dataset.sure = 1; e.target.textContent = 'Натисніть ще раз, щоб стерти'; } };
  }
  function guide() {
    app.innerHTML = `<div class="wrap"><section class="head"><h1>Інструкції</h1><p>Оберіть номер варіанта, пройдіть пост, зафіксуйте рішення й прочитайте розбір. Наприкінці кожного поста є кнопка «Зберегти JSON для звіту».</p></section>${POSTS.filter(p => GUIDE[p.n]?.length).map(p => `<h2 style="margin-top:34px"><a href="#${p.slug}">Пост ${p.n}. ${p.name}</a></h2><ol class="steps" tabindex="0" aria-label="Кроки поста ${p.n}">${steps(GUIDE[p.n])}</ol>`).join('')}${GUIDE.shift?.length ? `<h2 style="margin-top:34px"><a href="#shift">Нічна зміна</a></h2><ol class="steps" tabindex="0" aria-label="Кроки нічної зміни">${steps(GUIDE.shift)}</ol>` : ''}<div style="height:50px"></div></div>`;
  }

  /* Public exercise. No calls to state(), save() or the student's assessment. */
  function demo() {
    // A fixed synthetic test set, grouped by detector score. Columns: score in %, attack windows, normal windows.
    const groups = [[15, 0, 910], [30, 1, 45], [45, 1, 17], [60, 3, 5], [75, 5, 2], [90, 10, 1]];
    const rows = groups.slice(1).map(([cut]) => ({
      cut, hits: groups.reduce((n, [s,a]) => n + (s >= cut ? a : 0), 0),
      falseAlarms: groups.reduce((n, [s,,b]) => n + (s >= cut ? b : 0), 0)
    }));
    const limit = 10, best = Math.max(...rows.filter(r => r.falseAlarms <= limit).map(r => r.hits));
    app.innerHTML = `<div class="wrap demo"><div class="crumbs"><a href="#start">← На мапу</a><span>Демо · 1 хв</span></div>
      <h1>Скільки тривог витримає зміна?</h1>
      <p class="intro">За зміну детектор оцінив 1 000 інтервалів роботи Wi-Fi. У 20 була атака, решта 980 були безпечні. Знайдіть поріг, за якого вдасться виявити якнайбільше атак і отримати не більш як 10 хибних тривог.</p>
      <div class="demo-grid"><section class="controls"><h2>Поріг спрацювання</h2>
      <p>Детектор подає сигнал, якщо оцінка ризику досягає порога або перевищує його.</p>
      <div class="cuts" role="group" aria-label="Оберіть поріг у відсотках">${rows.map(({cut}, i) => `<button type="button" data-cut="${i}" aria-pressed="false">${cut}%</button>`).join('')}</div>
      <div class="meters" aria-live="polite" aria-atomic="true">
        <div><span>Виявлено інтервалів з атакою</span><b id="hits"></b></div>
        <div><span>Пропущено інтервалів з атакою</span><b id="missed"></b></div>
        <div><span>Хибних тривог</span><b id="false"></b></div>
      </div></section>
      <section class="dview"><h2>Що бачить чергова команда</h2>
        <p>Один квадрат — одна тривога.</p>
        <div class="dots" aria-hidden="true"></div>
        <div class="dlegend"><span>Підтверджені</span><span>Хибні</span></div>
        <p class="dresult" role="status"></p>
      </section></div>
      <div class="dend"><p>Дані синтетичні. Демо не змінює ваш прогрес.</p><a class="btn" href="#post-3">Порівняти п’ять моделей →</a></div></div>`;
    const buttons = U.$$('.cuts button', app);
    function show(index) {
      const {hits,falseAlarms} = rows[index];
      buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === index)));
      U.$('#hits',app).textContent = hits + ' / 20';
      U.$('#missed',app).textContent = 20 - hits;
      U.$('#false',app).textContent = falseAlarms;
      U.$('.dots',app).innerHTML = '<i></i>'.repeat(hits) + '<i class="fp"></i>'.repeat(falseAlarms);
      U.$('.dresult',app).textContent = falseAlarms > limit
        ? 'Команда отримає понад 10 хибних тривог. Підвищте поріг і перевірте, скільки атак детектор пропустить.'
        : hits < best ? 'Ліміт дотримано. Спробуйте нижчий поріг, щоб виявити більше атак.'
        : 'Вдалося! Серед цих порогів 60% дає найкращий результат за заданого ліміту. Детектор помітив 18 із 20 атак, а 8 тривог були хибними.';
    }
    buttons.forEach((button,i) => { button.onclick = () => show(i); });
    show(1);
  }

  /* ---------- Routing ---------- */
  function route() {
    const h = location.hash.slice(1), m = /^post-(\d+)$/.exec(h); cur = null;
    U.$$('.top nav a').forEach(a => { a.getAttribute('href') === '#' + (h || 'start') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    document.querySelector('.variant').hidden = h === 'demo';
    if (h === 'demo') { demo(); document.title = 'Демо · Кіберполігон «Смерека»'; }
    else if (m && byN(+m[1])) { post(+m[1]); document.title = `Пост ${m[1]}. ${byN(+m[1]).name}`; } else if (h === 'shift') { Shift.page(app); document.title = 'Нічна зміна'; } else if (h === 'guide') { guide(); document.title = 'Інструкції'; } else if (h === 'about') { about(); document.title = 'Про полігон'; } else if (h === 'teacher') { Teacher.page(app); document.title = 'Перевірка робіт'; } else { start(); document.title = 'Кіберполігон «Смерека» · ШІ та безпека бездротових мереж'; }
    scrollTo(0, 0);
  }
  const q = Number(new URLSearchParams(location.search).get('v')), last = Number(box.get('last')); open(good(q) ? q : good(last) ? last : 1);
  const field = U.$('#variant'); field.value = v;
  field.onchange = () => { const n = Number(field.value); if (!good(n)) { field.value = v; U.say('Варіант – ціле число від 1 до 99.', 'bad'); return; } if (n === v) return; open(n); route(); U.say(`Відкрито варіант ${n}.`); };
  U.tips(); U.scrollers(app); addEventListener('hashchange', route);
  route();
})();
