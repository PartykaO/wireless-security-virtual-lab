/* For the lecturer: reads students' files, recomputes every answer with the code of the site, finds similar conclusions.
   Files stay in the browser. */
const Teacher = (() => {
  'use strict';
  const U = UI, $ = U.$; let list = [], stop = false;
  const near = (a, b) => Math.abs(Number(a) - b) <= .051;
  /* Reader for the ZIP archives that Moodle makes. */
  async function unzip(buf) {
    const d = new DataView(buf), u = new Uint8Array(buf), out = []; let e = buf.byteLength - 22, total = 0;
    while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('the archive is damaged');
    let n = d.getUint16(e + 10, true), p = d.getUint32(e + 16, true);
    while (n-- && d.getUint32(p, true) === 0x02014b50) {
      const m = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), us = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), o = d.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (!/\.json$/i.test(name) || us > 2e6 || (total += us) > 1e8 || m !== 0 && m !== 8) continue;
      const s = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true), raw = u.subarray(s, s + cs);
      out.push([name, m ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw)]);
    }
    return out;
  }
  /* Moodle folders carry the student's name; keep it next to the file name. */
  const who = n => { const a = n.split('/'); return a.length > 1 ? a.at(-2).replace(/_\d+_assignsubmission_file.*$/, '') + ', ' + a.at(-1) : n; };
  async function check(d) {
    const v = d?.variant; if (!Number.isInteger(v) || v < 1 || v > 99) throw Error('there is no variant number');
    const note = d[Object.keys(d).find(k => /^(Висновок|Conclusion)$/.test(k))], text = typeof note === 'string' ? note.slice(0, 6000).replace(/\s+/g, ' ').trim() : '', tries = Number.isInteger(d.tries) ? d.tries : 1;
    if (d.type === 'AIWS_post') {
      const p = POSTS.find(q => q.n === d.post); if (!p || typeof d.answers !== 'object' || !d.answers) throw Error('there are no answers');
      const a = { ...p.blank(), ...d.answers }, m = p.miss(v, a); if (m) throw Error('the answers are incomplete');
      for (const f of p.steps?.(v, a) ?? []) { f(); await U.pause(2); }
      const c = p.judge(v, a), s = Site.score(c);
      return { v, text, tries, task: `Module ${p.n}. ${p.name}`, key: 'p' + p.n, lab: p.lab, was: d.score, now: s, max: 10, bad: c.filter(q => !q.ok).map(q => q.t) };
    }
    if (d.type === 'AIWS_shift') {
      const z = ShiftModel.decode(ShiftModel.encode(v, d.cfg ?? {}, d.log ?? [])); if (!z || z.log.length !== ShiftModel.TURNS) throw Error('the shift is not completed or the file was changed');
      const R = ShiftModel.run(v, d.cfg, z.log), miss = Shift.ASK.filter(q => !Shift.fits(R, q.k, d.answers?.[q.k], d.version ?? 1));
      return { v, text, tries, task: 'Night shift', key: 'shift', lab: 0, was: d.score, now: R.score, max: 100, bad: [...Shift.lines(R).filter(q => q[0] < q[1]).map(q => `${q[2]}: ${q[0]} of ${q[1]}`), ...miss.map(q => 'Questions: '+q.t)] };
    }
    throw Error('this is not a file of the range');
  }
  async function take(files, app) {
    const items = [], msg = $('#tm', app); let broken = '';
    for (const f of files) try { if (/\.zip$/i.test(f.name)) items.push(...await unzip(await f.arrayBuffer())); else if (/\.json$/i.test(f.name) && f.size < 2e6) items.push([f.webkitRelativePath || f.name, await f.text()]); } catch (e) { broken = `${f.name}: ${e.message}.`; }
    const q = items.map(([n, t]) => { let d = null; try { d = JSON.parse(t.replace(/^\uFEFF/, '')); } catch { } return { name: who(n), d }; }).filter(r => !list.some(x => x.name === r.name)).sort((a, b) => (a.d?.variant ?? 0) - (b.d?.variant ?? 0));
    if (!q.length) { msg.textContent = broken || (items.length ? 'These files have already been added.' : 'No JSON files found.'); return; }
    stop = false; const halt = $('#th', app); halt.hidden = false;
    for (let i = 0; i < q.length && !stop; i++) {
      msg.textContent = `Checking ${i + 1} of ${q.length}: ${q[i].name}`; await U.pause(10); if (!app.isConnected || !$('#tm', app)) break;
      const r = { name: q[i].name }; try { if (!q[i].d) throw Error('the file cannot be read'); Object.assign(r, await check(q[i].d)); } catch (e) { r.err = e.message; } list.push(r); draw(app);
    }
    Kit.forget(); halt.hidden = true; msg.textContent = `${stop ? 'Stopped. ' : ''}Files checked: ${list.length}. ${broken}`;
  }
  const grams = s => { const w = (s ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], g = new Set(); for (let i = 0; i + 2 < w.length; i++) g.add(w.slice(i, i + 3).join(' ')); return g; };
  function pairs() {
    const G = list.map(r => grams(r.text)), out = [];
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j], n = Math.min(G[i].size, G[j].size); if (a.err || b.err || a.key !== b.key || n < 5) continue; let k = 0; for (const x of G[i]) if (G[j].has(x)) k++; if (k / n >= .5) out.push([U.esc(a.name), U.esc(b.name), `${U.pct(k / n)} of the text${a.v === b.v ? ', one variant' : ''}`]); }
    return out;
  }
  const nn = (x, m) => U.num(x, m === 10 && x % 1 ? 1 : 0);
  function draw(app) {
    const box = $('#tr', app); if (!box) return; const L = list.slice().sort((a, b) => a.name.localeCompare(b.name, 'en') || String(a.key).localeCompare(String(b.key))), P = pairs();
    box.innerHTML = !L.length ? '' : `<h2 style="margin-top:30px">Results</h2>${U.table(['File', 'Task', 'Variant', 'Points by recalculation', 'Where the mistakes are', 'Conclusion'], L.map(r => r.err ? { cls: 'bad', c: [U.esc(r.name), U.esc(r.err), '', '', '', ''] } : { cls: near(r.was, r.now) ? '' : 'bad', c: [U.esc(r.name), r.task, r.v, `${nn(r.now, r.max)} ${r.max === 100 ? 'of' : 'of'} ${r.max}${near(r.was, r.now) ? '' : `<small> in the file ${U.esc(String(r.was))}</small>`}${r.tries > 1 ? `<small> attempt ${r.tries}</small>` : ''}`, r.bad.length ? r.bad.join('; ') : 'none', r.text ? U.esc(r.text.slice(0, 200)) + (r.text.length > 200 ? '…' : '')+'<small> characters: '+(r.text.length)+'</small>' : 'none'] }))}<div class="acts"><button type="button" id="tc">Save the table as CSV</button><button type="button" id="tx">Clear the list</button></div>${P.length ? `<h2 style="margin-top:30px">Similar conclusions</h2>${U.table(['First submission', 'Second submission', 'Match'], P)}<p class="hint">The same variant or the same points mean nothing. Similar text is worth rereading.</p>` : ''}`;
    if (!L.length) return;
    $('#tx', box).onclick = () => { list = []; draw(app); $('#tm', app).textContent = ''; };
    $('#tc', box).onclick = () => { const q = x => { let s = String(x ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, dec = x => String(x ?? ''); U.save('AIWS_check.csv', '\ufeff' + [['File', 'Task', 'Lab', 'Variant', 'Points by recalculation', 'Points in the file', 'Maximum', 'Attempt', 'Where the mistakes are', 'Characters in the conclusion'], ...L.map(r => r.err ? [r.name, r.err] : [r.name, r.task, r.lab || '', r.v, dec(r.now), dec(r.was), r.max, r.tries, r.bad.join('; '), r.text.length])].map(r => r.map(q).join(',')).join('\r\n'), 'text/csv;charset=utf-8'); };
  }
  function page(app) {
    app.innerHTML = `<div class="wrap"><section class="head"><h1>Check submissions</h1><p>For the instructor. Add the students’ JSON files or the archive that the VNS creates with the button “Download all submissions”. The range will recalculate every submission with the same code and show where the points in the file do not match the answers. The files stay in your browser.</p></section>
      <section class="drop" id="td"><label class="fld" for="tf"><span>JSON files or a ZIP archive</span><input type="file" id="tf" multiple accept=".json,.zip,application/json,application/zip"></label><label class="fld" for="tg"><span>Or the whole folder with the submissions</span><input type="file" id="tg" webkitdirectory multiple></label><p id="tm" role="status"></p><button type="button" id="th" hidden>Stop checking</button></section><div id="tr"></div>
      <h2 style="margin-top:34px">What this page does not do</h2><p>It does not grade the content of the conclusion and does not prove that the student worked alone: the code of the range is open. It is more reliable to ask a short oral question about one decision or to change the variant at the defense. Checking one file takes from a fraction of a second to several seconds, because the models are trained again.</p><div style="height:40px"></div></div>`;
    const go = f => take([...f], app); $('#tf', app).onchange = e => go(e.target.files); $('#tg', app).onchange = e => go(e.target.files); $('#th', app).onclick = () => { stop = true; };
    const D = $('#td', app); D.ondragover = e => { e.preventDefault(); D.classList.add('over'); }; D.ondragleave = () => D.classList.remove('over'); D.ondrop = e => { e.preventDefault(); D.classList.remove('over'); go(e.dataTransfer.files); };
    draw(app);
  }
  return { page, check, unzip };
})();
