/* The night shift: twelve five-minute turns against an intruder who changes tactics.
   The whole run is a function of the variant, the detector the team brought and the list of decisions. */
const ShiftModel = (() => {
  'use strict';
  const node = typeof module !== 'undefined', K = node ? require('./kit.js').Kit : Kit, C = node ? require('./core.js') : Core, M = node ? require('./ml.js') : ML;
  const TURNS = 12, POINTS = 4, F = C.BASE;
  const clock = t => { const m = 23 * 60 + (t - 1) * 5; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const ROLES = { model: 'Аналітик моделі', air: 'Оператор ефіру', radio: 'Радіопост', chief: 'Керівник зміни' };
  const GOAL = { cut: 'Лишити насоси без зв’язку', twin: 'Отримати паролі персоналу', clone: 'Підставити свій прилад замість насоса' };
  const TECH = { cut: 'підроблені кадри деавтентифікації', twin: 'двійник точки доступу', clone: 'прилад з адресою насоса', login: 'вхід із викраденим паролем' };
  const MODE = { loud: 'відкрито', quiet: 'обережно', mimic: 'під виглядом справжньої точки' };
  /* proof: which evidence justifies the measure */
  const ACT = {
    down: { r: 'model', c: 1, t: 'Удвічі збільшити бюджет тривог', n: 'модель помічатиме більше, зокрема й зайвого' }, up: { r: 'model', c: 1, t: 'Удвічі зменшити бюджет тривог', n: 'тривог стане менше' },
    learn: { r: 'model', c: 2, t: 'Перенавчити модель на перевірених вікнах', n: 'потрібна хоча б одна підтверджена атака' },
    'rf-iot': { r: 'air', c: 1, t: 'Звірити радіовідбиток точки SMEREKA-IOT' }, 'rf-med': { r: 'air', c: 1, t: 'Звірити радіовідбитки точок SMEREKA-MED' }, 'rf-pump': { r: 'air', c: 1, t: 'Звірити радіовідбитки насосів' },
    find: { r: 'radio', c: 1, t: 'Запеленгувати стороннє джерело' }, patrol: { r: 'radio', c: 2, t: 'Надіслати охорону до знайденого місця' },
    pmf: { r: 'chief', c: 1, once: 1, proof: 'cut', t: 'Зробити PMF обов’язковим у SMEREKA-IOT', n: 'два старі насоси втратять зв’язок' }, block: { r: 'chief', c: 1, proof: 'twin', t: 'Заборонити планшетам незнайому точку SMEREKA-MED' },
    pwd: { r: 'chief', c: 1, proof: 'twin', t: 'Скинути паролі, введені за останню годину' }, swap: { r: 'chief', c: 1, proof: 'clone', t: 'Відключити підозрілий насос від мережі' }, notify: { r: 'chief', c: 1, once: 1, t: 'Повідомити про інцидент за процедурою' }
  };
  const SPOT = ['на стоянці', 'біля входу до приймального відділення', 'у сквері за лабораторією', 'у коридорі першого поверху хірургії'];
  const setup = v => { const r = C.rng(v, 1101); return { order: r.mix(['cut', 'twin', 'clone']), begin: r.int(2, 3), start: r.pick(['loud', 'quiet']), spots: r.mix(SPOT), pump: r.int(1, 6), ward: r.int(2, 9) }; };
  const NEXT = { loud: 'quiet', quiet: 'mimic', mimic: 'mimic' };

  /* Five minutes of the air with what the intruder does now. */
  const air = (v, t, act) => K.mem(v, 'air' + [t, act?.tech, act?.mode, act?.no].join(), () => {
    const q = C.rng(v, 1102, t), plan = [], w = [v, 9500];
    if (act?.tech === 'cut') plan.push({ type: 'deauth', at: 0, len: 60, ap: -1, targets: 1, ...{ loud: { rate: 6, rssi: q.uni(-50, -44) }, quiet: { rate: .8, rssi: q.uni(-58, -50) }, mimic: { rate: .5, match: true, off: q.uni(-1.5, 1.5), sync: true } }[act.mode] });
    if (act?.tech === 'twin') plan.push({ type: 'evil_twin', at: 0, len: 60, net: 0, ...{ loud: { open: true, vendor: 13, rssi: q.uni(-48, -43), presp: 8 }, quiet: { open: false, vendor: 9, rssi: q.uni(-58, -52), presp: 4 }, mimic: { open: false, vendor: 5, rssi: q.uni(-68, -62), presp: 2 } }[act.mode] });
    const s = C.session([v, 9500, t], { id: 400 + t, place: 6, world: w, plan: plan.map(p => p.type === 'deauth' ? { ...p, ap: iot(v) } : p), clients: 8, cart: .25 });
    return s.rows.map((r, i) => ({ ...r, i, t }));
  });
  /* Index of the access point that serves the pumps. */
  const iot = v => K.mem(v, 'iot', () => C.session([v, 9500, 0], { id: 0, place: 6, world: [v, 9500], wins: 1, clients: 8 }).aps.findIndex(a => a.ssid === C.SSIDS[1]));
  const brought = (v, cfg) => K.detector(v, { kind: cfg.kind, alpha: cfg.alpha, ...(cfg.adv ? { adv: 1 } : {}), ...(cfg.effect ? { effect: 1 } : {}) });
  /* Learning again: confirmed windows count three times, the threshold comes from a quiet recording of this building. */
  function relearn(v, d, ex, alpha) {
    const one = (m, al) => { const rows = [...m.train, ...ex, ...ex, ...ex], q = M.fit(m.kind, rows, m.feats, [v, 7]); q.train = rows; q.kind = m.kind; q.t = Math.max(.05, Math.min(.9, M.threshold(q.rows(air(v, 0, null)), al))); return q; };
    if (!d.pair) return one(d, alpha);
    const [A, B] = d.pair; return K.pair(one(A, alpha * .65), one(B, alpha * .35), alpha, [...d.train, ...ex]);
  }
  const bg = (v, d, id) => K.mem(v, 'sbg' + id, () => d.train.filter((_, i) => i % 97 === 0).map(d.sc.one));
  const avg = (fr, st) => { const q = fr.filter(f => f.st === st && !Number.isNaN(f.rssi)); return q.length ? q.reduce((s, f) => s + f.rssi, 0) / q.length : NaN; };
  const nm = x => String(Math.round(x)).replace('-', '−');

  /* What a person sees after opening the frames of the incident. */
  function truth(rows) {
    const r = rows.find(x => C.isAttack(x.y)) ?? rows[0], fr = rows.flatMap(x => C.framesAgain(x)), id = r.ta;
    if (r.y === 'deauth') { const a = avg(fr.filter(f => f.reason === 7), 12), b = avg(fr, 8); return { hostile: 'cut', text: `Кадри деавтентифікації з кодом 7 від імені ${id}. Їхній рівень ${nm(a)} дБм, а маяків цієї точки ${nm(b)} дБм.${Math.abs(a - b) < 4 ? ' Рівні майже однакові, але точка таких кадрів не надсилала: у її журналі їх немає.' : ''}` }; }
    if (r.y === 'evil_twin') return { hostile: 'twin', text: `Точка з назвою SMEREKA-MED${r.open_net ? ' без пароля' : ''}. Її адреси немає в реєстрі, вона з’явилася ${r.age_win < 60 ? 'щойно' : 'нещодавно'}.` };
    if (id.startsWith('HS-')) return { text: `Точка доступу на телефоні, назва «${r.ssid}». Мереж лікарні не стосується.` };
    if (id === 'CART') return { text: 'Візок із мобільною точкою лікарні. Адреса є в реєстрі.' };
    if (id.startsWith('BUS')) return { text: `Мережа «${r.ssid}» проїхала повз лікарню.` };
    if (r.tx?.reboot) return { text: `${id} перезавантажилася: номери кадрів почалися спочатку, клієнти під’єдналися знову.` };
    if (r.n_deauth) return { text: `${id} від’єднала клієнта, який довго мовчав. Код 4, рівень кадрів такий самий, як у маяків.` };
    if (id.startsWith('AP-')) return { text: `${id} працює справно. Рівень сигналу стрибнув, бо хтось пройшов між точкою і сенсором.` };
    return { text: 'Телефон відвідувача шукає знайомі мережі. Нічого ворожого.' };
  }
  const NOISE = ['Принтер у приймальному відділенні не друкує.', 'У підвалі немає зв’язку, як і минулого тижня.', 'Відвідувач не може під’єднатися до гостьової мережі.', 'Монітор у коридорі просить оновлення.', 'Планшет розрядився і вимкнувся.'];

  function run(v, cfg, log) {
    const S = setup(v), out = [], st = { queue: S.order.slice(1), again: {}, tech: S.order[0], mode: S.start, prog: 0, wait: S.begin, dev: 2, no: 0, reached: [], left: false, creds: false, blocks: 0, pmf: false, block: 0, swap: 0, service: 100, spot: null, proof: {}, firstBad: null, firstProof: null, notified: null, unjust: 0, factor: 1, extra: [], ver: 0, seen: {} };
    const hist = [];
    for (let t = 1; t <= TURNS; t++) {
      /* the intruder */
      let act = null, note = '';
      /* A goal that was stopped is tried again later, better disguised; PMF closes the first one for good. */
      const drop = why => {
        note = why; const k = st.tech; st.again[k] = (st.again[k] || 0) + 1; if (k !== 'cut' && !st.reached.includes(k) && st.again[k] < 3) st.queue.push(k);
        st.prog = 0; st.creds = false; st.blocks = 0; if (!st.queue.length) { st.left = true; return; }
        st.tech = st.queue.shift(); st.mode = st.again[st.tech] ? 'mimic' : st.mode === 'loud' ? 'quiet' : st.mode; st.wait = t + 1;
      };
      if (!st.left && t >= st.wait) {
        if (st.tech === 'cut' && st.pmf) drop('кадри більше не діють через PMF, змінює мету');
        else if (st.tech === 'clone' && st.swap >= t - 1 && st.swap) drop('прилад відключили, змінює мету');
        else if (st.tech === 'twin' && st.block === t - 1 && st.block) { st.blocks++; if (st.blocks >= 2) drop('двійника знову закрили, змінює мету'); else { st.no++; st.mode = NEXT[st.mode]; note = 'міняє адресу двійника'; } }
        if (!st.left && t >= st.wait) {
          const go = st.tech === 'twin' && st.creds ? 'login' : st.tech;
          act = { tech: go, mode: st.mode, no: st.no }; if (st.firstBad === null) st.firstBad = t;
          st.prog += go === 'cut' ? { loud: 1, quiet: .88, mimic: .74 }[st.mode] : go === 'twin' ? { loud: 1, quiet: .85, mimic: .7 }[st.mode] : 1;
          note = (note ? note + '; ' : '') + TECH[go] + (go === 'login' || go === 'clone' ? '' : ', ' + MODE[st.mode]);
          if (go === 'twin' && st.prog >= 2.4) { st.creds = true; st.prog = 0; note += ': пароль отримано'; }
          else if (go === 'login' && st.prog >= 2 || go === 'cut' && st.prog >= 2.6 || go === 'clone' && st.prog >= 3) { st.reached.push(st.tech); drop(note + ': мети досягнуто'); }
          else if (t % 4 === 0 && st.mode !== 'mimic' && go !== 'login') st.mode = NEXT[st.mode];
        }
      }
      if (act?.tech === 'cut') st.service -= { loud: 4, quiet: 3, mimic: 2 }[act.mode];
      if (st.pmf) st.service -= 1;
      hist.push({ t, act, note: note || (st.dev <= 0 ? 'порушника затримано' : st.left ? 'пішов' : 'придивляється') });
      /* the detector looks at the same five minutes */
      const q = C.rng(v, 1103, t), D = st.det ?? (st.det = { d: brought(v, cfg), id: 'a' }), rows = air(v, t, act && act.tech !== 'login' && act.tech !== 'clone' ? act : null), sc = K.mem(v, 'ssc' + [t, act?.tech, act?.mode, act?.no, D.id, JSON.stringify(cfg)].join(), () => D.d.rows(rows)), base = sc.filter((_, i) => rows[i].y === 'normal'), thr = st.factor === 1 && !D.cut ? D.d.t : D.cut ?? D.d.t, T = st.factor === 1 ? thr : K.mem(v, 'sth' + [D.id, st.factor, JSON.stringify(cfg)].join(), () => { const z = K.mem(v, 'scal' + D.id + JSON.stringify(cfg), () => D.d.rows(air(v, 0, null))); return M.threshold(z, Math.min(.05, cfg.alpha * st.factor)); });
      const by = new Map(); rows.forEach((r, i) => { if (sc[i] >= T) { if (!by.has(r.ta)) by.set(r.ta, []); by.get(r.ta).push({ r, s: sc[i] }); } });
      const inc = [...by].map(([ta, l]) => ({ id: t + '.' + ta, t, ta, alias: ta === 'TWIN' ? ta + act.no : /^(BUS|RND|HS|FK)/.test(ta) ? ta + '.' + t : ta, ssid: l[0].r.ssid, n: l.length, top: Math.max(...l.map(z => z.s)), rows: l.map(z => z.r), hot: l.sort((a, b) => b.s - a.s)[0].r })).sort((a, b) => b.n * b.top - a.n * a.top).slice(0, 5);
      const bad = rows.filter(r => C.isAttack(r.y)), hit = bad.length ? rows.filter((r, i) => C.isAttack(r.y) && sc[i] >= T).length / bad.length : null;
      /* complaints do not depend on the model */
      const call = [];
      if (act?.tech === 'cut' && q.chance(.8)) call.push({ id: t + 'c', bad: 'cut', text: `Палата ${S.ward}: насоси кілька разів показали «немає зв’язку».`, more: 'Оператор переглянув ефір біля палати: точку SMEREKA-IOT хтось підробляє, клієнтів від’єднують кадрами з кодом 7.' });
      if (act?.tech === 'twin' && q.chance(.45)) call.push({ id: t + 't', bad: 'twin', text: 'Лікарка ввела пароль на планшеті, але сторінка входу відкрилася знову.', more: 'Планшет був під’єднаний до точки SMEREKA-MED, якої немає в реєстрі.' });
      if (act?.tech === 'clone' && q.chance(.75)) call.push({ id: t + 'p', bad: 'clone', text: `Насос ${S.pump} на посту показує не ту швидкість, що на екрані.`, more: `З адресою насоса ${S.pump} працюють два передавачі. Радіовідбиток одного з них не збігається з еталоном.` });
      if (act?.tech === 'login') call.push({ id: t + 'l', bad: 'twin', text: 'Обліковий запис лікарки відкрито на незнайомому пристрої.', more: 'Вхід виконано паролем, який уводили через чужу точку доступу.' });
      if (q.chance(call.length ? .25 : .5)) { const z = q.pick(NOISE); call.push({ id: t + 'n', text: z, more: 'Звичайна несправність, ознак атаки немає.' }); }
      const d = log[t - 1], now = { t, clock: clock(t), act, inc, call: q.mix(call), T, hit, service: Math.max(0, st.service), proof: { ...st.proof }, spot: st.spot, on: { pmf: st.pmf, notify: st.notified !== null }, factor: st.factor, ver: st.ver, det: D, rows: rows.length };
      out.push(now); if (d === undefined) break;
      /* decisions of the team */
      let left = POINTS; const res = []; now.res = res;
      const prove = k => { st.proof[k] = st.proof[k] ?? t; if (st.firstProof === null) st.firstProof = t; };
      for (const x of d) {
        const [op, arg] = x.split(':');
        if (op === 'chk') { const e = inc.find(z => z.ta === arg); if (!e || left < 1) continue; left--; const z = truth(e.rows); if (z.hostile) prove(z.hostile); st.extra.push(...e.rows); res.push({ x, text: z.text, bad: !!z.hostile }); continue; }
        if (op === 'ask') { const e = now.call.find(z => z.id === arg); if (!e || left < 1) continue; left--; if (e.bad) { prove(e.bad); if (act && act.tech !== 'login') st.extra.push(...rows.filter(r => C.isAttack(r.y))); } res.push({ x, text: e.more, bad: !!e.bad }); continue; }
        const A = ACT[op]; if (!A || left < A.c || op === 'pmf' && st.pmf || op === 'notify' && st.notified !== null || op === 'patrol' && !st.spot) continue; left -= A.c;
        const just = !A.proof || !!st.proof[A.proof]; let text = '';
        if (op === 'up' || op === 'down') { st.factor = Math.max(.25, Math.min(8, st.factor * (op === 'down' ? 2 : .5))); text = `Із наступного ходу бюджет ${st.factor >= 1 ? '×' + st.factor : '÷' + 1 / st.factor} від початкового.`; }
        if (op === 'learn') { if (!st.extra.some(r => C.isAttack(r.y))) { text = 'Немає жодного підтвердженого вікна атаки, навчати нема на чому.'; } else { st.ver++; const ex = st.extra.slice(), id = 'b' + st.ver + C.hash(...ex.map(r => r.t * 10000 + r.i)); st.det = K.mem(v, 'slearn' + id + JSON.stringify(cfg), () => { const d = relearn(v, D.d, ex, cfg.alpha); return { d, id, cut: d.t }; }); text = `Модель перенавчено на ${ex.length} перевірених вікнах. Працює з наступного ходу.`; } }
        if (op.startsWith('rf-')) { const k = { 'rf-iot': 'cut', 'rf-med': 'twin', 'rf-pump': 'clone' }[op], on = act?.tech === k; if (on) prove(k); res.push({ x, bad: on, text: on ? { cut: 'Від імені SMEREKA-IOT передають два різні пристрої.', twin: 'Одна з точок SMEREKA-MED має невідомий відбиток.', clone: `Відбиток насоса ${S.pump} не збігається з еталоном.` }[k] : 'Усі відбитки збігаються з еталоном.' }); continue; }
        if (op === 'find') { const on = act && act.tech !== 'login' && (act.mode !== 'mimic' || q.chance(.75)); st.spot = on ? S.spots[2 - st.dev] : null; text = on ? `Джерело ${st.spot}. Охорона має орієнтир.` : 'Стороннього джерела зараз не чути.'; }
        if (op === 'patrol') { st.spot = null; st.dev--; st.prog = 0; st.creds = false; if (st.dev <= 0) { st.left = true; text = 'Охорона вилучила другий пристрій. Порушника затримано.'; } else { st.wait = t + 3; st.mode = NEXT[st.mode]; text = 'Охорона вилучила пристрій. Порушник утік.'; } }
        if (op === 'pmf') { st.pmf = true; st.service -= just ? 4 : 10; text = just ? 'PMF увімкнено, два старі насоси перевели на кабель.' : 'PMF увімкнено без підтверджених підстав. Два старі насоси лишилися без зв’язку.'; }
        if (op === 'block') { const on = act?.tech === 'twin'; if (on) st.block = t; else st.service -= just ? 2 : 8; text = on ? 'Планшети більше не під’єднуються до цієї точки.' : 'Чужої точки зараз немає. Заборона зачепила візок із мобільною точкою.'; if (!on) st.unjust++; }
        if (op === 'pwd') { if (st.creds) { st.creds = false; st.prog = 0; st.mode = NEXT[st.mode]; text = 'Паролі змінено. Викрадений пароль більше не діє.'; } else { st.service -= just ? 2 : 6; text = 'Персонал отримав нові паролі. Викрадених серед них не було.'; } }
        if (op === 'swap') { const on = act?.tech === 'clone'; if (on) st.swap = t; else { st.service -= 8; st.unjust++; } text = on ? `Насос ${S.pump} відключено від мережі, швидкість вводять вручну.` : 'Відключили справний насос. Медсестрам довелося перейти на ручний контроль.'; }
        if (op === 'notify') { if (Object.keys(st.proof).length) { st.notified = t; text = 'Інцидент зареєстровано, докази додано.'; } else { st.service -= 4; st.unjust++; text = 'Повідомлення повернули: немає жодного підтвердженого доказу.'; } }
        if (!just && op !== 'block' && op !== 'swap') st.unjust++;
        res.push({ x, text, bad: false, weak: !just });
      }
      now.left = left; now.after = Math.max(0, st.service);
    }
    const over = log.length >= TURNS, serv = Math.max(0, st.service), lag = st.firstBad === null ? 0 : st.firstProof === null ? null : (st.firstProof - st.firstBad) * 5;
    const parts = { goal: Math.max(0, 40 - 20 * st.reached.length), service: Math.round(serv / 5), detect: lag === null ? 0 : Math.max(0, 20 - lag), care: Math.max(0, 10 - 3 * st.unjust), notify: st.notified === null ? 0 : st.notified - (st.firstProof ?? 0) <= 2 ? 10 : 6 };
    return { S, out, hist, st, over, lag, parts, score: Object.values(parts).reduce((a, b) => a + b, 0), turn: Math.min(TURNS, log.length + 1) };
  }
  /* The same night seen by another detector: share of hostile windows noticed on every turn. */
  const compare = (v, hist, cfg) => { const d = brought(v, cfg); return hist.map(h => { if (!h.act || h.act.tech === 'login' || h.act.tech === 'clone') return null; const rows = air(v, h.t, h.act), bad = rows.filter(r => C.isAttack(r.y)); return bad.length ? bad.filter(r => d.row(r) >= d.t).length / bad.length : null; }); };
  /* Two features that raised the score of the brightest window most, by sampled Shapley values. */
  const reason = (v, cfg, now, e) => K.mem(v, 'why' + [e.id, now.det.id, JSON.stringify(cfg)].join(), () => { const d = now.det.d, z = M.shapley(d.m.one, d.sc.one(e.hot), bg(v, d, now.det.id + JSON.stringify(cfg)), C.rng(v, 1104, C.hash(...[...e.id].map(c => c.charCodeAt(0)))), 40).phi; return d.feats.map((f, j) => [f, z[j]]).sort((a, b) => b[1] - a[1]).slice(0, 2).filter(q => q[1] > .02).map(q => C.FNAME[q[0]]); });
  const encode = (v, cfg, log) => { const s = JSON.stringify([1, v, cfg.kind, +cfg.alpha.toFixed(5), cfg.adv ? 1 : 0, cfg.effect ? 1 : 0, log]), b = new TextEncoder().encode(s); let t = ''; for (const c of b) t += String.fromCharCode(c); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const decode = s => { try { const t = atob(String(s).trim().replace(/-/g, '+').replace(/_/g, '/')), a = JSON.parse(new TextDecoder().decode(Uint8Array.from(t, c => c.charCodeAt(0)))); if (a[0] !== 1 || !(a[1] >= 1 && a[1] <= 99) || !M.TRAIN[a[2]] || !(a[3] > 0 && a[3] < .2) || !Array.isArray(a[6]) || a[6].length > TURNS) return null; return { v: a[1], cfg: { kind: a[2], alpha: a[3], adv: !!a[4], effect: !!a[5] }, log: a[6].map(d => (Array.isArray(d) ? d : []).filter(x => typeof x === 'string' && x.length < 40).slice(0, 8)) }; } catch { return null; } };
  return { TURNS, POINTS, ROLES, GOAL, TECH, MODE, ACT, clock, run, compare, reason, encode, decode, brought, setup };
})();
if (typeof module !== 'undefined') module.exports = ShiftModel;
