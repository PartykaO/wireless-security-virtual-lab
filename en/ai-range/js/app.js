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
  const LAB = { 0: 'Independent work', 1: 'Lab 1', 2: 'Lab 2', 3: 'Lab 3' };
  const work = p => p.project ? `Course project topic ${p.project}` : LAB[p.lab], ALL = POSTS.length;
  /* Which posts belong to a lecture and what they prepare for. */
  const PLACE = [[1, [1]], [2, [2, 11]], [3, [3, 11, 12, 13]], [4, [4, 15]], [5, [5, 13]], [6, [6, 12, 17]], [7, [7, 14]], [8, [8, 16]], [9, [9, 14]], [10, [10]]];

  /* ---------- Start page ---------- */
  function start() {
    const nx = nextPost(), did = POSTS.filter(p => result(p.n) !== null).length, begun = did > 0 || Object.keys(data.posts).length > 0;
    const row = p => { const r = result(p.n), s = data.posts[p.n]; return `<li><a href="#${p.slug}" class="${r !== null ? 'got' : s ? 'open' : ''}"><b>${p.n}</b><strong>${p.name}</strong><em>${r !== null ? U.num(r, r % 1 ? 1 : 0)+' of 10' : s ? 'started' : p.time+' min'}</em><span>${p.goal} ${p.project ? 'Course project, topic '+p.project+'.' : p.lab ? 'Lab '+p.lab+'.' : 'Independent work.'}</span></a></li>`; };
    app.innerHTML = `<section class="hero"><div class="wrap"><div><p class="by">Lviv Polytechnic · Olha Partyka</p><h1>Smereka Cyber Range</h1><p>Protect a fictional hospital’s Wi-Fi network. Train an attack detector, test it on new data and decide which alerts need attention. All 17 modules run in your browser using synthetic data.</p><div class="acts"><a class="btn demo-link" href="#demo">Try a demo</a><a class="btn" href="#${nx ? 'post-' + nx : 'shift'}">${nx ? (begun ? 'Resume module '+nx : 'Start module 1') : 'Run the night shift'}</a></div><p class="hint">The demo takes one minute. No registration or assigned variant required.</p>${begun ? `<p class="hint">Variant ${v}. You have completed ${did} of ${ALL} modules.</p>` : ''}</div>
      ${Plan.draw(n => ({ name: byN(n).name, done: result(n) !== null, next: n === nx }))}</div></section>
      <div class="wrap"><a class="tactical-launch" href="tactical.html"><img src="tactical.png" width="50" height="50" alt="" loading="lazy">SMEREKA Tactical Range →</a></div>
      <section class="band"><div class="wrap"><h2>Ten core training modules</h2><ol class="posts">${POSTS.filter(p => p.n <= 10).map(row).join('')}</ol><h2 style="margin-top:44px">Rooftop monitoring: drones, GNSS and unknown signals</h2><p>Seven modules based on the lecture cases, the new labs and the topics of the course project.</p><ol class="posts">${POSTS.filter(p => p.n > 10).map(row).join('')}</ol></div></section>
      <section class="band night"><div class="wrap"><div><h2>Night shift</h2><p>An hour on watch against an intruder who changes tactics. The feed shows only what your model from modules 3 and 7 has noticed. The rest has to be found out from staff complaints and your own checks.</p><p><a class="btn main" href="#shift">Start the shift</a></p></div><dl><dt>Model analyst</dt><dd>watches the threshold, explains the alarms, retrains the model</dd><dt>Radio operator</dt><dd>checks the frames and radio fingerprints</dd><dt>Radio post</dt><dd>looks for the intruder’s transmitter</dd><dt>Shift leader</dt><dd>approves restrictions and reports the incident</dd></dl></div></section>
      <section class="faculty"><div class="wrap">
        <div><h2>About the author</h2><p>Olha Partyka teaches in the Department of Information Protection at Lviv Polytechnic National University. She developed Smereka for her course on Artificial Intelligence in Wireless Network Security.</p></div>
        <div><h2>Using Smereka in class</h2><p>Ask students to compare five models under the same false alarm limit. Then change the operating conditions and discuss whether to keep the same threshold. Educators at other universities are free to use Smereka in class with a link to this site.</p><p><a href="#post-3">Compare five models</a></p></div>
      </div></section>
      <section class="band"><div class="wrap"><h2>The range and the labs</h2><div class="cols" style="margin-top:20px">${[1, 2, 3].map(l => `<div><h3>Lab ${l}</h3><p>${{ 1: 'Data, model and honest evaluation', 2: 'Signal analysis and unknown threats', 3: 'Robustness and explainability of the model' }[l]}</p><ul>${POSTS.filter(p => p.lab === l).map(p => `<li><a href="#${p.slug}">Module ${p.n}. ${p.name}</a></li>`).join('')}</ul></div>`).join('')}</div><p>Modules 11, 13 and 14 use the same windows as the file <code>uav_windows_v${String(v).padStart(2, '0')}.csv</code> from the labs. In module 12 the receiver recording is simulated, while you examine the real <code>GNSS_08_real.csv</code> in Lab 2. The range does not replace Python scripts: it shows the same phenomena live. The “Night shift” is meant for the final class as a team.</p>
      <h2 style="margin-top:44px">Lectures and modules</h2>${U.table(['Lecture', 'Modules', 'Purpose'], PLACE.map(([l, n]) => [l, n.map(k => `<a href="#post-${k}">${k}. ${byN(k).name}</a>`).join('<br>'), [...new Set(n.map(k => work(byN(k))))].join('<br>')]))}</div></section>`;
  }

  /* Steps of an instruction: the words come first, the picture may be tall. */
  const steps = l => l.map((q, i) => `<li><b>${i + 1}. ${q.t}</b><p>${q.p}</p><img src="guide/${q.img}" alt="${U.esc(q.alt)}" loading="lazy" width="900" height="${q.h}"></li>`).join('');

  /* ---------- Frame of a post ---------- */
  const tick = ok => ok ? '<svg viewBox="0 0 24 24" role="img" aria-label="Correct"><rect width="24" height="24" fill="var(--own)"/><path d="M6 12.5l4 4 8-9" fill="none" stroke="var(--on)" stroke-width="3"/></svg>' : '<svg viewBox="0 0 24 24" role="img" aria-label="Incorrect"><path d="M12 0l12 12-12 12L0 12z" fill="var(--foe)"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.6"/></svg>';
  const pts = (w, l) => { const z = Math.round(w * 100 / l.reduce((q, k) => q + k.w, 0)) / 10; return U.num(z, z % 1 ? 1 : 0); };
  /* Long calculations go in small portions: a slow phone keeps answering and the bar moves. */
  const portions = async (list, say) => { for (let i = 0; i < list.length; i++) { await say('', (i + .5) / list.length); list[i](); } };
  let cur = null;
  function post(n) {
    const p = byN(n), s = state(n), c = CASES[n], g = GUIDE[n] ?? [], prev = byN(n - 1), next = byN(n + 1);
    save();
    app.innerHTML = `<div class="wrap"><section class="head"><div class="crumbs"><a href="#start">Map of the range</a><span>Module ${n} of ${ALL}, variant ${v}</span></div><h1>${p.name}</h1><p>${p.lead ?? 'Topic '+n}. ${p.topic}. Theory: ${p.read}. ${work(p)}, about ${p.time} minutes.</p></section>
      ${g.length ? `<details class="how"><summary>How to do it: ${g.length} ${U.plural(g.length, 'step', 'steps', 'steps')} with screenshots</summary><ol class="steps" tabindex="0" aria-label="Steps">${steps(g)}</ol></details>` : ''}
      <div class="work"><h2 class="sr" id="hb">Situation</h2><section class="brief" aria-labelledby="hb"></section><h2 class="sr" id="ht">Instrument</h2><section class="tool" aria-labelledby="ht"></section><h2 class="sr" id="hf">Your decisions</h2><section class="form" aria-labelledby="hf"><div class="ask"></div><div class="fix"></div></section></div><div id="after"></div>
      <section class="case" aria-label="A real case"><div><h2>${c.t}</h2><p><b>${c.q}</b></p></div><div><p>${c.p}</p><p>Source: ${c.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('; ')}.</p></div></section>
      <div class="next">${prev ? `<a class="btn" href="#${prev.slug}">Module ${prev.n}. ${prev.name}</a>` : '<span></span>'}${next ? `<a class="btn" href="#${next.slug}">Module ${next.n}. ${next.name}</a>` : '<a class="btn" href="#shift">Night shift</a>'}</div></div>`;
    const x = cur = { v, a: s.a, get done() { return s.done; }, tool: U.$('.tool', app), form: U.$('.ask', app), save, redraw() { if (cur !== x) return; const y = scrollY; p.tool(x); p.form(x); foot(); scrollTo(0, y); } };
    const brief = () => { U.$('.brief', app).innerHTML = p.brief(v); }; if (!p.late) brief();
    /* The explanations are kept in the language of the page; after a switch they are written again. */
    const check = () => { s.checks = p.judge(v, s.a).map(q => ({ t: q.t, ok: !!q.ok, w: q.w, part: q.part, right: q.right })); s.l = LN; };
    const foot = () => {
      const f = U.$('.fix', app);
      f.innerHTML = s.done ? '<p style="color:inherit">The decision is committed. The review is below.</p>' : '<button type="button" class="go">Commit the decision and see the review</button><p role="status"></p>';
      const b = U.$('button', f); if (b) b.onclick = async () => { const m = p.miss(v, s.a); if (m) { U.$('p', f).textContent = m; return; } await U.busy(U.$('.tool', app), 'Checking your decision…', async say => { await portions(p.steps?.(v, s.a) ?? [], say); check(); }); s.score = score(s.checks); s.tries = (s.tries || 0) + 1; s.done = true; s.at = new Date().toISOString(); save(); x.redraw(); after(); U.$('.review', app)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    };
    const after = async () => {
      const h = U.$('#after', app); if (!s.done) { h.innerHTML = ''; return; }
      h.innerHTML = `<section class="review" tabindex="-1"><div class="score"><b>${U.num(s.score, s.score % 1 ? 1 : 0)}</b><span>out of 10 points${s.tries > 1 ? `, attempt ${s.tries}` : ''}</span></div><ul class="checks">${s.checks.map(q => `<li>${tick(q.ok)}<strong>${q.t}</strong><span>${pts(q.w * (q.ok ? 1 : Math.max(0, Math.min(1, q.part ?? 0))), s.checks)} of ${pts(q.w, s.checks)}</span><p>${q.right}.</p></li>`).join('')}</ul><h2>What really happened</h2><div id="rev" class="working"></div>
        <section class="done"><h2>Your conclusion</h2><label for="note">What decided the matter, where were you wrong, and what cannot be established from these data?</label><textarea id="note" maxlength="3000">${U.esc(s.note)}</textarea><div class="acts"><button type="button" class="go" id="dl">Save the JSON for the report</button><button type="button" id="cp">Copy the JSON</button><button type="button" id="re">Do it again</button></div><p class="hint">Add the file ${file(n)} to your report in the VNS. It contains your decisions, points and conclusion, without your name.</p></section></section>`;
      const note = U.$('#note', h); note.oninput = () => { s.note = note.value; save(); };
      U.$('#dl', h).onclick = () => U.save(file(n), JSON.stringify(pack(n), null, 1)); U.$('#cp', h).onclick = () => U.copy(JSON.stringify(pack(n), null, 1));
      U.$('#re', h).onclick = () => { const t = s.tries; data.posts[n] = { a: p.blank(), done: false, note: s.note, tries: t }; save(); post(n); scrollTo(0, 0); };
      const R = U.$('#rev', h); await U.busy(R, 'Comparing with other decisions…', async say => { await portions(p.compare?.(v, s.a) ?? [], say); const t = p.review(x); await U.pause(); R.innerHTML = t; });
    };
    /* After a reload the models of this post are trained again before anything is drawn. */
    (async () => {
      const on = Kit.mem(v, 'on' + n, () => ({ y: 0 })), list = on.y ? [] : p.warm?.(v, s.a, s.done) ?? [];
      if (list.length) { x.tool.innerHTML = '<div class="blank"></div>'; await U.busy(x.tool, p.wait ?? 'Restoring your calculations…', say => portions(list, say)); if (cur !== x) return; }
      if (s.done && (s.l ?? 'uk') !== LN) { x.tool.innerHTML = '<div class="blank"></div>'; await U.busy(x.tool, p.wait ?? 'Restoring your calculations…', async say => { await portions(p.steps?.(v, s.a) ?? [], say); check(); }); save(); if (cur !== x) return; }
      on.y = 1; if (p.late) brief(); x.redraw(); after();
    })();
  }
  const file = n => `AIWS_P${String(n).padStart(2, '0')}_v${String(v).padStart(2, '0')}.json`;
  const pack = n => { const s = data.posts[n], p = byN(n); return { type: 'AIWS_post', version: VERSION, post: n, variant: v, title: p.name, source: 'synthetic', saved: new Date().toISOString(), tries: s.tries, answers: s.a, score: s.score, checks: s.checks.map(c => ({ 'Check': c.t, 'Matched': c.ok ? 'yes' : 'no' })), 'Conclusion': s.note }; };
  window.Site.pack = pack;

  /* ---------- Other pages ---------- */
  function about() {
    app.innerHTML = `<div class="wrap"><section class="head"><h1>About the range</h1></section><h2 class="sr">What is real and what is fictional</h2><section class="cols" style="margin-block:18px 30px"><div><h3>What is real here</h3><p>The models are trained in your browser: logistic regression, nearest neighbors, a forest, boosting, Isolation Forest, DBSCAN, a neural network, an autoencoder, a convolutional network, FedAvg. The <span class="nb">Wi-Fi</span> features are calculated from individual 802.11 frames by the rules of lecture 2. The windows of the radio post on the roof are created by the same generator as the script <code>ai_lab_data.py</code>.</p></div><div><h3>What is simulated</h3><p>The “Smereka” hospital, the radio environment, the devices, the intruder and the GNSS receiver recording are fictional. The frames and signals are created by a generator, so the error rates cannot be transferred to real networks. The numbers differ from the examples in the lectures: compare the conclusions, not the percentages. The recurrent networks and transformers of lecture 4 are not on the range.</p></div><div><h3>What the range does not do</h3><p>It transmits nothing into the air, controls no equipment and contains no attack tools. Your answers and files stay in your browser until you save them yourself.</p></div></section>
      <h2>Data</h2><p>The variant number from 1 to 99 fully determines the recordings, so the same variant gives the same data on any computer. On a shared computer press “Erase the answers” after your work.</p><p><button type="button" id="wipe">Erase the answers of variant ${v}</button></p>
      <h2 style="margin-top:30px">Sources</h2><ul>${Object.entries(CASES).map(([n, c]) => `<li>Module ${n}: ${c.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join('; ')}</li>`).join('')}</ul><p>The fonts Golos Text, Sofia Sans and JetBrains Mono are distributed under the SIL Open Font License 1.1.</p><p>For the instructor: <a href="#teacher">check submissions</a>.</p><p style="margin-bottom:50px">Rules: study only your own or a laboratory network with the owner’s permission.</p></div>`;
    U.$('#wipe', app).onclick = e => { if (e.target.dataset.sure) { data = { posts: {} }; save(); Kit.forget(); U.say(`The answers of variant ${v} are erased.`); location.hash = 'start'; } else { e.target.dataset.sure = 1; e.target.textContent = 'Press once more to erase'; } };
  }
  function guide() {
    app.innerHTML = `<div class="wrap"><section class="head"><h1>Instructions</h1><p>Choose a variant number, go through a module, commit your decision and read the review. Each module ends with the button “Save the JSON for the report”.</p></section>${POSTS.filter(p => GUIDE[p.n]?.length).map(p => `<h2 style="margin-top:34px"><a href="#${p.slug}">Module ${p.n}. ${p.name}</a></h2><ol class="steps" tabindex="0" aria-label="Steps of module ${p.n}">${steps(GUIDE[p.n])}</ol>`).join('')}${GUIDE.shift?.length ? `<h2 style="margin-top:34px"><a href="#shift">Night shift</a></h2><ol class="steps" tabindex="0" aria-label="Steps of the night shift">${steps(GUIDE.shift)}</ol>` : ''}<div style="height:50px"></div></div>`;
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
    app.innerHTML = `<div class="wrap demo"><div class="crumbs"><a href="#start">← Back to the map</a><span>Demo · 1 min</span></div>
      <h1>How many alerts can your team handle?</h1>
      <p class="intro">The detector scored 1,000 Wi-Fi observation windows during one shift. Of these, 20 contained an attack and 980 were benign. Choose the threshold that catches the most attacks while keeping false alarms at or below 10.</p>
      <div class="demo-grid"><section class="controls"><h2>Alert threshold</h2>
      <p>The detector raises an alert when the risk score meets or exceeds this threshold.</p>
      <div class="cuts" role="group" aria-label="Choose a threshold as a percentage">${rows.map(({cut}, i) => `<button type="button" data-cut="${i}" aria-pressed="false">${cut}%</button>`).join('')}</div>
      <div class="meters" aria-live="polite" aria-atomic="true">
        <div><span>Attack windows detected</span><b id="hits"></b></div>
        <div><span>Attack windows missed</span><b id="missed"></b></div>
        <div><span>False alarms</span><b id="false"></b></div>
      </div></section>
      <section class="dview"><h2>What the team sees</h2>
        <p>Each square represents one alert.</p>
        <div class="dots" aria-hidden="true"></div>
        <div class="dlegend"><span>Confirmed</span><span>False alarms</span></div>
        <p class="dresult" role="status"></p>
      </section></div>
      <div class="dend"><p>This demo uses synthetic data and leaves your course progress unchanged.</p><a class="btn" href="#post-3">Compare five models →</a></div></div>`;
    const buttons = U.$$('.cuts button', app);
    function show(index) {
      const {hits,falseAlarms} = rows[index];
      buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === index)));
      U.$('#hits',app).textContent = hits + ' / 20';
      U.$('#missed',app).textContent = 20 - hits;
      U.$('#false',app).textContent = falseAlarms;
      U.$('.dots',app).innerHTML = '<i></i>'.repeat(hits) + '<i class="fp"></i>'.repeat(falseAlarms);
      U.$('.dresult',app).textContent = falseAlarms > limit
        ? 'The team would receive more than 10 false alarms. Raise the threshold and check how many attacks the detector misses.'
        : hits < best ? 'You are within the limit. Try a lower threshold to catch more attacks.'
        : 'You found the best of the five settings. At 60%, the detector caught 18 of 20 attacks and raised 8 false alarms.';
    }
    buttons.forEach((button,i) => { button.onclick = () => show(i); });
    show(1);
  }

  /* ---------- Routing ---------- */
  function route() {
    const h = location.hash.slice(1), m = /^post-(\d+)$/.exec(h); cur = null;
    U.$$('.top nav a').forEach(a => { a.getAttribute('href') === '#' + (h || 'start') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    document.querySelector('.variant').hidden = h === 'demo';
    if (h === 'demo') { demo(); document.title = 'Demo · Smereka Cyber Range'; }
    else if (m && byN(+m[1])) { post(+m[1]); document.title = `Module ${m[1]}. ${byN(+m[1]).name}`; } else if (h === 'shift') { Shift.page(app); document.title = 'Night shift'; } else if (h === 'guide') { guide(); document.title = 'Instructions'; } else if (h === 'about') { about(); document.title = 'About the range'; } else if (h === 'teacher') { Teacher.page(app); document.title = 'Check submissions'; } else { start(); document.title = 'Smereka Cyber Range · AI for Wireless Network Security'; }
    scrollTo(0, 0);
  }
  const q = Number(new URLSearchParams(location.search).get('v')), last = Number(box.get('last')); open(good(q) ? q : good(last) ? last : 1);
  const field = U.$('#variant'); field.value = v;
  field.onchange = () => { const n = Number(field.value); if (!good(n)) { field.value = v; U.say('The variant is a whole number from 1 to 99.', 'bad'); return; } if (n === v) return; open(n); route(); U.say(`Variant ${n} is open.`); };
  U.tips(); U.scrollers(app); addEventListener('hashchange', route);
  route();
})();
