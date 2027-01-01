/* Post 2. Leakage: identifiers, absolute signal level and the way of splitting the data. */
(() => {
  const node = typeof module !== 'undefined', { Kit: K, POSTS: P } = node ? require('../kit.js') : { Kit, POSTS }, C = node ? require('../core.js') : Core, M = node ? require('../ml.js') : ML;
  const ALL = [...C.FEATURES, ...C.LEAKS], ALPHA = .01, SEEDS = node ? require('../seeds.js')[2] : Seeds[2];
  const NOTE = { n_frames: 'how many frames the sensor heard', n_beacon: 'an access point sends about 49 per window', n_deauth: 'frames that disconnect a client', n_probe: 'a client looks for known networks', rssi_mean: 'depends on the distance to the sensor', rssi_std: 'grows when two devices transmit from one address', rssi_missing: 'the receiver did not record the level', seq_gap: 'the largest gap between adjacent numbers', open_net: 'the beacon has no sign of encryption', n_dst: 'to several devices or to all at once', bssid_same_ssid: 'how many addresses announce the same name', age_win: 'how long the sensor has known this transmitter', win: 'which five-second window it is from the start of the recording', vendor: 'by the first bytes of the MAC address', session: 'which session it is in order' };
  const SPLIT = [['rnd', 'Randomly', 'windows of one session get into both training and testing'], ['ses', 'By session', 'a whole recording session is either for training or for testing'], ['plc', 'By building', 'we test on a building the model has not seen']];
  const WHY = [['desk', 'The intruder always worked at the same desk, so the model memorized the signal level from that place'], ['noise', 'The signal level is measured inaccurately, so the feature contains only noise'], ['few', 'The signal level was not recorded for all the frames']];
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
    const i = r.int(2, 4), j = r.int(6, 8); f[i] = { ...f[i], rssi: r.pick([0, 127]), bad: 'an unreliable level' }; f.splice(j, 0, { ...f[j - 1], bad: 'a duplicate of the previous frame' }); const k = r.pick([1, 5, 9].filter(q => !f[q].bad)); f[k] = { ...f[k], t: f[k].t - 3600, bad: 'a time from the previous hour' };
    return { row, f };
  });
  const post = {
    n: 2, slug: 'post-2', read: 'sections 2.4, 2.6 and 2.7', lab: 1, time: 20, name: 'What the model really learned', topic: 'Data and features for the intelligent analysis of a wireless environment',
    goal: 'Prepare the data so that the test score holds up in a new building.',
    blank: () => ({ f: ALL.slice(), s: 'rnd', log: [], bad: [], why: '' }), make: v => ({ audit: audit(v) }), paper, real, ALL, SEEDS,
    warm: (v, a) => a.log.map(q => () => paper(v, q.f, q.s)), steps: (v, a) => [() => paper(v, a.f, a.s), () => real(v, a.f, a.s)], compare: v => [[ALL, 'rnd'], [ALL, 'plc'], [C.FEATURES, 'plc'], [C.BASE, 'plc']].flatMap(([f, s]) => [() => paper(v, f, s), () => real(v, f, s)]),
    miss: (v, a) => !a.bad.length ? 'Mark the corrupted rows of the recording.' : !a.log.length ? 'Evaluate at least one set of features.' : a.f.length < 3 ? 'Keep at least three features.' : !a.why ? 'Explain why the signal level does harm in another building.' : '',
    judge(v, a) {
      const U = node ? require('../ui.js') : UI, bad = audit(v).f.map((x, i) => x.bad ? i : -1).filter(i => i >= 0), hit = bad.filter(i => a.bad.includes(i)).length, extra = a.bad.length - hit, leaks = a.f.filter(f => C.LEAKS.includes(f)), p = paper(v, a.f, a.s), z = real(v, a.f, a.s);
      return [
        { t: 'Corrupted rows of the recording', ok: hit === bad.length && !extra, w: 2, part: Math.max(0, hit - extra) / bad.length, right: audit(v).f.map((x, i) => x.bad ? `row ${i + 1}: ${x.bad}` : '').filter(Boolean).join('; ') },
        { t: 'Without features that identify the recording', ok: !leaks.length, w: 3, right: 'The window number, the manufacturer code and the session number describe how the recording was made, not the attack' },
        { t: 'Split by building', ok: a.s === 'plc', w: 2, right: 'Only a test on another building resembles work in a new place' },
        { t: 'Without the mean signal level', ok: !a.f.includes('rssi_mean'), w: 1, right: 'The level depends on where the intruder stood. The spread of the level (rssi_std) is kept' },
        { t: 'Explanation about the signal level', ok: a.why === 'desk', w: 1, right: WHY[0][1] },
        { t: 'The estimate is not inflated', ok: p.avg - z.avg <= .08, w: 1, right: `On paper ${U.pct(p.avg)}, in the new building ${U.pct(z.avg)}` }];
    },
    brief: () => `<p>Three on-air sessions were recorded in each of three buildings. The attacks were always carried out by the same team: from one desk, with one adapter, on one schedule. The model shows almost 100%. It has not worked yet in the new building where it will be installed tomorrow.</p><p>Remove from the data what gives the bench away, and choose an honest way of testing. Then take the model to the new building.</p>`,
    tool(x) {
      const U = UI, a = x.a, A = audit(x.v), grp = [['Number of frames', ['n_frames', 'n_beacon', 'n_deauth', 'n_probe', 'n_dst']], ['Signal level', ['rssi_mean', 'rssi_std', 'rssi_missing']], ['Behavior of the transmitter', ['seq_gap', 'open_net', 'bssid_same_ssid', 'age_win']], ['Information about the recording', ['win', 'vendor', 'session']]];
      x.tool.innerHTML = `<h3>A fragment of the recording from the building “${C.PLACES[A.row.place]}”</h3><p>Mark the rows that must not be passed to training as they are.</p><div class="scroll"><table class="fr marks"><thead><tr><th>Defect</th><th>Time, s</th><th>Frame type</th><th>Number</th><th>Level, dBm</th></tr></thead><tbody>${A.f.map((f, i) => `<tr class="${x.done && f.bad ? 'bad' : ''}"><td><input type="checkbox" id="p2d${i}" data-d="${i}" aria-label="Row ${i + 1}" ${a.bad.includes(i) ? 'checked' : ''} ${x.done ? 'disabled' : ''}></td><td>${U.num(f.t + A.row.win * 5 + 3600, 3)}</td><td>${C.SUBNAME[f.st]}</td><td>${f.seq}</td><td>${U.num(f.rssi, 1)}</td></tr>`).join('')}</tbody></table></div>
        <h3>Features for the model</h3><div class="feats">${grp.map(([t, l]) => `<fieldset ${x.done ? 'disabled' : ''}><legend>${t}</legend>${l.map(f => `<label><input type="checkbox" id="p2-${f}" data-f="${f}" ${a.f.includes(f) ? 'checked' : ''}><span><code>${f}</code>${C.FNAME[f]}<small>${NOTE[f]}</small></span></label>`).join('')}</fieldset>`).join('')}</div>
        ${U.list({ id: 'p2s', label: 'How to set data aside for testing', options: SPLIT, value: a.s, off: x.done })}
        <p><button type="button" class="go" id="p2go" ${x.done ? 'disabled' : ''}>Train and evaluate</button></p><h3>Log of attempts</h3><p>Mean recall over the three attacks when the model is wrong on 1% of ordinary windows. To see the effect of the split alone, evaluate the same set of features twice: with a random split and with a split by building.</p><div id="p2log"></div>`;
      const log = () => { U.$('#p2log', x.tool).innerHTML = a.log.length ? U.table(['Attempt', 'Split', 'Features removed', 'Deauthentication', 'Evil twin', 'Beacon flood', 'Mean'], a.log.map((q, i) => { const p = paper(x.v, q.f, q.s), off = ALL.filter(f => !q.f.includes(f)); return { cls: code(q.f, q.s) === code(a.f, a.s) ? 'now' : '', c: [i + 1, SPLIT.find(s => s[0] === q.s)[1].toLowerCase(), off.length ? off.map(f => `<code>${f}</code>`).join(' ') : 'none', ...C.ATTACKS.map(k => U.pct(p.rec[k])), `<b>${U.pct(p.avg)}</b>`] }; })) : '<p class="hint">There have been no attempts yet. Start with all the features and a random split to see where the almost 100% came from.</p>'; };
      log();
      U.$$('[data-d]', x.tool).forEach(e => e.onchange = () => { a.bad = U.$$('[data-d]:checked', x.tool).map(q => +q.dataset.d); x.save(); });
      const sync = () => { a.f = ALL.filter(f => U.$('#p2-' + f, x.tool).checked); a.s = U.radio(x.tool, 'p2s'); x.save(); x.form && post.form(x); };
      U.$$('[data-f],[name=p2s]', x.tool).forEach(e => e.onchange = sync);
      U.$('#p2go', x.tool).onclick = async () => { sync(); if (a.f.length < 3) { U.say('Keep at least three features.', 'bad'); return; } await U.busy(U.$('#p2log', x.tool), 'Training the model several times, each time setting aside another part of the data…', async () => { paper(x.v, a.f, a.s); }); if (!a.log.some(q => code(q.f, q.s) === code(a.f, a.s))) a.log = [...a.log, { f: a.f.slice(), s: a.s }].slice(-8); x.save(); log(); };
    },
    form(x) {
      const U = UI, a = x.a, off = ALL.filter(f => !a.f.includes(f));
      x.form.innerHTML = '<p>The model will go to the new building without these features: '+(off.length ? off.map(f => `<code>${f}</code>`).join(' ') : 'none removed')+'. Split for the estimate: '+(SPLIT.find(s => s[0] === a.s)[1].toLowerCase())+'.</p>'+U.list({ id: 'p2w', label: 'Why does the mean signal level do harm in another building?', options: WHY, value: a.why, off: x.done });
      U.$$('[name=p2w]', x.form).forEach(e => e.onchange = () => { a.why = U.radio(x.form, 'p2w'); x.save(); });
    },
    review(x) {
      const U = UI, a = x.a, v = x.v, best = C.BASE, rows = [['Your variant', a.f, a.s], ['All the features, random split', ALL, 'rnd'], ['All features, split by building', ALL, 'plc'], ['No identifiers, split by building', C.FEATURES, 'plc'], ['No identifiers and no level, by building', best, 'plc']];
      return U.table(['Data preparation', 'On paper', 'In the new building', 'Difference'], rows.map(([n, f, s], i) => { const p = paper(v, f, s), z = real(v, f, s); return { cls: i === 4 ? 'best' : '', c: [n, U.pct(p.avg), U.pct(z.avg), (q => (q > 0 ? '+' : '') + U.num(q)+' pp')(Math.round(100 * z.avg) - Math.round(100 * p.avg))] }; }))+'<p>The second and third rows use the same features, so the difference between them shows the effect of the split alone. The rows below show what removing features changes.</p><p>The team carried out the attacks on a schedule, so the window number hinted at the answer. The same adapter had the same manufacturer code. In the new building the schedule and the adapter are different, and the hint disappeared.</p><p>A random split does not show this: adjacent windows of one session are almost the same, so the model is “tested” on what it has already seen. A test on another building is stricter, but its number can be trusted.</p>';
    }
  };
  P.push(post);
})();
