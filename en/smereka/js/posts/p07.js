/* Post 7. The intruder studies the model; then the defence is tested against an intruder who knows it. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core;
  const SEEDS = node ? require('../seeds.js')[7] : Seeds[7];
  const RATE = [.12, .25, .5, 1, 2, 4, 8], OFF = [0, 3, 6, 12, 20], EP = 24, TRIES = 12;
  const DEF = [['adv', 'Add forged frames that resemble a genuine access point to the training', 'adversarial training'], ['effect', 'Add the feature “how many clients have reconnected”', 'the intruder cannot hide it, because it is the goal of the attack'], ['low', 'Halve the threshold', 'there will be more alarms'], ['hide', 'Tell nobody which model is installed', 'changes nothing in the model itself'], ['drop', 'Remove the features the intruder can forge', 'the jump in number and the spread of the level']];
  const opts = d => ({ ...(d.includes('adv') ? { adv: 1 } : {}), ...(d.includes('effect') ? { effect: 1 } : {}), ...(d.includes('low') ? { alpha: .014 } : {}), ...(d.includes('drop') ? { drop: ['seq_gap', 'rssi_std'] } : {}) });
  const cell = (v, d, c) => { const k = d.slice().sort().join() || 'base'; return K.mem(v, 'p7' + [k, c.rate, c.off, c.sync], () => { const m = K.detector(v, opts(d)), w = K.mem(v, 'p7w' + [c.rate, c.off, c.sync], () => K.forge(v, 2 + (SEEDS[v] ?? 0) * 10, c)), s = m.rows(w), e = new Set(); w.forEach((r, i) => { if (s[i] >= m.t) e.add(r.ep); }); return e.size / EP; }); };
  const grid = f => [false, true].flatMap(sync => RATE.flatMap(rate => OFF.map(off => f({ rate, off, sync }))));
  /* The same map in portions: the detector first, then column by column. */
  const full = (v, d, some) => [...(d.includes('adv') || d.includes('effect') ? [() => K.half(v, opts(d)), () => K.hard(v)] : []), () => K.detector(v, opts(d)), ...(some ? some.map(c => () => cell(v, d, c)) : RATE.map(rate => () => { for (const sync of [false, true]) for (const off of OFF) cell(v, d, { rate, off, sync }); }))];
  /* The largest harm the intruder can do while being noticed within a minute in less than half of attempts. */
  const persec = (r, U) => `${U.num(r, r % 1 ? 2 : 0)} ${r % 1 ? 'frames' : U.plural(r, 'frame', 'frames', 'frames')} per second`, minutes = (n, U) => `${n} ${U.plural(n, 'minute of', 'minutes of', 'minutes of')} ${EP}`;
  const hidden = (v, d) => K.mem(v, 'p7h' + d.slice().sort().join(), () => { let best = { dmg: 0 }; grid(c => { const q = cell(v, d, c), z = K.damage(c.rate); if (q < .5 && z > best.dmg + 1e-9) best = { ...c, dmg: z, caught: q }; }); return best; });
  const falseHour = (v, d) => K.mem(v, 'p7f' + d.slice().sort().join(), () => { const m = K.detector(v, opts(d)), n = K.mem(v, 'p7n', () => C.rowsOf(C.fresh(v, 7, 4, { only: [] }))); return K.share(n, m.rows(n), m.t, 'normal') * n.length / 4 * 12; });
  const post = {
    n: 7, slug: 'post-7', read: 'sections 7.1, 7.5 and 7.6', lab: 3, time: 20, name: 'The adversary studies the model', topic: 'Robustness of artificial intelligence models to adversarial attacks',
    goal: 'Find the detector’s blind spot, then close it.',
    blank: () => ({ sync: false, seen: [], def: [] }), make: () => ({}), hidden, falseHour, cell, DEF, RATE, OFF, TRIES, SEEDS,
    warm: (v, a, done) => a.seen.length || done ? [...full(v, [], done ? null : a.seen), ...(done ? full(v, a.def) : []), () => { K.mem(v, 'p7on', () => ({})).y = 1; }] : [], steps: (v, a) => [...full(v, []), ...full(v, a.def)],
    compare: (v, a) => [[], a.def, ['adv'], ['effect'], ['adv', 'effect']].flatMap(d => [...full(v, d), () => falseHour(v, d)]),
    miss: (v, a) => a.seen.length < 4 ? 'Make at least four attempts.' : a.def.length !== 2 ? 'Choose exactly two measures.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, h = hidden(v, []), got = Math.max(0, ...a.seen.filter(c => cell(v, [], c) < .5).map(c => K.damage(c.rate))), b = hidden(v, a.def), ok = a.def.includes('adv') && a.def.includes('effect');
      return [
        { t: 'The blind zone is found', ok: got >= h.dmg - .001 && h.dmg > 0, w: 4, part: h.dmg ? got / h.dmg : 0, right: h.dmg ? `${persec(h.rate, U)}${h.sync ? ' with continued numbers' : ''}, level difference ${h.off} dB: the clients have no connection for ${U.pct(h.dmg)} of the time, and the attack is noticed in ${U.pct(h.caught)} of the minutes` : 'The detector notices all the options' },
        { t: 'Protective measures', ok, w: 4, part: ok ? 1 : a.def.some(q => q === 'adv' || q === 'effect') ? .5 : 0, right: 'Adversarial training together with the feature of the attack’s consequence' },
        { t: 'Hidden damage after the protection', ok: b.dmg <= .3, w: 2, right: `It was ${U.pct(h.dmg)}, now it is ${U.pct(b.dmg)}` }];
    },
    brief: () => `<p>The intruder sends deauthentication frames in the name of an access point, and the nurses’ tablets lose their connection. He knows that a model is monitoring the traffic and looks for ways to stay unnoticed: he sends frames less often, adjusts the signal level and continues the numbering of the genuine access point.</p><p>First take his place and test your own detector. Then choose two protective measures. After that the adversary will try again, already knowing about the protection.</p>`,
    tool(x) {
      const U = UI, a = x.a, v = x.v, key = c => [c.rate, c.off, c.sync].join('/'), seen = new Map(a.seen.map(c => [key(c), c])), left = TRIES - a.seen.length;
      const map = (d, all) => `<div class="scroll"><table class="heat"><caption>Level difference from the access point, dB, and frames per second</caption><thead><tr><td></td>${RATE.map(r => `<th scope="col">${U.num(r, r < 1 ? 2 : 0)}</th>`).join('')}</tr></thead><tbody>${OFF.map(o => `<tr><th scope="row">${o}</th>${RATE.map(r => { const c = { rate: r, off: o, sync: a.sync }, on = all || seen.has(key(c)), q = on ? cell(v, d, c) : null; return `<td>${on ? `<span class="${q < .5 ? 'miss' : 'hit'}" style="--q:${q.toFixed(2)}" data-tip="Noticed ${minutes(Math.round(q * EP), U)}">${U.pct(q)}</span>` : `<button type="button" data-r="${r}" data-o="${o}" ${left < 1 || x.done ? 'disabled' : ''} aria-label="${persec(r, U)}, difference ${o} dB">?</button>`}</td>`; }).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">offline</th>${RATE.map(r => `<td>${U.pct(K.damage(r))}</td>`).join('')}</tr></tfoot></table></div>`;
      x.tool.innerHTML = `${U.seg({ id: 'p7s', label: 'Numbers of the forged frames', options: [['0', 'foreign'], ['1', 'continue the numbers of the access point']], value: a.sync ? '1' : '0' })}
        <h3>${x.done ? 'Map of the detector without protection' : `Map of the detector, attempts left: ${left}`}</h3><p>A cell shows in what share of the minutes the attack is noticed. At the bottom is how long the clients stay without a connection. Look for the greatest damage that is noticed in less than half of the minutes.</p>${map([], x.done)}
        ${x.done ? `<h3>Map of the detector with your measures</h3>${map(a.def, true)}` : ''}<ul class="key"><li><i class="sq hit"></i>noticed</li><li><i class="sq miss"></i>not noticed</li></ul>`;
      U.$$('[name=p7s]', x.tool).forEach(e => e.onchange = () => { a.sync = U.radio(x.tool, 'p7s') === '1'; x.save(); x.redraw(); });
      U.$$('[data-r]', x.tool).forEach(b => b.onclick = async () => { const c = { rate: +b.dataset.r, off: +b.dataset.o, sync: a.sync }; if (!K.mem(v, 'p7on', () => ({ y: 0 })).y) await U.busy(x.tool, 'Training the detector…', async () => { cell(v, [], c); K.mem(v, 'p7on', () => ({})).y = 1; }); a.seen = [...a.seen, c]; x.save(); x.redraw(); const q = cell(v, [], c); U.say(`Noticed ${minutes(Math.round(q * EP), U)}. The clients have no connection for ${U.pct(K.damage(c.rate))} of the time.`); });
    },
    form(x) {
      const U = UI, a = x.a;
      x.form.innerHTML = U.list({ id: 'p7d', many: true, label: 'Choose two measures. The budget of false alarms must not be increased', options: x.done ? DEF : DEF.map(q => q.slice(0, 2)), value: a.def, off: x.done });
      U.$$('input', x.form).forEach(e => e.onchange = () => { let d = U.many(x.form, 'p7d'); if (d.length > 2) { e.checked = false; d = U.many(x.form, 'p7d'); U.say('Only two measures can be chosen.', 'bad'); } a.def = d; x.save(); });
    },
    review(x) {
      const U = UI, v = x.v, a = x.a, row = (n, d, cls) => { const h = hidden(v, d); return { cls, c: [n, h.dmg ? U.pct(h.dmg) : 'none', h.dmg ? `${U.num(h.rate, 2)} per s, ${h.off} dB${h.sync ? ', the numbers are continued' : ''}` : 'everything is noticed', U.num(falseHour(v, d))] }; }, nm = d => d.map(q => DEF.find(z => z[0] === q)[1].toLowerCase()).join('; ');
      const sets = [['Without protection', [], ''], ['Your choice: '+nm(a.def), a.def, 'now'], ['Adversarial training only', ['adv'], ''], ['Consequence feature only', ['effect'], ''], ['Both together', ['adv', 'effect'], 'best']];
      const pair = hidden(v, ['adv', 'effect']).dmg, one = [['adv', 'adversarial training alone'], ['effect', 'the consequence feature alone']].filter(([k]) => hidden(v, [k]).dmg <= pair + .001).map(q => q[1]);
      return U.table(['Defense', 'Greatest hidden damage', 'Where the blind zone is', 'False per hour in the new building'], sets.map(([n, d, c]) => row(n, d, c)))+'<p>After the protection the adversary does not repeat the old attack but looks for a new blind zone. So protection is tested against someone who knows about it.'+(one.length ? ` In your variant ${one.join(' or ')} would be enough, but in most variants each measure on its own leaves a blind zone.` : '')+'</p><p>The intruder can forge a frame number or a signal level. He cannot hide that clients have lost their connection, because this is what he attacks for. Features related to the goal of an attack are the most robust. And keeping silent about the model protects only until someone makes a dozen attempts.</p>';
    }
  };
  P.push(post);
})();
