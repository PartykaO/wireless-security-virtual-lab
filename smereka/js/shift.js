/* The night shift page: twelve turns, four roles, one screen for the team. */
const Shift = (() => {
  'use strict';
  const U = UI, SM = ShiftModel, C = Core, $ = U.$, $$ = U.$$;
  const post = n => POSTS.find(p => p.n === n), DAY = { kind: 'HGB', alpha: .007, adv: false, effect: false };
  const state = () => Site.data.shift ||= { cfg: null, log: [], pick: [], role: 'all', ans: {}, shown: false, note: '', tries: 0 };
  const live = s => !!s.cfg, over = s => s.log.length >= SM.TURNS;
  const nb = t => t.replace(/SMEREKA-[A-Z]+/g, '<span class="nb">$&</span>');   // network names stay in one piece
  const word = n => `${n} ${U.plural(n, 'очко', 'очки', 'очок')}`;
  const file = () => `AIWS_shift_v${String(Site.v).padStart(2, '0')}.json`;
  const MARK = { own: '<rect x="4" y="4" width="16" height="16" fill="var(--own)"/>', foe: '<path d="M12 1l11 11-11 11L1 12z" fill="var(--foe)"/>', unk: '<circle cx="12" cy="12" r="9" fill="var(--unk)"/>' };
  const mark = (k, t = { own: 'безпечно', foe: 'вороже', unk: 'не перевірено' }[k]) => `<svg class="sign" viewBox="0 0 24 24" ${t ? `role="img" aria-label="${t}"` : 'aria-hidden="true"'}>${MARK[k]}</svg>`;
  /* Every address looks alike until someone checks it, the unknown access point included. */
  const mac = ta => { const h = C.hash(Site.v, 77, ...[...ta].map(c => c.charCodeAt(0))); return '…\u2060' + [h & 255, h >> 8 & 255].map(z => z.toString(16).padStart(2, '0')).join(':'); };
  const who = e => `${e.ssid ? e.ssid : 'Пристрій без назви мережі'}, адреса ${mac(e.alias)}`;
  const now = s => { const R = SM.run(Site.v, s.cfg, over(s) ? s.log : [...s.log, s.pick]), n = R.out[Math.min(SM.TURNS, s.log.length + 1) - 1]; return { R, n }; };

  /* The detector comes from posts 3 and 7; until they are done the usual one goes on duty. */
  function gear() {
    const d = Site.detectorOf(), a = d.from.model ? post(3).at(Site.v, d.kind, post(3).toT(Site.v, d.kind, d.pos)).fpr : DAY.alpha;
    return { kind: d.kind, alpha: Math.max(.0005, Math.min(.05, a)), adv: d.adv, effect: d.effect };
  }
  const gearText = d => [['Модель', U.cap(ML.MNAME[d.kind]), d.from.model ? 'з поста 3' : 'типова, пост 3 ще не виконано'], ['Поріг', d.from.model ? 'ваш, із поста 3' : '0,7\u00a0% хибних тривог', d.from.model ? '' : 'типовий'], ['Стійкість до обходу', d.adv && d.effect ? 'змагальне навчання й ознака наслідку' : d.adv ? 'змагальне навчання' : d.effect ? 'ознака наслідку атаки' : 'немає', d.from.guard ? 'з поста 7' : 'пост 7 ще не виконано']];

  /* ---------- Before the shift ---------- */
  function intro(app) {
    const s = state(), d = Site.detectorOf(), begun = live(s), done = begun && over(s);
    app.innerHTML = `<section class="night first"><div class="wrap"><div><h1>Нічна зміна</h1><p>З 23:00 до опівночі ви відповідаєте за ефір лікарні. На території порушник, який має три цілі. Коли йому заважають, він міняє тактику.</p><p>Кожен хід – це п’ять хвилин ефіру й чотири очки дій. Модель показує лише те, що помітила сама. Решту доведеться перевіряти.</p><p class="acts"><button type="button" class="btn main" id="in">${done ? 'Переглянути розбір' : begun ? 'Повернутися на зміну, ' + SM.clock(s.log.length + 1) : 'Заступити на зміну'}</button></p></div>${Plan.night()}</div></section>
      <section class="band"><div class="wrap"><div class="cols"><div><h2>Ваш детектор</h2><dl class="gear">${gearText(d).map(([a, b, c]) => `<dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ''}</dd>`).join('')}</dl>${d.from.model && d.from.guard ? '' : `<p>Спершу варто пройти ${[['пост\u00a03', 3, d.from.model], ['пост\u00a07', 7, d.from.guard]].filter(q => !q[2]).map(q => `<a href="#post-${q[1]}">${q[0]}</a>`).join(' і ')}: тоді на зміну стане ваша модель.</p>`}</div>
        <div><h2>Цілі порушника</h2><ul>${Object.values(SM.GOAL).map(t => `<li>${t}</li>`).join('')}</ul><p>Порядок невідомий. Не дайте йому досягти жодної й не зашкодьте лікарні власними заборонами.</p></div>
        <div><h2>За що бали</h2><dl class="gear sum"><dt>Цілі порушника зірвано</dt><dd>40</dd><dt>Зв’язок у палатах</dt><dd>20</dd><dt>Швидкість першого доказу</dt><dd>20</dd><dt>Без заходів навмання</dt><dd>10</dd><dt>Повідомлення про інцидент</dt><dd>10</dd></dl></div></div>
        <h2 style="margin-top:44px">Хто що робить</h2><div class="cols four">${Object.entries(SM.ROLES).map(([k, t]) => `<div><h3>${t}</h3><ul>${[...(k === 'air' ? ['Відкрити кадри тривоги'] : k === 'chief' ? ['Перевірити скаргу персоналу'] : []), ...Object.values(SM.ACT).filter(a => a.r === k).map(a => a.t)].map(t => `<li>${nb(t)}</li>`).join('')}</ul></div>`).join('')}</div>
        <div class="two" style="margin-top:34px"><div><h3>Один студент</h3><p>Залиште на екрані всі ролі. Зміна триває близько 25 хвилин.</p></div><div><h3>Команда</h3><p>Рішення вводить один екран, найзручніше – керівника зміни. Після кожного ходу він надсилає код зміни, а решта вставляє його й бачить те саме у своїй ролі. Варіант у всіх однаковий.</p>${codeBox()}</div></div></div></section>`;
    $('#in', app).onclick = async e => {
      if (!begun) { const b = e.currentTarget; b.disabled = true; b.textContent = 'Готую модель до зміни…'; await U.pause(60); s.cfg = gear(); s.log = []; s.pick = []; s.ans = {}; s.shown = false; s.tries = (s.tries || 0) + 1; SM.run(Site.v, s.cfg, []); replayed().y = 1; Site.save(); }
      draw(app); scrollTo(0, 0);
    };
    wireCode(app);
  }
  const codeBox = own => `<div class="code">${own ? `<button type="button" id="cc">Скопіювати код зміни</button>` : ''}<label class="fld" for="ci"><span>Вставити код зміни</span><input id="ci" autocomplete="off" spellcheck="false" placeholder="код від керівника зміни"></label><button type="button" id="cg">Відкрити</button></div>`;
  function wireCode(app) {
    const s = state(), c = $('#cc', app); if (c) c.onclick = () => U.copy(SM.encode(Site.v, s.cfg, s.log));
    $('#cg', app).onclick = () => { const d = SM.decode($('#ci', app).value); if (!d) { U.say('Код неповний або пошкоджений. Скопіюйте його ще раз.', 'bad'); return; } if (d.v !== Site.v) { U.say(`Це код варіанта ${d.v}. Змініть номер варіанта вгорі.`, 'bad'); return; } const near = JSON.stringify(s.cfg) === JSON.stringify(d.cfg) && Math.abs(d.log.length - s.log.length) < 2; Object.assign(s, { cfg: d.cfg, log: d.log, pick: [], shown: false }); Site.save(); if (!near) replayed().y = 0; resume(app); U.say(over(s) ? 'Відкрито завершену зміну.' : `Відкрито зміну на ${SM.clock(s.log.length + 1)}.`); };
  }

  /* ---------- On duty ---------- */
  const label = (x, n) => { const [op, a] = x.split(':'); if (op === 'chk') { const e = n.inc.find(q => q.ta === a); return 'Кадри тривоги: ' + (e ? who(e) : a); } if (op === 'ask') { const e = n.call.find(q => q.id === a); return 'Скарга: ' + (e ? e.text.replace(/\.$/, '') : a); } return SM.ACT[op].t; };
  const kindOf = r => r.bad ? 'foe' : r.weak ? 'unk' : 'own';
  function duty(app) {
    const s = state(), { R, n } = now(s), v = Site.v, left = n.left ?? SM.POINTS, role = s.role, see = k => role === 'all' || role === k, res = x => (n.res ?? []).find(q => q.x === x), D = n.det.d;
    const y = scrollY, fell = Math.round((R.out[n.t - 2]?.after ?? 100) - n.service);
    const button = (x, cost, text, tip) => `<button type="button" data-x="${U.esc(x)}" ${left < cost ? 'disabled' : ''} aria-label="${U.esc(text + (tip ? ': ' + tip : '') + ', ' + word(cost))}">${text}<small>${word(cost)}</small></button>`;
    const inc = (e, i) => { const q = res('chk:' + e.ta), why = see('model') ? SM.reason(v, s.cfg, n, e) : []; return `<li class="${q ? kindOf(q) : 'unk'}">${mark(q ? kindOf(q) : 'unk')}<div><b>${U.esc(who(e))}</b><p>${e.n} ${U.plural(e.n, 'вікно', 'вікна', 'вікон')} з 60, найвища оцінка ${U.num(e.top, 2)}.${why.length ? ` Найбільше ${why.length > 1 ? 'вплинули ознаки' : 'вплинула ознака'} ${why.map(t => `«${t}»`).join(' і ')}.` : ''}</p>${q ? `<p class="res">${nb(q.text)}</p><details><summary>Кадри найпідозрілішого вікна</summary>${U.frames(e.hot)}</details>` : ''}</div>${q || !see('air') ? '' : button('chk:' + e.ta, 1, 'Відкрити кадри')}</li>`; };
    const call = e => { const q = res('ask:' + e.id); return `<li class="${q ? kindOf(q) : 'unk'}">${mark(q ? kindOf(q) : 'unk')}<div><p class="said">${e.text}</p>${q ? `<p class="res">${nb(q.text)}</p>` : ''}</div>${q || !see('chief') ? '' : button('ask:' + e.id, 1, 'Перевірити')}</li>`; };
    const act = ([k, a]) => {
      const q = res(k), on = k === 'pmf' && n.on.pmf || k === 'notify' && n.on.notify, need = k === 'patrol' && !n.spot && !(n.res ?? []).some(z => z.x === 'find' && z.text.startsWith('Джерело')), base = a.proof ? R.st.proof[a.proof] ? `Підстава є, доказ отримано о ${SM.clock(R.st.proof[a.proof])}.` : 'Підстав поки немає.' : '';
      return `<li><div><b>${nb(a.t)}</b>${a.n || base || need ? `<small>${[a.n ? U.cap(a.n) + '.' : '', need ? 'Спершу знайдіть джерело.' : '', base].filter(Boolean).join(' ')}</small>` : ''}${q ? `<p class="res">${mark(kindOf(q), '')}<span>${nb(q.text)}</span></p>` : ''}</div>${q ? '' : on ? '<em>діє</em>' : need ? '' : button(k, a.c, 'Виконати', a.t)}</li>`;
    };
    const group = k => `<section><h3>${SM.ROLES[k]}</h3>${k === 'radio' && (n.spot || (n.res ?? []).some(z => z.x === 'find' && z.text.startsWith('Джерело'))) ? `<div class="plan">${Plan.night(spotOf(n))}</div>` : ''}<ul class="todo">${Object.entries(SM.ACT).filter(([, a]) => a.r === k).map(act).join('')}</ul></section>`;
    const old = R.out.slice(0, s.log.length).filter(o => o.res?.length);
    app.innerHTML = `<h1 class="sr">Нічна зміна, хід ${n.t}</h1><section class="watch" aria-label="Стан зміни"><div class="wrap"><b class="clock">${n.clock}</b><div class="st"><span>Хід ${n.t} із ${SM.TURNS}</span><span>Зв’язок<i> у палатах</i> <b>${U.num(n.service)}\u00a0%</b>${fell ? `<i>, за хід −${fell}</i>` : ''}</span></div><div class="pt" role="img" aria-label="Лишилося ${word(left)}">${Array.from({ length: SM.POINTS }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}<span>${word(left)}</span></div><button type="button" class="btn main" id="end">${n.t === SM.TURNS ? 'Здати зміну' : 'Завершити хід'}</button></div></section>
      <div class="wrap"><div class="tabs" role="group" aria-label="Роль на цьому екрані">${[['all', 'Усі ролі'], ...Object.entries(SM.ROLES)].map(([k, t]) => `<button type="button" data-role="${k}" aria-pressed="${role === k}">${t}</button>`).join('')}</div>
      ${R.st.dev <= 0 && n.t < SM.TURNS ? '<p class="says">Порушника затримано, далі ефір спокійний. <button type="button" id="early">Здати зміну раніше</button></p>' : ''}<div class="duty"><div>${see('model') || see('air') ? `<section><h2>Тривоги моделі</h2><p class="hint">${U.cap(ML.MNAME[s.cfg.kind])}${n.ver ? ', перенавчено разів: ' + n.ver : ''}${n.factor !== 1 ? ', бюджет тривог ' + (n.factor > 1 ? 'збільшено в ' + n.factor : 'зменшено в ' + 1 / n.factor) + ' рази' : ''}. Переглянуто вікон: ${n.rows}.</p>${n.inc.length ? `<ul class="feed">${n.inc.map(inc).join('')}</ul>` : '<p class="none">За ці п’ять хвилин модель нічого не помітила. Це ще не означає, що нічого не було.</p>'}</section>` : ''}
        ${see('chief') || role === 'radio' ? `<section><h2>Повідомлення персоналу</h2>${n.call.length ? `<ul class="feed">${n.call.map(call).join('')}</ul>` : '<p class="none">За ці п’ять хвилин ніхто не телефонував.</p>'}</section>` : ''}
        ${old.length ? `<section class="jr"><h2>Журнал зміни</h2>${old.slice().reverse().map(o => `<div class="rec"><b>${o.clock}</b><ul>${o.res.map(q => `<li>${mark(kindOf(q), '')}<span>${nb(U.esc(label(q.x, o)) + '. ' + q.text)}</span></li>`).join('')}</ul></div>`).join('')}</section>` : ''}</div>
        <div>${Object.keys(SM.ROLES).filter(see).map(group).join('')}<details class="team"><summary>Код зміни для команди</summary><p>Надішліть код колегам після кожного ходу. Хто його вставить, побачить цей самий стан.</p>${codeBox(true)}</details></div></div></div>`;
    $$('[data-role]', app).forEach(b => b.onclick = () => { s.role = b.dataset.role; Site.save(); duty(app); });
    $$('[data-x]', app).forEach(b => b.onclick = async () => { const x = b.dataset.x; if (x === 'learn') await U.busy($('.duty', app), 'Перенавчаю модель на перевірених вікнах…', async () => { s.pick = [...s.pick, x]; now(s); SM.run(v, s.cfg, [...s.log, s.pick, []]); }); else s.pick = [...s.pick, x]; Site.save(); duty(app); const q = now(s).n.res?.find(z => z.x === x); if (q) U.say(q.text, q.bad ? 'bad' : ''); });
    const early = $('#early', app); if (early) early.onclick = () => { s.log = [...s.log, s.pick]; while (s.log.length < SM.TURNS) s.log.push([]); s.pick = []; Site.save(); draw(app); scrollTo(0, 0); };
    $('#end', app).onclick = () => { s.log = [...s.log, s.pick]; s.pick = []; Site.save(); draw(app); scrollTo(0, 0); };
    wireCode(app); scrollTo(0, y);
  }
  const spotOf = n => n.spot ?? (n.res ?? []).filter(z => z.x === 'find' && z.text.startsWith('Джерело')).map(z => z.text.replace(/^(Джерело|Source) /, '').split('.')[0])[0];

  /* ---------- After the shift ---------- */
  const ASK = [{ k: 'first', t: 'Яку ціль порушника ваші докази підтвердили найраніше?', o: [...Object.entries(SM.GOAL), ['x', 'Доказів замало']] }, { k: 'got', t: 'Скількох цілей він досяг?', o: [['0', 'жодної'], ['1', 'однієї'], ['2', 'двох'], ['3', 'усіх трьох'], ['x', 'доказів замало']] }, { k: 'blind', t: 'Чого ваша модель не помітила б за жодного порога?', o: [['cut', 'підроблених кадрів деавтентифікації'], ['twin', 'двійника точки доступу'], ['clone', 'приладу з адресою насоса'], ['mimic', 'двійника, схожого на справжню точку']] }];
  /* The answers rest on the evidence of the team: what it confirmed first, and whether it could count every goal reached. Files of version 1 asked about the true order. */
  const early = R => { const P = Object.entries(R.st.proof), t = Math.min(...P.map(p => p[1])); return P.filter(p => p[1] === t).map(p => p[0]); };
  const fits = (R, k, x, version = 2) => k === 'blind' ? x === 'clone' : version < 2 ? x === (k === 'first' ? R.S.order[0] : String(R.st.reached.length)) : k === 'first' ? (early(R).length ? early(R).includes(x) : x === 'x') : x === String(R.st.reached.length) || x === 'x' && (!early(R).length || R.st.reached.some(g => !R.st.proof[g]));
  /* Interventions and checks of the night: an idle shift must not be described as a justified one. */
  const work = R => { const d = R.out.flatMap(o => o.res ?? []).map(q => q.x.split(':')[0]); return { steps: d.filter(k => ['pmf', 'block', 'pwd', 'swap', 'notify', 'patrol'].includes(k)).length, looks: d.filter(k => /^(chk|ask|find|rf-)/.test(k)).length }; };
  function lines(R) {
    const p = R.parts, w = R.st.unjust, { steps, looks } = work(R);
    return [[p.goal, 40, 'Цілі порушника зірвано', R.st.reached.length ? `Він досяг: ${R.st.reached.map(k => U.low(SM.GOAL[k])).join('; ')}` : 'Жодної цілі не досягнуто'], [p.service, 20, 'Зв’язок у палатах', `Наприкінці зміни ${U.num(Math.max(0, R.st.service))} %`], [p.detect, 20, 'Швидкість першого доказу', R.lag === null ? 'Доказів атаки не зібрано' : R.lag === 0 ? 'Доказ отримано на тому самому ході, коли атака почалася' : `Доказ отримано через ${R.lag} хвилин після початку атаки`], [p.care, 10, 'Без заходів навмання', w ? `Заходів: ${steps}, без підстав: ${w}` : steps ? `Заходів: ${steps}, усі мали підстави` : looks ? `Заходів не було, перевірок: ${looks}. Поясніть у висновку, чи було очікування виправданим` : 'Не було ні заходів, ні перевірок. Поясніть у висновку, чому ви чекали'], [p.notify, 10, 'Повідомлення про інцидент', R.st.notified === null ? 'Не подано' : `Подано о ${SM.clock(R.st.notified)}${p.notify < 10 ? ', із запізненням' : ''}`]];
  }
  const pack = () => { const s = state(), R = SM.run(Site.v, s.cfg, s.log); return { type: 'AIWS_shift', version: 2, variant: Site.v, title: 'Нічна зміна', source: 'synthetic', saved: new Date().toISOString(), tries: s.tries, cfg: s.cfg, log: s.log, score: R.score, parts: R.parts, answers: s.ans, checks: ASK.map(q => ({ 'Перевірка': q.t, 'Збіглося': fits(R, q.k, s.ans[q.k]) ? 'так' : 'ні' })), 'Висновок': s.note }; };
  function finish(app) {
    const s = state(), v = Site.v, R = SM.run(v, s.cfg, s.log);
    if (!s.shown) {
      app.innerHTML = `<div class="wrap"><section class="head"><h1>Зміну здано</h1><p>О 00:00 приходить інша команда. Перш ніж подивитися, що відбувалося насправді, відновіть події за журналом.</p></section><div class="duty"><div><section><h2>Журнал зміни</h2>${R.out.filter(o => o.res?.length).map(o => `<div class="rec"><b>${o.clock}</b><ul>${o.res.map(q => `<li>${mark(kindOf(q), '')}<span>${nb(U.esc(label(q.x, o)) + '. ' + q.text)}</span></li>`).join('')}</ul></div>`).join('') || '<p class="none">За зміну ви не виконали жодної дії.</p>'}</section></div><div id="qs">${ASK.map(q => U.list({ id: 'q-' + q.k, label: q.t, options: q.o, value: s.ans[q.k] })).join('')}<div class="fix"><button type="button" class="go" id="show">Показати розбір</button><p role="status"></p></div></div></div></div>`;
      $('#qs', app).onchange = () => { for (const q of ASK) s.ans[q.k] = U.radio(app, 'q-' + q.k); Site.save(); };
      $('#show', app).onclick = () => { if (ASK.some(q => !s.ans[q.k])) { $('.fix p', app).textContent = 'Дайте відповідь на всі три питання.'; return; } s.shown = true; s.at = new Date().toISOString(); Site.save(); finish(app); scrollTo(0, 0); };
      return;
    }
    const ok = ASK.filter(q => fits(R, q.k, s.ans[q.k])).length, idle = !work(R).steps, tk = (a, b) => a === b ? 'own' : a ? 'unk' : 'foe';
    app.innerHTML = `<div class="wrap"><section class="head"><div class="crumbs"><a href="#start">Мапа полігону</a><span>Нічна зміна, варіант ${v}</span></div><h1>Розбір нічної зміни</h1></section>
      <section class="review" style="margin-top:12px"><div class="score"><b>${R.score}</b><span>зі 100 балів${s.tries > 1 ? `, спроба ${s.tries}` : ''}</span></div><ul class="checks">${lines(R).map(([a, b, t, w]) => `<li>${mark(tk(a, b), `${a} із ${b}`)}<strong>${t}</strong><span>${a} із ${b}</span><p>${w}.</p></li>`).join('')}</ul>
      <h2>Як усе було</h2><p>Порядок цілей: ${R.S.order.map(k => U.low(SM.GOAL[k])).join('; ')}. Правильних відповідей про ніч: ${ok} із 3. ${early(R).length ? `Найраніше ваші докази підтвердили: ${early(R).map(k => U.low(SM.GOAL[k])).join('; ')}.` : 'Доказів ви не зібрали, тож про цілі порушника чесна відповідь – «доказів замало».'}</p>${U.table(['Час', 'Порушник', 'Модель помітила', 'Ваші дії'], R.out.map(o => { const h = R.hist[o.t - 1], a = h.act; return { cls: a ? '' : 'calm', c: [o.clock, U.cap(h.note), !a ? '' : o.hit === null ? 'не бачить такого' : U.pct(o.hit) + ' вікон', nb((o.res ?? []).map(q => U.esc(label(q.x, o))).join('; ')) || 'немає'] }; }), { cls: 'tl' })}
      <h2 style="margin-top:34px">Та сама ніч очима інших моделей</h2><p>Частка вікон з атакою, яку помітила кожна модель за однакового бюджету тривог. Порожні клітинки – ходи без атаки або з атакою, якої в ознаках немає.</p><div id="cmp" class="working"></div><div id="say"></div>
      <section class="done"><h2>Висновок команди</h2><label for="note">Яке рішення змінило хід ночі, де модель допомогла, а де без людини не обійшлося?</label>${idle ? '<p class="hint">Втручань не було. Поясніть, чи було очікування виправданим, і назвіть докази, на які ви спиралися.</p>' : ''}<textarea id="note" maxlength="3000">${U.esc(s.note)}</textarea><div class="acts"><button type="button" class="go" id="dl">Зберегти JSON для звіту</button><button type="button" id="cp">Скопіювати JSON</button><button type="button" id="re">Провести зміну ще раз</button></div><p class="hint">У файлі ${file()} записано ваш детектор і всі рішення, тож викладач може відтворити зміну. Імен у ньому немає.</p></section></section><div class="next"><a class="btn" href="#start">До мапи полігону</a></div></div>`;
    const note = $('#note', app); note.oninput = () => { s.note = note.value; Site.save(); };
    $('#dl', app).onclick = () => U.save(file(), JSON.stringify(pack(), null, 1)); $('#cp', app).onclick = () => U.copy(JSON.stringify(pack(), null, 1));
    $('#re', app).onclick = () => { Site.data.shift = { ...s, cfg: null, log: [], pick: [], ans: {}, shown: false }; Site.save(); page(app); scrollTo(0, 0); };
    U.busy($('#cmp', app), 'Переглядаю запис ночі іншими моделями…', async () => {
      const c = s.cfg, A0 = { kind: c.kind, alpha: c.alpha, adv: false, effect: false }, A1 = { ...A0, adv: true, effect: true }, you = R.out.map(o => o.hit), a = SM.compare(v, R.hist, A0); await U.pause(); const b = SM.compare(v, R.hist, A1);
      const cell = (h, i) => h === null ? '<td></td>' : `<td><span class="${h < .5 ? 'miss' : 'hit'}" style="--q:${h.toFixed(2)}" data-tip="${SM.clock(i + 1)}: ${U.pct(h)} вікон">${Math.round(100 * h)}</span></td>`, mean = l => { const q = l.filter(z => z !== null); return q.length ? U.pct(q.reduce((x, y) => x + y, 0) / q.length) : ''; };
      const box = $('#cmp', app); if (!box) return;
      box.innerHTML = `<div class="scroll"><table class="heat long"><thead><tr><td></td>${R.out.map(o => `<th scope="col">${o.clock.slice(3)}</th>`).join('')}<th scope="col">разом</th></tr></thead><tbody>${[['Ваша на зміні', you], ['Без заходів поста\u00a07', a], ['З обома заходами', b]].map(([t, l]) => `<tr><th scope="row">${t}</th>${l.map(cell).join('')}<td><b>${mean(l)}</b></td></tr>`).join('')}</tbody></table></div><ul class="key"><li><i class="sq hit"></i>помічено більшість вікон</li><li><i class="sq miss"></i>помічено менш ніж половину</li></ul>${trade(R, a, b)}`;
    });
    $('#say', app).innerHTML = advice(R);
  }
  /* Where the measures of post 7 helped this night and where they cost sensitivity. */
  function trade(R, a, b) {
    const on = k => R.hist.map((h, i) => h.act?.tech === k && a[i] !== null ? i : -1).filter(i => i >= 0), av = (l, I) => I.reduce((s, i) => s + l[i], 0) / I.length, out = [], cut = on('cut'), twin = on('twin');
    if (cut.length && av(b, cut) - av(a, cut) >= .1) out.push(`Проти підробленої деавтентифікації заходи поста 7 допомогли: ${U.pct(av(b, cut))} вікон замість ${U.pct(av(a, cut))}.`);
    if (twin.length && av(a, twin) - av(b, twin) >= .05) out.push(`Двійника модель із цими заходами помічає гірше, ${U.pct(av(b, twin))} замість ${U.pct(av(a, twin))}: частину бюджету тривог забрала друга модель, яка знає лише деавтентифікацію.`);
    return out.length ? `<p>${out.join(' ')}</p>` : '';
  }
  /* What the course wants the team to take away, tied to what happened this night. */
  function advice(R) {
    const out = [], low = R.out.filter(o => o.hit !== null && o.hit < .5), stop = { cut: 'Підроблену деавтентифікацію зупиняє обов’язковий PMF: після нього кадри без підпису просто відкидаються.', twin: 'Двійника треба закрити двічі, бо після першої заборони порушник міняє адресу. Якщо пароль уже ввели, його скидають, доки ним не скористалися.', clone: 'Прилад з адресою насоса видає лише радіовідбиток. Щойно він не збігся, насос відключають від мережі.' };
    for (const k of R.st.reached) out.push(stop[k]);
    if (low.length) out.push(`О ${low.map(o => o.clock).join(', ')} ваша модель пропустила більшість вікон. Порушник тоді діяв ${[...new Set(low.map(o => SM.MODE[o.act.mode]))].join(' і ')}. Перенавчання на щойно перевірених вікнах повертає помітність цієї атаки, але може послабити інші.`);
    out.push('Прилад з адресою насоса модель не помітить за жодного порога: її ознаки описують службові кадри точок доступу, а не передавач. Так само вона не бачить входу з украденим паролем. Тут допомагають скарга персоналу й інший вид доказу.');
    out.push('Модель скорочує час пошуку, але атаку зупиняють PMF, заборона, нові паролі й охорона. Кожен із цих заходів щось коштує лікарні, тому спершу потрібен доказ.');
    return out.map(t => `<p>${t}</p>`).join('');
  }

  const draw = app => { const s = state(); return over(s) ? finish(app) : duty(app); };
  /* After a reload, or with somebody else's code, the night is replayed turn by turn before it is shown. */
  const replayed = () => Kit.mem(Site.v, 'onshift', () => ({ y: 0 }));
  const page = app => { const s = state(); return !live(s) || !s.log.length && !s.pick.length ? intro(app) : resume(app); };
  const resume = app => {
    const s = state(), v = Site.v, on = replayed(); if (on.y) return draw(app);
    app.innerHTML = '<div class="wrap"><div id="wait" style="min-height:60vh"></div></div>'; const list = [() => SM.brought(v, s.cfg), ...s.log.map((_, i) => () => SM.run(v, s.cfg, s.log.slice(0, i + 1)))];
    U.busy($('#wait', app), 'Відновлюю зміну…', async say => { for (let i = 0; i < list.length; i++) { await say('', (i + .5) / list.length); list[i](); } }).then(() => { on.y = 1; if (Site.v === v && $('#wait', app)) draw(app); });
  };
  return { page, pack, lines, fits, ASK };
})();
