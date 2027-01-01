/* The campus plan. Signal contours are computed from the positions of the access points, like height lines on a map. */
const Plan = (() => {
  'use strict';
  const W = 760, H = 600;
  const AP = [[205, 150, 20], [430, 130, 20], [600, 235, 20], [250, 345, 20], [470, 395, 20]];
  const HOUSES = [
    { p: [[120, 90], [300, 90], [300, 190], [230, 190], [230, 160], [120, 160]], t: 'Surgery', x: 218, y: 124 },
    { p: [[370, 80], [520, 80], [520, 180], [370, 180]], t: 'Therapy', x: 445, y: 116 },
    { p: [[565, 190], [680, 190], [680, 300], [565, 300]], t: 'Laboratory', x: 622, y: 228 },
    { p: [[150, 300], [330, 300], [330, 390], [150, 390]], t: 'Admissions', x: 240, y: 334 },
    { p: [[410, 330], [540, 330], [540, 460], [470, 460], [470, 420], [410, 420]], t: 'Administration', x: 475, y: 366 }];
  const PIN = { 1: [436, 396], 2: [412, 148], 3: [506, 440], 4: [598, 268], 5: [268, 164], 6: [184, 360], 7: [180, 500], 8: [700, 116], 9: [512, 394], 10: [150, 126], 11: [128, 40], 12: [186, 40], 13: [244, 40], 14: [302, 40], 15: [360, 40], 16: [418, 40], 17: [476, 40] };
  const TREES = [[60, 230], [84, 250], [58, 262], [92, 282], [66, 300], [392, 214], [414, 226], [394, 240], [640, 34], [664, 48], [688, 32], [706, 52], [694, 350], [712, 374], [690, 392], [716, 410], [392, 512], [414, 530], [436, 512], [458, 530], [480, 512], [394, 294], [380, 312]];
  const level = (x, y) => { let s = 0; for (const [a, b, p] of AP) { const d = Math.max(8, Math.hypot(x - a, y - b)); s += Math.pow(10, (p - 31 * Math.log10(d / 8) - 40) / 10); } return 10 * Math.log10(s); };
  /* Marching squares: joins crossings of one level into short segments. */
  function contour(z) {
    const s = 12, g = []; for (let j = 0; j <= H / s; j++) { g[j] = []; for (let i = 0; i <= Math.ceil(W / s); i++) g[j][i] = level(i * s, j * s); }
    let d = ''; const at = (a, b) => (z - a) / (b - a);
    for (let j = 0; j < g.length - 1; j++) for (let i = 0; i < g[0].length - 1; i++) {
      const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], e = g[j + 1][i], k = (a > z) | (b > z) << 1 | (c > z) << 2 | (e > z) << 3; if (!k || k === 15) continue;
      const T = [i + at(a, b), j], R = [i + 1, j + at(b, c)], B = [i + at(e, c), j + 1], L = [i, j + at(a, e)], S = { 1: [[L, T]], 2: [[T, R]], 3: [[L, R]], 4: [[R, B]], 5: [[L, T], [R, B]], 6: [[T, B]], 7: [[L, B]], 8: [[B, L]], 9: [[T, B]], 10: [[T, R], [B, L]], 11: [[R, B]], 12: [[R, L]], 13: [[T, R]], 14: [[L, T]] }[k];
      for (const [p, q] of S) d += `M${(p[0] * s).toFixed(1)} ${(p[1] * s).toFixed(1)}L${(q[0] * s).toFixed(1)} ${(q[1] * s).toFixed(1)}`;
    }
    return d;
  }
  const poly = (p, dx = 0, dy = 0) => p.map(([x, y]) => `${x + dx},${y + dy}`).join(' ');
  function draw(state) {
    const lines = [-34, -40, -45, -49, -52.5, -55.5, -58, -60.5, -63].map(z => `<path class="iso" d="${contour(z)}"/>`).join('');
    return `<svg class="map" viewBox="0 0 ${W} ${H}" role="group" aria-label="Plan of the “Smereka” hospital with the modules of the range">
      ${lines}<path class="road" stroke-width="26" d="M-20 560H790M345 560V215M345 250H550M95 560V60M740 -20V560"/><path class="road" stroke-width="16" d="M95 60H345M550 250V480"/>
      ${TREES.map(([x, y]) => `<circle class="tree" cx="${x}" cy="${y}" r="13"/>`).join('')}
      <g>${[0, 1, 2, 3, 4, 5].map(i => `<path class="bay" d="M${130 + i * 32} 470v44"/>`).join('')}</g>
      ${HOUSES.map(h => `<polygon class="shade" points="${poly(h.p, 9, 10)}"/>`).join('')}${HOUSES.map(h => `<polygon class="bld" points="${poly(h.p)}"/>`).join('')}
      ${HOUSES.map(h => `<text class="bl" x="${h.x}" y="${h.y}" text-anchor="middle">${h.t}</text>`).join('')}
      <text class="lab" x="130" y="456">Parking lot</text><path class="wire" d="M128 40H476M274 40V90"/><text class="lab" x="514" y="48">on the roof</text><text class="lab" x="672" y="124" text-anchor="end">other hospitals</text><path class="bay" style="opacity:1" d="M700 160l-14 34M700 160l14 34M691 180h18"/>
      <circle class="ping" cx="250" cy="500" r="20"/><path class="foe" d="M250 480l20 20l-20 20l-20 -20z"/><text class="lab" x="250" y="543" text-anchor="middle">intruder</text>
      ${Object.entries(PIN).map(([n, [x, y]]) => { const s = state(+n); return `<a href="#post-${n}" aria-label="Module ${n}: ${UI.esc(s.name)}${s.done ? ', completed' : ''}"><g class="pin ${s.done ? 'done' : ''} ${s.next ? 'next' : ''}" style="transform-origin:${x}px ${y}px" data-tip="${UI.esc(s.name)}"><rect x="${x - 19}" y="${y - 19}" width="38" height="38" rx="2"/><text x="${x}" y="${y + 8}">${n}</text></g></a>`; }).join('')}</svg>`;
  }
  /* The same campus after dark, with the place where the direction finder heard a foreign transmitter. */
  const SPOT = { 'in the parking lot': [250, 500], 'at the entrance to Admissions': [240, 414], 'in the garden behind the laboratory': [702, 372], 'in the first-floor corridor of Surgery': [176, 128] };
  function night(spot) {
    const lines = [-34, -40, -45, -49, -52.5, -55.5, -58, -60.5, -63].map(z => `<path class="iso" d="${contour(z)}"/>`).join(''), q = SPOT[spot];
    return `<svg class="map dark" viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan of the hospital at night${spot ? ', unknown transmitter '+spot : ''}">
      ${lines}<path class="road" stroke-width="26" d="M-20 560H790M345 560V215M345 250H550M95 560V60M740 -20V560"/><path class="road" stroke-width="16" d="M95 60H345M550 250V480"/>
      ${TREES.map(([x, y]) => `<circle class="tree" cx="${x}" cy="${y}" r="13"/>`).join('')}<g>${[0, 1, 2, 3, 4, 5].map(i => `<path class="bay" d="M${130 + i * 32} 470v44"/>`).join('')}</g>
      ${HOUSES.map(h => `<polygon class="shade" points="${poly(h.p, 9, 10)}"/>`).join('')}${HOUSES.map(h => `<polygon class="bld" points="${poly(h.p)}"/>`).join('')}
      ${AP.map(([x, y]) => `<rect class="ap" x="${x - 6}" y="${y + 12}" width="12" height="12"/>`).join('')}
      ${HOUSES.map(h => `<text class="bl" x="${h.x}" y="${h.y}" text-anchor="middle">${h.t}</text>`).join('')}<text class="lab" x="130" y="456">Parking lot</text>
      ${q ? `<circle class="ping" cx="${q[0]}" cy="${q[1]}" r="20"/><path class="foe" d="M${q[0]} ${q[1] - 20}l20 20l-20 20l-20 -20z"/>` : ''}</svg>`;
  }
  return { draw, night, level, AP, W, H };
})();
if (typeof module !== 'undefined') module.exports = Plan;
