/* The night shift page: twelve turns, four roles, one screen for the team. */
const Shift = (() => {
  'use strict';
  const U = UI, SM = ShiftModel, C = Core, $ = U.$, $$ = U.$$;
  const post = n => POSTS.find(p => p.n === n), DAY = { kind: 'HGB', alpha: .007, adv: false, effect: false };
  const state = () => Site.data.shift ||= { cfg: null, log: [], pick: [], role: 'all', ans: {}, shown: false, note: '', tries: 0 };
  const live = s => !!s.cfg, over = s => s.log.length >= SM.TURNS;
  const nb = t => t.replace(/SMEREKA-[A-Z]+/g, '<span class="nb">$&</span>');   // network names stay in one piece
  const word = n => `${n} ${U.plural(n, 'point', 'points', 'points')}`;
  const file = () => `AIWS_shift_v${String(Site.v).padStart(2, '0')}.json`;
  const MARK = { own: '<rect x="4" y="4" width="16" height="16" fill="var(--own)"/>', foe: '<path d="M12 1l11 11-11 11L1 12z" fill="var(--foe)"/>', unk: '<circle cx="12" cy="12" r="9" fill="var(--unk)"/>' };
  const mark = (k, t = { own: 'safe', foe: 'hostile', unk: 'not checked' }[k]) => `<svg class="sign" viewBox="0 0 24 24" ${t ? `role="img" aria-label="${t}"` : 'aria-hidden="true"'}>${MARK[k]}</svg>`;
  /* Every address looks alike until someone checks it, the unknown access point included. */
  const mac = ta => { const h = C.hash(Site.v, 77, ...[...ta].map(c => c.charCodeAt(0))); return '…\u2060' + [h & 255, h >> 8 & 255].map(z => z.toString(16).padStart(2, '0')).join(':'); };
  const who = e => `${e.ssid ? e.ssid : 'A device without a network name'}, address ${mac(e.alias)}`;
  const now = s => { const R = SM.run(Site.v, s.cfg, over(s) ? s.log : [...s.log, s.pick]), n = R.out[Math.min(SM.TURNS, s.log.length + 1) - 1]; return { R, n }; };

  /* The detector comes from posts 3 and 7; until they are done the usual one goes on duty. */
  function gear() {
    const d = Site.detectorOf(), a = d.from.model ? post(3).at(Site.v, d.kind, post(3).toT(Site.v, d.kind, d.pos)).fpr : DAY.alpha;
    return { kind: d.kind, alpha: Math.max(.0005, Math.min(.05, a)), adv: d.adv, effect: d.effect };
  }
  const gearText = d => [['Model', U.cap(ML.MNAME[d.kind]), d.from.model ? 'from module 3' : 'typical, module 3 is not completed yet'], ['Threshold', d.from.model ? 'yours, from module 3' : '0.7% of false alarms', d.from.model ? '' : 'typical'], ['Robustness to evasion', d.adv && d.effect ? 'adversarial training and the consequence feature' : d.adv ? 'adversarial training' : d.effect ? 'the feature of the attack’s consequence' : 'none', d.from.guard ? 'from module 7' : 'module 7 is not completed yet']];

  /* ---------- Before the shift ---------- */
  function intro(app) {
    const s = state(), d = Site.detectorOf(), begun = live(s), done = begun && over(s);
    app.innerHTML = `<section class="night first"><div class="wrap"><div><h1>Night shift</h1><p>From 23:00 to midnight you are in charge of the hospital’s wireless network. An intruder on the premises has three objectives. When you get in his way, he changes tactics.</p><p>Each turn covers five minutes of radio traffic and gives you four action points. The model shows only what it has detected. The rest is for you to check.</p><p class="acts"><button type="button" class="btn main" id="in">${done ? 'View the review' : begun ? 'Return to the shift, '+SM.clock(s.log.length + 1) : 'Start the shift'}</button></p></div>${Plan.night()}</div></section>
      <section class="band"><div class="wrap"><div class="cols"><div><h2>Your detector</h2><dl class="gear">${gearText(d).map(([a, b, c]) => `<dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ''}</dd>`).join('')}</dl>${d.from.model && d.from.guard ? '' : `<p>It’s worth doing ${[['module 3', 3, d.from.model], ['module 7', 7, d.from.guard]].filter(q => !q[2]).map(q => `<a href="#post-${q[1]}">${q[0]}</a>`).join(' and ')} first, so that your own model is on duty.</p>`}</div>
        <div><h2>The intruder’s objectives</h2><ul>${Object.values(SM.GOAL).map(t => `<li>${t}</li>`).join('')}</ul><p>The order is unknown. Stop him from reaching any of them, and make sure your own restrictions don’t harm the hospital.</p></div>
        <div><h2>How you score points</h2><dl class="gear sum"><dt>Intruder’s objectives blocked</dt><dd>40</dd><dt>Connection in the wards</dt><dd>20</dd><dt>Time to first evidence</dt><dd>20</dd><dt>No unjustified actions</dt><dd>10</dd><dt>Incident report</dt><dd>10</dd></dl></div></div>
        <h2 style="margin-top:44px">Who does what</h2><div class="cols four">${Object.entries(SM.ROLES).map(([k, t]) => `<div><h3>${t}</h3><ul>${[...(k === 'air' ? ['Inspect the frames behind an alarm'] : k === 'chief' ? ['Look into a staff complaint'] : []), ...Object.values(SM.ACT).filter(a => a.r === k).map(a => a.t)].map(t => `<li>${nb(t)}</li>`).join('')}</ul></div>`).join('')}</div>
        <div class="two" style="margin-top:34px"><div><h3>Solo</h3><p>Keep all the roles on the screen. The shift lasts about 25 minutes.</p></div><div><h3>Team</h3><p>Enter the decisions on one screen, ideally the shift leader’s. After each turn the leader sends the shift code; the others paste it and see the same state in their own roles. Everyone uses the same variant.</p>${codeBox()}</div></div></div></section>`;
    $('#in', app).onclick = async e => {
      if (!begun) { const b = e.currentTarget; b.disabled = true; b.textContent = 'Preparing the model for the shift…'; await U.pause(60); s.cfg = gear(); s.log = []; s.pick = []; s.ans = {}; s.shown = false; s.tries = (s.tries || 0) + 1; SM.run(Site.v, s.cfg, []); replayed().y = 1; Site.save(); }
      draw(app); scrollTo(0, 0);
    };
    wireCode(app);
  }
  const codeBox = own => `<div class="code">${own ? `<button type="button" id="cc">Copy the shift code</button>` : ''}<label class="fld" for="ci"><span>Paste the shift code</span><input id="ci" autocomplete="off" spellcheck="false" placeholder="code from the shift leader"></label><button type="button" id="cg">Open</button></div>`;
  function wireCode(app) {
    const s = state(), c = $('#cc', app); if (c) c.onclick = () => U.copy(SM.encode(Site.v, s.cfg, s.log));
    $('#cg', app).onclick = () => { const d = SM.decode($('#ci', app).value); if (!d) { U.say('The code is incomplete or damaged. Copy it once more.', 'bad'); return; } if (d.v !== Site.v) { U.say(`This is the code of variant ${d.v}. Change the variant number at the top.`, 'bad'); return; } const near = JSON.stringify(s.cfg) === JSON.stringify(d.cfg) && Math.abs(d.log.length - s.log.length) < 2; Object.assign(s, { cfg: d.cfg, log: d.log, pick: [], shown: false }); Site.save(); if (!near) replayed().y = 0; resume(app); U.say(over(s) ? 'A completed shift is open.' : `The shift is open at ${SM.clock(s.log.length + 1)}.`); };
  }

  /* ---------- On duty ---------- */
  const label = (x, n) => { const [op, a] = x.split(':'); if (op === 'chk') { const e = n.inc.find(q => q.ta === a); return 'Frames of the alarm: '+(e ? who(e) : a); } if (op === 'ask') { const e = n.call.find(q => q.id === a); return 'Complaint: '+(e ? e.text.replace(/\.$/, '') : a); } return SM.ACT[op].t; };
  const kindOf = r => r.bad ? 'foe' : r.weak ? 'unk' : 'own';
  function duty(app) {
    const s = state(), { R, n } = now(s), v = Site.v, left = n.left ?? SM.POINTS, role = s.role, see = k => role === 'all' || role === k, res = x => (n.res ?? []).find(q => q.x === x), D = n.det.d;
    const y = scrollY, fell = Math.round((R.out[n.t - 2]?.after ?? 100) - n.service);
    const button = (x, cost, text, tip) => `<button type="button" data-x="${U.esc(x)}" ${left < cost ? 'disabled' : ''} aria-label="${U.esc(text + (tip ? ': ' + tip : '') + ', ' + word(cost))}">${text}<small>${word(cost)}</small></button>`;
    const inc = (e, i) => { const q = res('chk:' + e.ta), why = see('model') ? SM.reason(v, s.cfg, n, e) : []; return `<li class="${q ? kindOf(q) : 'unk'}">${mark(q ? kindOf(q) : 'unk')}<div><b>${U.esc(who(e))}</b><p>${e.n} ${U.plural(e.n, 'window', 'windows', 'windows')} out of 60, the highest score is ${U.num(e.top, 2)}.${why.length ? ` The greatest influence came from ${why.length > 1 ? 'the features' : 'the feature'} ${why.map(t => `“${t}”`).join(' and ')}.` : ''}</p>${q ? `<p class="res">${nb(q.text)}</p><details><summary>Frames of the most suspicious window</summary>${U.frames(e.hot)}</details>` : ''}</div>${q || !see('air') ? '' : button('chk:' + e.ta, 1, 'Open the frames')}</li>`; };
    const call = e => { const q = res('ask:' + e.id); return `<li class="${q ? kindOf(q) : 'unk'}">${mark(q ? kindOf(q) : 'unk')}<div><p class="said">${e.text}</p>${q ? `<p class="res">${nb(q.text)}</p>` : ''}</div>${q || !see('chief') ? '' : button('ask:' + e.id, 1, 'Check')}</li>`; };
    const act = ([k, a]) => {
      const q = res(k), on = k === 'pmf' && n.on.pmf || k === 'notify' && n.on.notify, need = k === 'patrol' && !n.spot && !(n.res ?? []).some(z => z.x === 'find' && z.text.startsWith('Source')), base = a.proof ? R.st.proof[a.proof] ? `Justified: evidence obtained at ${SM.clock(R.st.proof[a.proof])}.` : 'Not justified yet.' : '';
      return `<li><div><b>${nb(a.t)}</b>${a.n || base || need ? `<small>${[a.n ? U.cap(a.n) + '.' : '', need ? 'Locate the transmitter first.' : '', base].filter(Boolean).join(' ')}</small>` : ''}${q ? `<p class="res">${mark(kindOf(q), '')}<span>${nb(q.text)}</span></p>` : ''}</div>${q ? '' : on ? '<em>in effect</em>' : need ? '' : button(k, a.c, 'Do it', a.t)}</li>`;
    };
    const group = k => `<section><h3>${SM.ROLES[k]}</h3>${k === 'radio' && (n.spot || (n.res ?? []).some(z => z.x === 'find' && z.text.startsWith('Source'))) ? `<div class="plan">${Plan.night(spotOf(n))}</div>` : ''}<ul class="todo">${Object.entries(SM.ACT).filter(([, a]) => a.r === k).map(act).join('')}</ul></section>`;
    const old = R.out.slice(0, s.log.length).filter(o => o.res?.length);
    app.innerHTML = `<h1 class="sr">Night shift, turn ${n.t}</h1><section class="watch" aria-label="State of the shift"><div class="wrap"><b class="clock">${n.clock}</b><div class="st"><span>Turn ${n.t} of ${SM.TURNS}</span><span>Connection<i> in the wards</i> <b>${U.num(n.service)}%</b>${fell ? `<i>, −${fell} this turn</i>` : ''}</span></div><div class="pt" role="img" aria-label="${word(left)} left">${Array.from({ length: SM.POINTS }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}<span>${word(left)}</span></div><button type="button" class="btn main" id="end">${n.t === SM.TURNS ? 'Hand over the shift' : 'End the turn'}</button></div></section>
      <div class="wrap"><div class="tabs" role="group" aria-label="Role on this screen">${[['all', 'All roles'], ...Object.entries(SM.ROLES)].map(([k, t]) => `<button type="button" data-role="${k}" aria-pressed="${role === k}">${t}</button>`).join('')}</div>
      ${R.st.dev <= 0 && n.t < SM.TURNS ? '<p class="says">The intruder has been detained. The airwaves are quiet from here on. <button type="button" id="early">Hand over the shift early</button></p>' : ''}<div class="duty"><div>${see('model') || see('air') ? `<section><h2>Model alarms</h2><p class="hint">${U.cap(ML.MNAME[s.cfg.kind])}${n.ver ? ', times retrained: '+n.ver : ''}${n.factor !== 1 ? ', alarm budget '+(n.factor > 1 ? 'increased by a factor of '+n.factor : 'reduced by a factor of '+(1 / n.factor)) : ''}. Windows checked: ${n.rows}.</p>${n.inc.length ? `<ul class="feed">${n.inc.map(inc).join('')}</ul>` : '<p class="none">The model noticed nothing in these five minutes. That doesn’t mean nothing happened.</p>'}</section>` : ''}
        ${see('chief') || role === 'radio' ? `<section><h2>Staff messages</h2>${n.call.length ? `<ul class="feed">${n.call.map(call).join('')}</ul>` : '<p class="none">Nobody called in these five minutes.</p>'}</section>` : ''}
        ${old.length ? `<section class="jr"><h2>Shift log</h2>${old.slice().reverse().map(o => `<div class="rec"><b>${o.clock}</b><ul>${o.res.map(q => `<li>${mark(kindOf(q), '')}<span>${nb(U.esc(label(q.x, o)) + '. ' + q.text)}</span></li>`).join('')}</ul></div>`).join('')}</section>` : ''}</div>
        <div>${Object.keys(SM.ROLES).filter(see).map(group).join('')}<details class="team"><summary>Shift code for the team</summary><p>Send the code to your colleagues after each turn. Whoever pastes it will see this same state.</p>${codeBox(true)}</details></div></div></div>`;
    $$('[data-role]', app).forEach(b => b.onclick = () => { s.role = b.dataset.role; Site.save(); duty(app); });
    $$('[data-x]', app).forEach(b => b.onclick = async () => { const x = b.dataset.x; if (x === 'learn') await U.busy($('.duty', app), 'Retraining the model on the verified windows…', async () => { s.pick = [...s.pick, x]; now(s); SM.run(v, s.cfg, [...s.log, s.pick, []]); }); else s.pick = [...s.pick, x]; Site.save(); duty(app); const q = now(s).n.res?.find(z => z.x === x); if (q) U.say(q.text, q.bad ? 'bad' : ''); });
    const early = $('#early', app); if (early) early.onclick = () => { s.log = [...s.log, s.pick]; while (s.log.length < SM.TURNS) s.log.push([]); s.pick = []; Site.save(); draw(app); scrollTo(0, 0); };
    $('#end', app).onclick = () => { s.log = [...s.log, s.pick]; s.pick = []; Site.save(); draw(app); scrollTo(0, 0); };
    wireCode(app); scrollTo(0, y);
  }
  const spotOf = n => n.spot ?? (n.res ?? []).filter(z => z.x === 'find' && z.text.startsWith('Source')).map(z => z.text.replace(/^(Джерело|Source) /, '').split('.')[0])[0];

  /* ---------- After the shift ---------- */
  const ASK = [{ k: 'first', t: 'Which of the intruder’s objectives did your evidence confirm first?', o: [...Object.entries(SM.GOAL), ['x', 'There is not enough evidence']] }, { k: 'got', t: 'How many objectives did he achieve?', o: [['0', 'none'], ['1', 'one'], ['2', 'two'], ['3', 'all three'], ['x', 'not enough evidence']] }, { k: 'blind', t: 'What would your model not notice at any threshold?', o: [['cut', 'forged deauthentication frames'], ['twin', 'an evil twin of an access point'], ['clone', 'a device with the address of a pump'], ['mimic', 'an evil twin that resembles the genuine access point']] }];
  /* The answers rest on the evidence of the team: what it confirmed first, and whether it could count every goal reached. Files of version 1 asked about the true order. */
  const early = R => { const P = Object.entries(R.st.proof), t = Math.min(...P.map(p => p[1])); return P.filter(p => p[1] === t).map(p => p[0]); };
  const fits = (R, k, x, version = 2) => k === 'blind' ? x === 'clone' : version < 2 ? x === (k === 'first' ? R.S.order[0] : String(R.st.reached.length)) : k === 'first' ? (early(R).length ? early(R).includes(x) : x === 'x') : x === String(R.st.reached.length) || x === 'x' && (!early(R).length || R.st.reached.some(g => !R.st.proof[g]));
  /* Interventions and checks of the night: an idle shift must not be described as a justified one. */
  const work = R => { const d = R.out.flatMap(o => o.res ?? []).map(q => q.x.split(':')[0]); return { steps: d.filter(k => ['pmf', 'block', 'pwd', 'swap', 'notify', 'patrol'].includes(k)).length, looks: d.filter(k => /^(chk|ask|find|rf-)/.test(k)).length }; };
  function lines(R) {
    const p = R.parts, w = R.st.unjust, { steps, looks } = work(R);
    return [[p.goal, 40, 'Intruder’s objectives blocked', R.st.reached.length ? `He achieved: ${R.st.reached.map(k => U.low(SM.GOAL[k])).join('; ')}` : 'No objective was achieved'], [p.service, 20, 'Connection in the wards', `At the end of the shift ${U.num(Math.max(0, R.st.service))}%`], [p.detect, 20, 'Time to first evidence', R.lag === null ? 'No evidence of the attack was collected' : R.lag === 0 ? 'The evidence was obtained in the same turn in which the attack started' : `The evidence was obtained ${R.lag} minutes after the attack started`], [p.care, 10, 'No unjustified actions', w ? `Actions taken: ${steps}, unjustified: ${w}` : steps ? `Actions taken: ${steps}, all of them justified` : looks ? `No actions were taken, checks made: ${looks}. Explain in the conclusion whether waiting was justified` : 'There were no actions and no checks. Explain in the conclusion why you waited'], [p.notify, 10, 'Incident report', R.st.notified === null ? 'Not submitted' : `Submitted at ${SM.clock(R.st.notified)}${p.notify < 10 ? ', late' : ''}`]];
  }
  const pack = () => { const s = state(), R = SM.run(Site.v, s.cfg, s.log); return { type: 'AIWS_shift', version: 2, variant: Site.v, title: 'Night shift', source: 'synthetic', saved: new Date().toISOString(), tries: s.tries, cfg: s.cfg, log: s.log, score: R.score, parts: R.parts, answers: s.ans, checks: ASK.map(q => ({ 'Check': q.t, 'Matched': fits(R, q.k, s.ans[q.k]) ? 'yes' : 'no' })), 'Conclusion': s.note }; };
  function finish(app) {
    const s = state(), v = Site.v, R = SM.run(v, s.cfg, s.log);
    if (!s.shown) {
      app.innerHTML = `<div class="wrap"><section class="head"><h1>The shift is handed over</h1><p>Another team takes over at 00:00. Before you look at what really happened, reconstruct the events from the log.</p></section><div class="duty"><div><section><h2>Shift log</h2>${R.out.filter(o => o.res?.length).map(o => `<div class="rec"><b>${o.clock}</b><ul>${o.res.map(q => `<li>${mark(kindOf(q), '')}<span>${nb(U.esc(label(q.x, o)) + '. ' + q.text)}</span></li>`).join('')}</ul></div>`).join('') || '<p class="none">You took no action during the shift.</p>'}</section></div><div id="qs">${ASK.map(q => U.list({ id: 'q-' + q.k, label: q.t, options: q.o, value: s.ans[q.k] })).join('')}<div class="fix"><button type="button" class="go" id="show">Show the review</button><p role="status"></p></div></div></div></div>`;
      $('#qs', app).onchange = () => { for (const q of ASK) s.ans[q.k] = U.radio(app, 'q-' + q.k); Site.save(); };
      $('#show', app).onclick = () => { if (ASK.some(q => !s.ans[q.k])) { $('.fix p', app).textContent = 'Answer all three questions.'; return; } s.shown = true; s.at = new Date().toISOString(); Site.save(); finish(app); scrollTo(0, 0); };
      return;
    }
    const ok = ASK.filter(q => fits(R, q.k, s.ans[q.k])).length, idle = !work(R).steps, tk = (a, b) => a === b ? 'own' : a ? 'unk' : 'foe';
    app.innerHTML = `<div class="wrap"><section class="head"><div class="crumbs"><a href="#start">Map of the range</a><span>Night shift, variant ${v}</span></div><h1>Review of the night shift</h1></section>
      <section class="review" style="margin-top:12px"><div class="score"><b>${R.score}</b><span>out of 100 points${s.tries > 1 ? `, attempt ${s.tries}` : ''}</span></div><ul class="checks">${lines(R).map(([a, b, t, w]) => `<li>${mark(tk(a, b), `${a} of ${b}`)}<strong>${t}</strong><span>${a} of ${b}</span><p>${w}.</p></li>`).join('')}</ul>
      <h2>How it all happened</h2><p>Order of objectives: ${R.S.order.map(k => U.low(SM.GOAL[k])).join('; ')}. Correct answers about the night: ${ok} of 3. ${early(R).length ? `Your evidence first confirmed this objective: ${early(R).map(k => U.low(SM.GOAL[k])).join('; ')}.` : 'You collected no evidence, so the honest answer about the intruder’s objectives is “not enough evidence”.'}</p>${U.table(['Time', 'Intruder', 'The model noticed', 'Your actions'], R.out.map(o => { const h = R.hist[o.t - 1], a = h.act; return { cls: a ? '' : 'calm', c: [o.clock, U.cap(h.note), !a ? '' : o.hit === null ? 'does not see this' : U.pct(o.hit)+' of the windows', nb((o.res ?? []).map(q => U.esc(label(q.x, o))).join('; ')) || 'none'] }; }), { cls: 'tl' })}
      <h2 style="margin-top:34px">The same night through the eyes of other models</h2><p>The share of attack windows noticed by each model with the same alarm budget. Empty cells are turns without an attack or with an attack that the features do not contain.</p><div id="cmp" class="working"></div><div id="say"></div>
      <section class="done"><h2>Conclusion of the team</h2><label for="note">Which decision changed the course of the night, where did the model help, and where could you not do without a person?</label>${idle ? '<p class="hint">No intervention was recorded. Explain whether waiting was justified and name the evidence you relied on.</p>' : ''}<textarea id="note" maxlength="3000">${U.esc(s.note)}</textarea><div class="acts"><button type="button" class="go" id="dl">Save the JSON for the report</button><button type="button" id="cp">Copy the JSON</button><button type="button" id="re">Run the shift once more</button></div><p class="hint">The file ${file()} contains your detector and all the decisions, so the instructor can reproduce the shift. There are no names in it.</p></section></section><div class="next"><a class="btn" href="#start">To the map of the range</a></div></div>`;
    const note = $('#note', app); note.oninput = () => { s.note = note.value; Site.save(); };
    $('#dl', app).onclick = () => U.save(file(), JSON.stringify(pack(), null, 1)); $('#cp', app).onclick = () => U.copy(JSON.stringify(pack(), null, 1));
    $('#re', app).onclick = () => { Site.data.shift = { ...s, cfg: null, log: [], pick: [], ans: {}, shown: false }; Site.save(); page(app); scrollTo(0, 0); };
    U.busy($('#cmp', app), 'Looking through the recording of the night with other models…', async () => {
      const c = s.cfg, A0 = { kind: c.kind, alpha: c.alpha, adv: false, effect: false }, A1 = { ...A0, adv: true, effect: true }, you = R.out.map(o => o.hit), a = SM.compare(v, R.hist, A0); await U.pause(); const b = SM.compare(v, R.hist, A1);
      const cell = (h, i) => h === null ? '<td></td>' : `<td><span class="${h < .5 ? 'miss' : 'hit'}" style="--q:${h.toFixed(2)}" data-tip="${SM.clock(i + 1)}: ${U.pct(h)} of the windows">${Math.round(100 * h)}</span></td>`, mean = l => { const q = l.filter(z => z !== null); return q.length ? U.pct(q.reduce((x, y) => x + y, 0) / q.length) : ''; };
      const box = $('#cmp', app); if (!box) return;
      box.innerHTML = `<div class="scroll"><table class="heat long"><thead><tr><td></td>${R.out.map(o => `<th scope="col">${o.clock.slice(3)}</th>`).join('')}<th scope="col">total</th></tr></thead><tbody>${[['Yours on the shift', you], ['Without the measures of module 7', a], ['With both measures', b]].map(([t, l]) => `<tr><th scope="row">${t}</th>${l.map(cell).join('')}<td><b>${mean(l)}</b></td></tr>`).join('')}</tbody></table></div><ul class="key"><li><i class="sq hit"></i>most of the windows noticed</li><li><i class="sq miss"></i>less than half noticed</li></ul>${trade(R, a, b)}`;
    });
    $('#say', app).innerHTML = advice(R);
  }
  /* Where the measures of post 7 helped this night and where they cost sensitivity. */
  function trade(R, a, b) {
    const on = k => R.hist.map((h, i) => h.act?.tech === k && a[i] !== null ? i : -1).filter(i => i >= 0), av = (l, I) => I.reduce((s, i) => s + l[i], 0) / I.length, out = [], cut = on('cut'), twin = on('twin');
    if (cut.length && av(b, cut) - av(a, cut) >= .1) out.push(`The measures of module 7 helped against forged deauthentication: ${U.pct(av(b, cut))} windows instead of ${U.pct(av(a, cut))}.`);
    if (twin.length && av(a, twin) - av(b, twin) >= .05) out.push(`The model with these measures notices an evil twin worse, ${U.pct(av(b, twin))} instead of ${U.pct(av(a, twin))}: part of the alarm budget went to the second model, which knows only deauthentication.`);
    return out.length ? `<p>${out.join(' ')}</p>` : '';
  }
  /* What the course wants the team to take away, tied to what happened this night. */
  function advice(R) {
    const out = [], low = R.out.filter(o => o.hit !== null && o.hit < .5), stop = { cut: 'Mandatory PMF stops forged deauthentication: unsigned frames are simply discarded.', twin: 'An evil twin has to be blocked twice, because after the first block the intruder changes the address. If a password has already been entered, reset it before anyone uses it.', clone: 'Only the radio fingerprint gives away a device that uses a pump’s address. As soon as the fingerprint does not match, disconnect the pump from the network.' };
    for (const k of R.st.reached) out.push(stop[k]);
    if (low.length) out.push(`At ${low.map(o => o.clock).join(', ')} your model missed most of the windows. The intruder was acting ${[...new Set(low.map(o => SM.MODE[o.act.mode]))].join(' and ')} at that time. Retraining on freshly verified windows makes this attack visible again but may weaken the detection of others.`);
    out.push('The model will not notice a device with the address of a pump at any threshold: its features describe the management frames of access points, not the transmitter. In the same way it does not see a login with a stolen password. What helps here is a complaint from the staff and another kind of evidence.');
    out.push('The model speeds up the search, but it takes PMF, blocking, new passwords and security staff to stop the attack. Each of these costs the hospital something, so get the evidence first.');
    return out.map(t => `<p>${t}</p>`).join('');
  }

  const draw = app => { const s = state(); return over(s) ? finish(app) : duty(app); };
  /* After a reload, or with somebody else's code, the night is replayed turn by turn before it is shown. */
  const replayed = () => Kit.mem(Site.v, 'onshift', () => ({ y: 0 }));
  const page = app => { const s = state(); return !live(s) || !s.log.length && !s.pick.length ? intro(app) : resume(app); };
  const resume = app => {
    const s = state(), v = Site.v, on = replayed(); if (on.y) return draw(app);
    app.innerHTML = '<div class="wrap"><div id="wait" style="min-height:60vh"></div></div>'; const list = [() => SM.brought(v, s.cfg), ...s.log.map((_, i) => () => SM.run(v, s.cfg, s.log.slice(0, i + 1)))];
    U.busy($('#wait', app), 'Restoring the shift…', async say => { for (let i = 0; i < list.length; i++) { await say('', (i + .5) / list.length); list[i](); } }).then(() => { on.y = 1; if (Site.v === v && $('#wait', app)) draw(app); });
  };
  return { page, pack, lines, fits, ASK };
})();
