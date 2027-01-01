/* Interface helpers: escaping, number format, controls, charts drawn at the real width, saving files. */
const UI = (() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (x, d = 0) => x === null || x === undefined || Number.isNaN(x) ? 'немає' : Number(x).toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, (m, p, o, s) => s.slice(0, o).includes(',') ? '' : '\u202f').replace('-', '−');
  const pct = (x, d = 0) => Number.isNaN(x) || x === undefined ? 'немає' : num(100 * x, d) + '\u00a0%';
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
  const low = s => /^([A-ZА-ЯІЇЄҐ]{2}|Wi-|[A-Z]\d)/.test(s) ? s : s[0].toLowerCase() + s.slice(1), cap = s => s[0].toUpperCase() + s.slice(1);
  const read = s => { const t = String(s ?? '').trim().replace(/[\s\u202f\u00a0]/g, '').replace(',', '.').replace('−', '-').replace('%', ''); return t === '' || Number.isNaN(Number(t)) ? null : Number(t); };

  /* ---------- Controls ---------- */
  const range = o => `<label class="rng" for="${o.id}"><span>${o.label}</span><output id="${o.id}-o">${o.fmt ? o.fmt(o.value) : num(o.value)}</output><input type="range" id="${o.id}" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.value}" ${o.off ? 'disabled' : ''}></label>`;
  const seg = o => `<fieldset class="seg" ${o.off ? 'disabled' : ''}><legend>${o.label}</legend><div>${o.options.map(([k, t]) => `<label><input type="radio" name="${o.id}" id="${o.id}-${k}" value="${esc(k)}" ${String(o.value) === String(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  const list = o => `<fieldset class="pick" ${o.off ? 'disabled' : ''}><legend>${o.label}</legend>${o.options.map(([k, t, note]) => `<label><input type="${o.many ? 'checkbox' : 'radio'}" name="${o.id}" id="${o.id}-${k}" value="${esc(k)}" ${(o.many ? (o.value || []).includes(k) : String(o.value) === String(k)) ? 'checked' : ''}><span>${t}${note ? `<small>${note}</small>` : ''}</span></label>`).join('')}</fieldset>`;
  const select = o => `<label class="sel" for="${o.id}"><span>${o.label}</span><select id="${o.id}" ${o.off ? 'disabled' : ''}><option value="">Оберіть</option>${o.options.map(([k, t]) => `<option value="${esc(k)}" ${String(o.value) === String(k) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const field = o => `<label class="fld" for="${o.id}"><span>${o.label}</span><input id="${o.id}" inputmode="decimal" autocomplete="off" value="${esc(o.value ?? '')}" ${o.off ? 'disabled' : ''}></label>`;
  const val = (root, id) => { const e = $('#' + id, root); return e ? e.value : undefined; };
  const radio = (root, id) => $(`input[name="${id}"]:checked`, root)?.value;
  const many = (root, id) => $$(`input[name="${id}"]:checked`, root).map(e => e.value);

  /* ---------- Charts ---------- */
  const plots = new Map();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => { for (const e of es) { const p = plots.get(e.target); if (!p) continue; const w = Math.round(e.contentRect.width); if (w && Math.abs(w - p.w) > 1) { p.w = w; e.target.innerHTML = p.draw(w); p.after?.(e.target); } } }) : null;
  function plot(host, draw, after) {
    if (typeof host === 'string') host = $(host);
    if (!host) return;
    const w = Math.round(host.clientWidth) || 320;
    host.innerHTML = draw(w); after?.(host);
    const had = plots.has(host); plots.set(host, { draw, w, after });
    if (ro && !had) ro.observe(host);
    for (const h of plots.keys()) if (!h.isConnected) { ro?.unobserve(h); plots.delete(h); }
  }
  const ticks = (lo, hi, n = 5) => { const s = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(s))), q = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= s * .999), out = []; for (let x = Math.ceil(lo / q - 1e-9) * q; x <= hi + 1e-9; x += q) out.push(Math.abs(x) < 1e-12 ? 0 : x); return out; };
  /* Line chart: series [{name, pts:[[x,y]], cls, end, dash}], refs [{x|y, t}], marks [{x,y,cls,shape,tip}] */
  function line(o) {
    return w => {
      const h = o.h ?? Math.round(Math.min(300, Math.max(200, w * .5))), L = o.left ?? 44, R = o.right ?? 14, T = o.top ?? 16, B = o.xl ? 44 : 28, [x0, x1] = o.x, [y0, y1] = o.y;
      const X = x => L + (x - x0) / (x1 - x0) * (w - L - R), Y = y => T + (1 - (y - y0) / (y1 - y0)) * (h - T - B);
      const xt = o.xt ?? ticks(x0, x1, Math.max(3, Math.min(8, Math.floor(w / 90)))).map(t => [t, num(t, t % 1 ? 1 : 0)]), yt = o.yt ?? ticks(y0, y1, 4).map(t => [t, num(t, Math.abs(t) < 1 && t ? 1 : 0)]);
      const clip = y => Math.max(y0, Math.min(y1, y));
      return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="${(o.marks ?? []).some(m => m.tip) ? 'group' : 'img'}" aria-label="${esc(o.label)}">` +
        yt.map(([t, s]) => `<line class="grid" x1="${L}" x2="${w - R}" y1="${Y(t)}" y2="${Y(t)}"/><text class="ax" x="${L - 7}" y="${Y(t) + 4}" text-anchor="end">${s}</text>`).join('') +
        xt.map(([t, s]) => `<text class="ax" x="${X(t)}" y="${h - B + 18}" text-anchor="middle">${s}</text>`).join('') +
        (o.xl ? `<text class="ax" x="${(L + w - R) / 2}" y="${h - 5}" text-anchor="middle">${o.xl}</text>` : '') +
        (o.bands ?? []).map(b => `<rect class="band ${b.cls ?? ''}" x="${X(b.a)}" width="${Math.max(1, X(b.b) - X(b.a))}" y="${T}" height="${h - T - B}"/>${b.t ? `<text class="note" x="${X(b.a) + 6}" y="${h - B - 8}">${b.t}</text>` : ''}`).join('') +
        o.series.map(s => { const d = s.pts.map((p, i) => (i ? (s.step ? `H${X(p[0]).toFixed(1)}V` : 'L') : 'M') + (i && s.step ? Y(clip(p[1])).toFixed(1) : X(p[0]).toFixed(1) + ' ' + Y(clip(p[1])).toFixed(1))).join(''); return (s.area ? `<path class="area ${s.cls ?? ''}" d="${d}L${X(s.pts.at(-1)[0]).toFixed(1)} ${Y(y0)}L${X(s.pts[0][0]).toFixed(1)} ${Y(y0)}Z"/>` : '') + `<path class="ln ${s.cls ?? ''}" ${s.dash ? 'stroke-dasharray="6 4"' : ''} d="${d}"/>`; }).join('') +
        (o.refs ?? []).map(r => r.y !== undefined ? `<line class="ref" x1="${L}" x2="${w - R}" y1="${Y(clip(r.y))}" y2="${Y(clip(r.y))}"/>` : `<line class="ref" y1="${T}" y2="${h - B}" x1="${X(r.x)}" x2="${X(r.x)}"/>`).join('') +
        (o.marks ?? []).map(m => shape(m.shape ?? 'dot', X(m.x), Y(clip(m.y)), m.r ?? 5, m.cls, m.tip, m.attr)).join('') +
        (o.refs ?? []).map(r => r.y !== undefined ? `<text class="note" x="${w - R}" y="${Y(clip(r.y)) + (r.under ? 16 : -6)}" text-anchor="end">${r.t}</text>` : `<text class="note" x="${X(r.x) + (r.x > (x0 + x1) / 2 ? -6 : 6)}" y="${T + 12}" text-anchor="${r.x > (x0 + x1) / 2 ? 'end' : 'start'}">${r.t}</text>`).join('') +
        o.series.filter(s => s.end).map(s => { const p = s.pts.at(-1); return `<text class="note" x="${X(p[0]) - 4}" y="${Y(clip(p[1])) + (s.dy ?? -8)}" text-anchor="end">${s.end}</text>`; }).join('') + '</svg>';
    };
  }
  /* Square = own or normal, diamond = hostile, circle = unknown. */
  function shape(kind, x, y, r, cls = '', tip = '', attr = '') {
    const a = `class="mk ${cls}" ${tip ? `data-tip="${esc(tip)}" aria-label="${esc(tip)}" tabindex="0" ${attr.includes('role=') ? '' : 'role="img"'}` : ''} ${attr}`;
    if (kind === 'dia') return `<path ${a} d="M${x} ${y - r * 1.35}L${x + r * 1.35} ${y}L${x} ${y + r * 1.35}L${x - r * 1.35} ${y}Z"/>`;
    if (kind === 'sq') return `<rect ${a} x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}"/>`;
    return `<circle ${a} cx="${x}" cy="${y}" r="${r}"/>`;
  }
  /* Marks one can choose: a single Tab stop, arrows move from left to right, Enter chooses. */
  function choose(h, pick) {
    const L = $$('[role=button]', h).map(m => [m, m.getBoundingClientRect().left]).sort((p, q) => p[1] - q[1]).map(p => p[0]), at = Math.max(0, L.findIndex(m => m.classList.contains('sel')));
    L.forEach((m, i) => {
      m.setAttribute('tabindex', i === at ? 0 : -1);
      m.onclick = () => { const had = document.activeElement === m; pick(m); if (had) $('.sel[role=button]', h)?.focus(); };
      m.onkeydown = e => { const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: L.length - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); const z = L[Math.max(0, Math.min(L.length - 1, k))]; m.setAttribute('tabindex', -1); z.setAttribute('tabindex', 0); z.focus(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); m.onclick(); } };
    });
  }
  /* Horizontal bars as HTML rows: [{n, v, t, cls, tip}] */
  const bars = (rows, max = 1, cap, short) => `<table class="bars ${short ? 'short' : ''}">${cap ? `<caption>${cap}</caption>` : ''}<tbody>${rows.map(r => `<tr ${r.tip ? `data-tip="${esc(r.tip)}"` : ''}><th scope="row">${r.n}</th><td><i class="${r.cls ?? ''}" style="width:${Math.max(0, Math.min(100, 100 * (Number.isNaN(r.v) ? 0 : r.v) / max)).toFixed(1)}%"></i></td><td class="v">${r.t ?? num(r.v, 2)}</td></tr>`).join('')}</tbody></table>`;
  const table = (head, rows, o = {}) => `<div class="scroll"><table class="tb ${o.cls ?? ''}">${o.cap ? `<caption>${o.cap}</caption>` : ''}<thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.cls ?? ''}">${(r.c ?? r).map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* Registered access points keep their names, any other transmitter is known only by the end of its address. */
  const who = (v, ta, salt = 0) => { if (/^AP-/.test(ta)) return ta; const h = Core.hash(v, 77, salt, ...[...ta].map(c => c.charCodeAt(0))); return '…\u2060' + [h & 255, h >> 8 & 255].map(z => z.toString(16).padStart(2, '0')).join(':'); };
  /* Frames of one window, the way an analyser prints them. */
  function frames(row, n = 12) {
    const C = Core, f = C.framesAgain(row), ids = { deauth: [12, 10], auth: [11, 0, 2] };
    let sel = f; if (f.length > n) { const rare = f.filter(x => x.st !== 8), k = Math.min(n - 3, rare.length); const keep = new Set([...rare.slice(0, k), ...f.filter(x => x.st === 8).slice(0, n - k)]); sel = f.filter(x => keep.has(x)); }
    return `<div class="scroll"><table class="fr"><thead><tr><th>Час, с</th><th>Тип кадру</th><th>Номер</th><th>Рівень, дБм</th><th>Код</th><th>Кому</th></tr></thead><tbody>${sel.map(x => `<tr><td>${num(x.t, 3)}</td><td>${C.SUBNAME[x.st]}</td><td>${x.seq}</td><td>${Number.isNaN(x.rssi) ? 'немає' : num(x.rssi, 1)}</td><td>${x.reason ?? ''}</td><td>${x.dst === 'ff' ? 'усім' : x.dst === 'ap' ? 'точці' : 'клієнт ' + x.dst.slice(1)}</td></tr>`).join('')}</tbody></table></div><p class="hint">Показано ${sel.length} з ${f.length} ${plural(f.length, 'кадру', 'кадрів', 'кадрів')} цього вікна.</p>`;
  }

  /* ---------- Feedback ---------- */
  let tip;
  function tips() {
    tip = document.createElement('div'); tip.id = 'tip'; tip.hidden = true; document.body.append(tip);
    const show = e => { const t = e.target.closest?.('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; const b = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight; let x = Math.min(innerWidth - w - 8, Math.max(8, b.left + b.width / 2 - w / 2)), y = b.top - h - 8; if (y < 6) y = b.bottom + 8; tip.style.transform = `translate(${x}px,${y}px)`; };
    addEventListener('pointerover', show); addEventListener('focusin', show); addEventListener('scroll', () => { tip.hidden = true; }, true); addEventListener('keydown', e => { if (e.key === 'Escape') tip.hidden = true; });
  }
  /* Wide tables scroll sideways; the keyboard has to be able to do the same in every browser. */
  function scrollers(root) {
    let id = 0; const run = () => { id = 0; for (const e of $$('.scroll', root)) { const on = e.scrollWidth > e.clientWidth + 1; if (on === e.hasAttribute('tabindex')) continue; if (on) { e.tabIndex = 0; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Таблиця, яку можна гортати вбік'); } else for (const k of ['tabindex', 'role', 'aria-label']) e.removeAttribute(k); } }, ask = () => { id ||= requestAnimationFrame(run); };
    new MutationObserver(ask).observe(root, { childList: true, subtree: true }); addEventListener('resize', ask);
  }
  /* Resolved colour of a theme variable, for canvas drawing. */
  const ink = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const pause = (ms = 25) => new Promise(r => setTimeout(r, ms));
  /* Shows the message, lets the page repaint, then runs the work. steps may be an async generator. */
  async function busy(host, text, work) {
    if (typeof host === 'string') host = $(host);
    const box = document.createElement('div'); box.className = 'busy'; box.setAttribute('role', 'status'); box.innerHTML = `<div><b></b><i><u></u></i></div>`; $('b', box).textContent = text;
    host.classList.add('working'); host.append(box); await pause(40);
    try { return await work((t, p) => { if (t) $('b', box).textContent = t; if (p !== undefined) $('u', box).style.width = Math.round(100 * p) + '%'; return pause(12); }); }
    finally { box.remove(); host.classList.remove('working'); }
  }
  function say(text, kind = '') { const m = $('#toast'); if (!m) return; m.textContent = text; m.className = kind; m.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => { m.hidden = true; }, 5200); }

  /* ---------- Files: page download on a site, the viewer's own save where downloads are closed ---------- */
  let port = null, asked = null;
  function capability() { if (!asked) asked = (async () => { try { if (window.claude?.use) port = await window.claude.use('downloads'); } catch { port = null; } return port; })(); return asked; }
  async function save(name, text, type = 'application/json') {
    try {
      if (window.claude?.use) {
        const d = port ?? await Promise.race([capability(), pause(1500).then(() => null)]);
        if (!d) { await copy(text); say('Тут файл не зберігається, тому вміст скопійовано. Вставте його в текстовий файл ' + name + '.'); return; }
        await d.save({ filename: name, data: new Blob([text], { type }) }); say('Файл ' + name + ' збережено.'); return;
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Файл ' + name + ' збережено в завантаженнях.');
    } catch { say('Файл не збережено. Скористайтеся кнопкою «Скопіювати».', 'bad'); }
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); say('Скопійовано.'); return true; } catch { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } t.remove(); say(ok ? 'Скопійовано.' : 'Браузер не дозволив копіювання.', ok ? '' : 'bad'); return ok; } }

  return { $, $$, low, cap, esc, num, pct, plural, read, range, seg, list, select, field, val, radio, many, plot, line, shape, bars, table, who, frames, choose, scrollers, tips, pause, busy, say, save, copy, ticks, capability, ink };
})();
if (typeof module !== 'undefined') module.exports = UI;
