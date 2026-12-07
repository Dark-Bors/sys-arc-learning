/* C1 figures (weeks 4-10). All numbers are SIMULATED teaching values unless a page says otherwise. */
(() => {
const C = window.Course, { $, $$, esc } = C, W = C.widgets;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- W4: feedback loops in the drone network (36-month stock-and-flow model) ---------- */
// Same equations as the S2 lab runner (py-loops). Stocks: adopting hospitals A, fleet F, operating-hours share h, perceived lead time P.
function loopModel(p) {
  const H = 20, S = 26, out = [];
  let A = 2, F = 3, h = 1, P = 14, fleetAcc = 0;
  for (let m = 0; m <= 36; m++) {
    const lam = 1.2 * A, lamEff = lam / h;                         // requests/h; same daily demand squeezed into fewer hours
    const rho = Math.min(lamEff * S / (60 * F), 0.98);
    const wait = S * Math.pow(rho, Math.sqrt(2 * (F + 1)) - 1) / (2 * F * (1 - rho));   // Sakasegawa approximation, deterministic service
    const T = Math.min(13 + wait, 120);
    const complaints = lam * 24 * p.noise / 10;                      // per month, scaled; noise = 0 (none) to 3 (very sensitive)
    const hTarget = complaints > 20 ? Math.max(0.5, 1 - (complaints - 20) / 40) : 1;
    out.push({ m, A, F, T, rho, h, complaints });
    P += (T - P) / Math.max(1, p.delay);                             // perception delay (months)
    const attract = clamp((30 - P) / 15, 0, 1);
    A = clamp(A + 0.35 * A * (1 - A / H) * attract - (P > 40 ? 0.05 * A : 0), 0, H);
    fleetAcc += p.growth; while (fleetAcc >= 1) { F++; fleetAcc-- }
    h += (hTarget - h) / 3;                                          // 3-month regulatory delay
  }
  return out;
}
W.loops = el => {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:14px">
      <label>Drones added per month <b class="gv"></b><input type="range" class="g" min="0" max="1.5" step="0.25" value="0.25"></label>
      <label>Community noise sensitivity <b class="nv"></b><input type="range" class="n" min="0" max="3" step="1" value="1"></label>
      <label>Hospitals notice delivery times after <b class="dv"></b><input type="range" class="d" min="1" max="6" step="1" value="2"></label></div>
    <svg viewBox="0 0 640 250" style="width:100%;max-width:640px" role="img" aria-label="Hospitals, fleet and delivery time over 36 months"></svg>
    <div class="readout lr"></div><div class="cap lc"></div>`;
  const X = m => 50 + m * 15.5, YA = a => 220 - a * 9.5, YT = t => 220 - Math.min(t, 60) * 3.2;
  function draw() {
    const p = { growth: +$('.g', el).value, noise: +$('.n', el).value, delay: +$('.d', el).value };
    $('.gv', el).textContent = p.growth; $('.nv', el).textContent = ['none', 'low', 'medium', 'high'][p.noise]; $('.dv', el).textContent = p.delay + ' mo';
    const r = loopModel(p), path = f => r.map((o, i) => `${i ? 'L' : 'M'}${X(o.m).toFixed(1)} ${f(o).toFixed(1)}`).join('');
    let g = `<line x1="50" y1="220" x2="610" y2="220" stroke="var(--mute)"/><line x1="50" y1="20" x2="50" y2="220" stroke="var(--mute)"/>`;
    [0, 6, 12, 18, 24, 30, 36].forEach(m => g += `<text x="${X(m)}" y="236" font-size="11" text-anchor="middle" fill="var(--mute)">${m}</text>`);
    g += `<text x="330" y="249" font-size="11" text-anchor="middle" fill="var(--mute)">month</text>`;
    r.forEach(o => { if (o.h < 0.97) g += `<rect x="${X(o.m) - 7}" y="20" width="15.5" height="200" fill="var(--warnbg)"/>` });
    g += `<path d="${path(o => YA(o.A))}" stroke="var(--teal)" stroke-width="2.5" fill="none"/><path d="${path(o => YT(o.T))}" stroke="var(--warn)" stroke-width="2.5" fill="none"/><path d="${path(o => YA(o.F))}" stroke="var(--mute)" stroke-dasharray="5 4" stroke-width="1.5" fill="none"/>`;
    g += `<text x="56" y="30" font-size="12" fill="var(--teal)">hospitals using it (0–20)</text><text x="56" y="45" font-size="12" fill="var(--warn)">delivery time, min (0–60)</text><text x="56" y="60" font-size="12" fill="var(--mute)">fleet (dashed)</text>`;
    $('svg', el).innerHTML = g;
    const e = r[36], peakT = Math.max(...r.map(o => o.T)), restricted = r.filter(o => o.h < 0.97).length;
    $('.lr', el).innerHTML = `<div><b>${e.A.toFixed(1)}</b>hospitals at month 36</div><div><b>${e.T.toFixed(0)} min</b>delivery time at 36</div><div><b>${peakT.toFixed(0)} min</b>worst month</div><div><b>${restricted}</b>months with noise limits</div>`;
    const dom = e.h < 0.97 ? 'B2 (noise → restricted hours → congestion) is active.' : e.T > 25 ? 'B1 (congestion) has stopped growth: hospitals see slow deliveries and stop joining.' : e.A > 18 ? 'R1 (word of mouth) ran until the market was full: the limit is the number of hospitals.' : 'R1 (word of mouth) is still driving growth.';
    $('.lc', el).innerHTML = `${dom} Shaded months: noise restrictions cut operating hours, so the same daily demand is squeezed into fewer hours. SIMULATED model with made-up parameters: it shows structure, not a forecast.`;
  }
  el.addEventListener('input', draw); draw();
};

/* ---------- W5: concept builder (function → form), checked for consistency ---------- */
// Public examples are from operators' own pages as cited in the W5 lesson; qualitative only.
W.formfn = el => {
  const V = { fw: 'Fixed-wing', mr: 'Multirotor', hy: 'Hybrid VTOL (lift + cruise motors)' };
  const H = { para: 'Parachute drop', teth: 'Lower on a tether while hovering', land: 'Land on a station at the site' };
  const N = { hub: 'Hub-and-spoke (central hubs)', p2p: 'Point-to-point between site stations' };
  const opt = o => Object.entries(o).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px">
     <label>Vehicle form<br><select class="v">${opt(V)}</select></label>
     <label>Hand-over at the hospital<br><select class="h">${opt(H)}</select></label>
     <label>Network form<br><select class="n">${opt(N)}</select></label></div>
   <div class="ffout" style="margin-top:12px"></div><div class="cap">Qualitative teaching aid. "Closest public example" uses operators' own public pages (see the worked example); it is not an endorsement or a full description.</div>`;
  const internal = {
    fw: ['launch (catapult or similar)', 'recover the aircraft (no hover)', 'cruise efficiently'],
    mr: ['take off and land vertically', 'hover', 'cruise (short range)'],
    hy: ['take off and land vertically', 'hover', 'transition to wing-borne cruise'],
    para: ['release payload', 'slow the payload (parachute)', 'keep the drop zone clear'],
    teth: ['hold hover above the site', 'winch payload down and up', 'detect tether snag and release'],
    land: ['land precisely on a pad', 'swap or unload payload', 'charge or swap battery at the site'],
    hub: ['stage, pack and launch at the hub', 'return to hub'],
    p2p: ['host a station at each site', 'route between any two sites'] };
  const example = (v, h, n) =>
    v === 'fw' && h === 'para' && n === 'hub' ? 'Zipline Platform 1: fixed-wing, parachute delivery from 60–80 ft, distribution hubs (Zipline fact sheet, 2023).' :
    v === 'hy' && h === 'teth' && n === 'hub' ? 'Wing: vertical lift plus separate cruise motors, order lowered on a tether, staff load at a pickup station (Wing technology page). Zipline Platform 2 also lowers on a tether (fact sheet).' :
    h === 'land' && n === 'p2p' ? 'Matternet: landing station at the customer site with a platform at 2.1 m, no central hub (Matternet station page).' : 'None in this lesson’s three operators. That is not a flaw: it may be white space, or there may be a reason nobody does it.';
  function draw() {
    const v = $('.v', el).value, h = $('.h', el).value, n = $('.n', el).value, issues = [];
    if (v === 'fw' && h !== 'para') issues.push(`A fixed-wing aircraft cannot hover, so it cannot ${h === 'teth' ? 'hold position over a tether' : 'land on a small station pad'}. The concept is inconsistent.`);
    if (h === 'para' && n === 'p2p') issues.push('Point-to-point means every site hosts a station, yet a parachute drop never needs the drone to stop there. Who launches the next flight?');
    if (v === 'mr' && n === 'hub') issues.push('Not wrong, but a multirotor cruises inefficiently, so hub-and-spoke service radius shrinks. Check range against your hospital map.');
    const fns = [...internal[v], ...internal[h], ...internal[n]];
    $('.ffout', el).innerHTML = `<p style="margin:0 0 6px"><b>Concept:</b> transport the medical item (operand) by air using a ${V[v].toLowerCase()}, hand it over by ${H[h].toLowerCase()}, organised as ${N[n].toLowerCase()}.</p>
      <p style="margin:0 0 6px"><b>Internal functions this concept creates</b> (each needs form, so each costs mass, money or risk):</p>
      <ul style="margin:0 0 6px">${fns.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
      ${issues.map(i => `<div class="why" style="margin:6px 0">${esc(i)}</div>`).join('')}
      <p style="margin:6px 0 0"><b>Closest public example:</b> ${esc(example(v, h, n))}</p>`;
  }
  el.addEventListener('change', draw); draw();
};

/* ---------- W6: structural complexity C = C1 + C2·C3 (Sinha & de Weck form) ---------- */
// Same components, teaching alphas/betas and edges as the S2 runner (py-cx). Eigenvalues by Jacobi rotation.
function symEig(M) {
  const n = M.length, A = M.map(r => r.slice());
  for (let sw = 0; sw < 60; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) off += A[i][j] ** 2;
    if (off < 1e-18) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-15) continue;
      const th = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(th), s = Math.sin(th);
      for (let k = 0; k < n; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b }
      for (let k = 0; k < n; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b }
    }
  }
  return A.map((r, i) => r[i]);
}
C.symEig = symEig;
W.complexity = el => {
  const comp = [['drone', 5], ['battery+charger', 2], ['hub', 3], ['dispatch sw', 4], ['UTM/USS', 3], ['pilot station', 2], ['hospital station', 3], ['lab system', 2]];
  const ix = Object.fromEntries(comp.map((c, i) => [c[0], i])), n = comp.length;
  const E = [ // [a, b, beta, in dispatch-centred preset]
    ['drone', 'battery+charger', .2, 1], ['drone', 'hub', .2, 1], ['drone', 'hospital station', .4, 1], ['drone', 'dispatch sw', .4, 1],
    ['dispatch sw', 'UTM/USS', .2, 1], ['dispatch sw', 'pilot station', .2, 1], ['dispatch sw', 'hospital station', .1, 1], ['dispatch sw', 'lab system', .2, 1],
    ['hub', 'battery+charger', .1, 1], ['hub', 'dispatch sw', .1, 1],
    ['drone', 'UTM/USS', .4, 0], ['drone', 'pilot station', .4, 0], ['hospital station', 'lab system', .2, 0], ['pilot station', 'UTM/USS', .2, 0], ['hub', 'hospital station', .1, 0], ['drone', 'lab system', .2, 0]];
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><button class="pc">Dispatch-centred</button><button class="pp">Point-to-point</button><button class="ps">Star only</button></div>
    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;margin-top:8px">
    <svg viewBox="0 0 300 260" style="width:300px;max-width:100%" role="img" aria-label="Components and interfaces"></svg>
    <div class="el" style="flex:1;min-width:220px;font-size:13px;line-height:1.5">${E.map((e, i) => `<label style="display:block;break-inside:avoid"><input type="checkbox" data-i="${i}"${e[3] ? ' checked' : ''}> ${e[0]} – ${e[1]} <span style="color:var(--mute)">β ${e[2]}</span></label>`).join('')}</div></div>
    <div class="readout cr"></div><div class="cap">C1 = Σα (component complexity), C2 = Σβ over interfaces (both directions), C3 = graph energy / n. α (1–5) and β (0.1 simple, 0.2 moderate, 0.4 hard) are teaching estimates, not calibrated values.</div>`;
  const P = comp.map((c, i) => [150 + 105 * Math.cos(i / n * 2 * Math.PI - Math.PI / 2), 128 + 100 * Math.sin(i / n * 2 * Math.PI - Math.PI / 2)]);
  const boxes = () => $$('.el input', el);
  function draw() {
    const on = boxes().filter(b => b.checked).map(b => E[+b.dataset.i]);
    const A = comp.map(() => Array(n).fill(0)); on.forEach(e => { A[ix[e[0]]][ix[e[1]]] = A[ix[e[1]]][ix[e[0]]] = 1 });
    const C1 = comp.reduce((s, c) => s + c[1], 0), C2 = 2 * on.reduce((s, e) => s + e[2], 0), C3 = symEig(A).reduce((s, x) => s + Math.abs(x), 0) / n;
    let g = on.map(e => { const a = P[ix[e[0]]], b = P[ix[e[1]]]; return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${e[2] > .3 ? 'var(--warn)' : 'var(--teal)'}" stroke-width="${1 + e[2] * 6}"/>` }).join('');
    g += comp.map((c, i) => `<circle cx="${P[i][0]}" cy="${P[i][1]}" r="${6 + c[1] * 2}" fill="var(--paper)" stroke="var(--ink)"/><text x="${P[i][0]}" y="${P[i][1] + (P[i][1] > 128 ? 26 : -18)}" font-size="11" text-anchor="middle" fill="var(--ink)">${c[0]}</text>`).join('');
    $('svg', el).innerHTML = g;
    $('.cr', el).innerHTML = `<div><b>${on.length}</b>interfaces</div><div><b>${C1.toFixed(0)}</b>C1 parts</div><div><b>${C2.toFixed(2)}</b>C2 interfaces</div><div><b>${C3.toFixed(3)}</b>C3 topology</div><div><b>${(C1 + C2 * C3).toFixed(2)}</b>C total</div>`;
  }
  const preset = f => { boxes().forEach(b => b.checked = f(E[+b.dataset.i])); draw() };
  $('.pc', el).onclick = () => preset(e => !!e[3]);
  $('.pp', el).onclick = () => preset(() => true);
  $('.ps', el).onclick = () => preset(e => e[0] === 'dispatch sw' || e[1] === 'dispatch sw');
  el.addEventListener('change', draw); draw();
};
/* ---------- W7: architecture decisions, sensitivity vs connectivity ---------- */
// Same decisions and couplings as the S2 runner (py-decide). Sensitivities are teaching estimates the learner adjusts.
C.decisions = [
  ['D1', 'Vehicle type', 'fixed-wing / multirotor / hybrid VTOL', 5], ['D2', 'Hand-over', 'parachute / tether / land at station', 4],
  ['D3', 'Network form', 'hub-and-spoke / point-to-point / mixed', 4], ['D4', 'Energy', 'swap battery / charge in place', 2],
  ['D5', 'Pilot ratio', 'one pilot per drone / one pilot, many drones', 5], ['D6', 'Detect and avoid', 'onboard sensors / ground surveillance / procedures only', 4],
  ['D7', 'Command link', 'cellular / dedicated radio / satellite', 3], ['D8', 'Payload box', 'one standard box / mission-specific boxes', 2],
  ['D9', 'Dispatch software', 'build / buy', 2], ['D10', 'Airspace connection', 'through a USS provider / become a USS', 2]];
C.couplings = [['D1','D2','hand-over needs hover'], ['D1','D3','range sets hub radius'], ['D1','D4','battery size and access'], ['D1','D6','sensor mass, speed'], ['D1','D7','range vs link coverage'], ['D1','D8','payload volume'],
  ['D2','D3','station at each site'], ['D2','D8','box must survive drop or latch'], ['D3','D4','where charging happens'], ['D3','D9','dispatch model'],
  ['D5','D6','many drones per pilot needs DAA'], ['D5','D7','link reliability per pilot'], ['D5','D9','supervision software'], ['D6','D10','airspace data as DAA input'], ['D9','D10','dispatch talks to USS']];
W.decisions = el => {
  const D = C.decisions, conn = id => C.couplings.filter(c => c[0] === id || c[1] === id).length;
  el.innerHTML = `<svg viewBox="0 0 500 250" style="width:100%;max-width:560px" role="img" aria-label="Decisions by sensitivity and connectivity"></svg>
    <details style="margin-top:6px"><summary>Adjust sensitivity estimates (1–5)</summary><div style="font-size:13px">${D.map((d, i) => `<label style="display:flex;gap:8px;align-items:center"><span style="width:150px">${d[0]} ${d[1]}</span><input type="range" min="1" max="5" step="1" value="${d[3]}" data-i="${i}" style="flex:1"><b class="sv">${d[3]}</b></label>`).join('')}</div></details>
    <div class="dord" style="font-size:14px;margin-top:8px"></div>
    <div style="font-size:13px;color:var(--mute);margin-top:4px">${D.map(d => `<b>${d[0]}</b> ${esc(d[1])}`).join(' · ')}</div>
    <div class="cap">x: connectivity = number of other decisions it is coupled to. y: sensitivity = how much it moves delivery time, cost and risk (your estimate). Decide the top-right first.</div>`;
  function draw() {
    const s = $$('input[type=range]', el).map(r => +r.value);
    $$('.sv', el).forEach((b, i) => b.textContent = s[i]);
    const X = c => 40 + c * 68, Y = v => 232 - v * 42;
    let g = `<rect x="${X(3)}" y="10" width="${X(6.4) - X(3)}" height="${Y(3) - 10}" fill="var(--warnbg)"/><text x="${X(3) + 6}" y="${Y(3) - 6}" font-size="11" fill="var(--warn)">decide first</text>
      <line x1="40" y1="225" x2="490" y2="225" stroke="var(--mute)"/><line x1="40" y1="10" x2="40" y2="225" stroke="var(--mute)"/>
      <text x="265" y="249" font-size="11" text-anchor="middle" fill="var(--mute)">connectivity</text><text x="14" y="120" font-size="11" fill="var(--mute)" transform="rotate(-90 14 120)" text-anchor="middle">sensitivity</text>`;
    const grp = {};
    D.forEach((d, i) => { const k = conn(d[0]) + ':' + s[i]; (grp[k] = grp[k] || []).push(d) });
    Object.entries(grp).forEach(([k, ds]) => { const [c, v] = k.split(':').map(Number);
      g += `<circle cx="${X(c)}" cy="${Y(v)}" r="5" fill="var(--teal)"/><text x="${X(c)}" y="${Y(v) - 9}" font-size="11" text-anchor="middle" fill="var(--ink)"><title>${ds.map(d => d[1] + ': ' + d[2]).join('\n')}</title>${ds.map(d => d[0]).join(', ')}</text>` });
    [1, 2, 3, 4, 5].forEach(v => g += `<text x="34" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="var(--mute)">${v}</text>`);
    [0, 1, 2, 3, 4, 5, 6].forEach(c => g += `<text x="${X(c)}" y="236" font-size="10" text-anchor="middle" fill="var(--mute)">${c}</text>`);
    $('svg', el).innerHTML = g;
    const order = D.map((d, i) => [d, s[i] * conn(d[0])]).sort((a, b) => b[1] - a[1]);
    $('.dord', el).innerHTML = `<b>Suggested order</b> (sensitivity × connectivity): ${order.map(o => `${o[0][0]} ${esc(o[0][1])}`).join(' → ')}`;
  }
  el.addEventListener('input', draw); draw();
};
/* ---------- W8: morphological matrix + AI-style generation of 20 concepts ---------- */
// Rows and rules match the S2 runner and week 7 (simplified teaching constraints).
const MORPH = [['Vehicle', ['fixed-wing', 'multirotor', 'hybrid VTOL']], ['Hand-over', ['parachute', 'tether', 'land at station']],
  ['Network', ['hub-and-spoke', 'point-to-point', 'mixed']], ['Energy', ['swap battery', 'charge in place']],
  ['Pilots', ['1 per drone', '1 for many']], ['Detect & avoid', ['onboard', 'ground surveillance', 'procedures only']]];
C.morphWhy = v => {   // v = array of option indexes; returns reason string or ''
  if (v[0] === 0 && v[1] !== 0) return 'fixed-wing cannot hover for a tether or a station landing';
  if (v[1] === 0 && v[2] === 1) return 'parachute drop with no hub: who relaunches the aircraft?';
  if (v[4] === 1 && v[5] === 2) return 'one pilot for many drones cannot rely on procedures alone';
  if (v[0] === 0 && v[3] === 1 && v[2] !== 0) return 'fixed-wing charging needs launch and recovery, assumed only at hubs';
  return '';
};
W.morph = el => {
  let pick = [2, 1, 0, 0, 1, 0], list = [];
  el.innerHTML = `<table class="stack mm" style="font-size:14px"></table><div class="mres" style="margin:8px 0"></div>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="pri g20">Generate 20 concepts</button><span class="kept" style="color:var(--mute);font-size:14px"></span></div>
    <ol class="glist" style="font-size:14px;margin-top:8px"></ol>
    <div class="cap">Click a cell to choose an option per row. "Generate 20" samples like a careless generator would, without checking the rules, so you can practise pruning. The rules are simplified teaching constraints.</div>`;
  const name = v => v.map((o, r) => MORPH[r][1][o]).join(' · ');
  function draw() {
    $('.mm', el).innerHTML = MORPH.map((r, i) => `<tr><th style="width:120px">${r[0]}</th>${r[1].map((o, j) => `<td data-r="${i}" data-o="${j}" style="cursor:pointer;${pick[i] === j ? 'background:var(--tealbg,#e3f1ef);font-weight:600' : ''}">${o}</td>`).join('')}${r[1].length < 3 ? '<td></td>' : ''}</tr>`).join('');
    const why = C.morphWhy(pick);
    $('.mres', el).innerHTML = why ? `<div class="why" style="margin:0"><b>Infeasible:</b> ${esc(why)}.</div>` : `<b>Concept:</b> ${esc(name(pick))}`;
    $('.glist', el).innerHTML = list.map((v, i) => { const w = C.morphWhy(v); return `<li><label><input type="checkbox" data-k="${i}"> ${esc(name(v))}</label>${w ? ` <span style="color:var(--warn)">(${esc(w)})</span>` : ''}</li>` }).join('');
    count();
  }
  const count = () => { const n = $$('.glist input:checked', el).length; $('.kept', el).textContent = list.length ? `${list.length} generated, ${list.filter(v => C.morphWhy(v)).length} infeasible, you kept ${n}${n > 3 ? ': prune to 3' : ''}` : '' };
  el.addEventListener('click', e => { const td = e.target.closest('td[data-r]'); if (td) { pick[+td.dataset.r] = +td.dataset.o; draw() } });
  el.addEventListener('change', count);
  $('.g20', el).onclick = () => { const seen = new Set(); list = [];
    // a generator biased towards popular options, as LLMs often are: first option of each row twice as likely
    while (list.length < 20) { const v = MORPH.map(r => { const w = r[1].map((_, j) => j === 0 ? 2 : 1), s = w.reduce((a, b) => a + b); let x = Math.random() * s; return w.findIndex(q => (x -= q) < 0) });
      const k = v.join(); if (!seen.has(k)) { seen.add(k); list.push(v) } }
    draw() };
  draw();
};
/* ---------- W9: component DSM, clustering and change propagation ---------- */
// Same components, likelihoods and propagation rule as the S2 runner (py-dsm). Teaching estimates.
W.dsm = el => {
  const parts = ['dispatch sw', 'payload box', 'hub charger', 'flight ctrl', 'battery', 'landing stn', 'airframe', 'C2 radio', 'propulsion', 'DAA sensor'];
  const mods = [['payload box', 'airframe', 'propulsion', 'battery'], ['flight ctrl', 'C2 radio', 'DAA sensor'], ['hub charger', 'landing stn', 'dispatch sw']];
  const L0 = [['payload box', 'airframe', .6], ['payload box', 'propulsion', .7], ['payload box', 'landing stn', .5], ['airframe', 'propulsion', .5], ['airframe', 'flight ctrl', .3], ['airframe', 'landing stn', .4],
    ['propulsion', 'battery', .6], ['propulsion', 'flight ctrl', .4], ['battery', 'hub charger', .6], ['battery', 'airframe', .3], ['battery', 'landing stn', .3], ['flight ctrl', 'dispatch sw', .2], ['flight ctrl', 'C2 radio', .2],
    ['C2 radio', 'dispatch sw', .3], ['DAA sensor', 'flight ctrl', .5], ['DAA sensor', 'airframe', .3], ['DAA sensor', 'battery', .2], ['landing stn', 'dispatch sw', .2], ['hub charger', 'dispatch sw', .1], ['dispatch sw', 'landing stn', .1]];
  el.innerHTML = `<div class="row" style="gap:12px;flex-wrap:wrap;font-size:14px"><label>Change starts in <select class="st">${parts.map(p => `<option${p === 'payload box' ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
    <label><input type="checkbox" class="cl"> Cluster into modules</label><label><input type="checkbox" class="sd"> Standard landing interface (station no longer depends on airframe or payload box)</label></div>
    <div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:8px"><div class="grid" style="overflow:auto"></div><div class="prop" style="flex:1;min-width:220px;font-size:13px"></div></div>
    <div class="cap">Read a row as "this part is affected by changes in the column part". Bars: likelihood each part must change, combined over paths up to 4 steps, assuming paths are independent. Likelihoods are teaching estimates.</div>`;
  function draw() {
    const std = $('.sd', el).checked, L = L0.filter(e => !(std && e[1] === 'landing stn' && (e[0] === 'airframe' || e[0] === 'payload box')));
    const order = $('.cl', el).checked ? mods.flat() : parts, start = $('.st', el).value, has = (a, b) => L.some(e => e[0] === a && e[1] === b);
    const mOf = c => mods.findIndex(m => m.includes(c)), cs = 22;
    let g = `<svg width="${110 + cs * 10}" height="${70 + cs * 10}" style="font:11px Inter" role="img" aria-label="Design structure matrix">`;
    order.forEach((c, j) => g += `<text transform="translate(${110 + j * cs + 15} 66) rotate(-60)" fill="var(--mute)">${c}</text>`);
    order.forEach((a, i) => { g += `<text x="104" y="${70 + i * cs + 15}" text-anchor="end" fill="var(--ink)">${a}</text>`;
      order.forEach((b, j) => { const inMod = $('.cl', el).checked && mOf(a) === mOf(b);
        g += `<rect x="${110 + j * cs}" y="${70 + i * cs}" width="${cs - 1}" height="${cs - 1}" fill="${a === b ? 'var(--ink)' : inMod ? 'var(--tealbg)' : 'var(--paper)'}" stroke="var(--rule)"/>`;
        if (has(b, a)) g += `<circle cx="${110 + j * cs + cs / 2}" cy="${70 + i * cs + cs / 2}" r="5" fill="${inMod ? 'var(--teal)' : 'var(--warn)'}"/>` }) });
    $('.grid', el).innerHTML = g + '</svg>';
    let P = Object.fromEntries(parts.map(c => [c, c === start ? 1 : 0]));
    for (let s = 0; s < 4; s++) P = Object.fromEntries(parts.map(b => [b, b === start ? 1 : 1 - L.filter(e => e[1] === b).reduce((q, e) => q * (1 - P[e[0]] * e[2]), 1)]));
    const rows = parts.filter(c => c !== start).sort((a, b) => P[b] - P[a]);
    $('.prop', el).innerHTML = `<b>If ${esc(start)} changes:</b>` + rows.map(c => `<div style="display:flex;align-items:center;gap:6px;margin:3px 0"><span style="width:90px">${c}</span><span style="height:10px;width:${Math.round(P[c] * 140)}px;background:${P[c] > .5 ? 'var(--warn)' : 'var(--teal)'}"></span><span>${P[c].toFixed(2)}</span></div>`).join('');
  }
  el.addEventListener('change', draw); draw();
};
/* ---------- W10: architecture description coverage (concerns × views) ---------- */
W.adcheck = el => {
  const V = [['V1', 'Context and loops', 'wk 4'], ['V2', 'Function and form', 'wk 5'], ['V3', 'Decomposition and complexity', 'wk 6'], ['V4', 'Decisions (ADRs)', 'wk 7'], ['V5', 'Concept selection', 'wk 8'], ['V6', 'Modules and change', 'wk 9']];
  const K = [['Lab manager', 'Samples arrive usable in time', ['V1', 'V2', 'V5']], ['Regulator', 'Risk to people on the ground', ['V4', 'V5']], ['Executive', 'Cost per delivery', ['V3', 'V5']],
    ['Hospital facilities', 'Equipment and space on site', ['V2', 'V6']], ['Community', 'Noise and flight frequency', ['V1']], ['Operations manager', 'Staffing and pilots', ['V4']], ['Hospital IT', 'Integration with lab systems', ['V3', 'V6']]];
  el.innerHTML = `<div style="font-size:14px">Tick the views you have finished:</div><div class="row vs" style="flex-wrap:wrap;gap:6px 14px;font-size:14px">${V.map(v => `<label><input type="checkbox" value="${v[0]}" checked> ${v[0]} ${v[1]} <span style="color:var(--mute)">(${v[2]})</span></label>`).join('')}</div>
    <table class="stack" style="font-size:13px;margin-top:8px"><thead><tr><th>Stakeholder</th><th>Concern</th>${V.map(v => `<th title="${v[1]}">${v[0]}</th>`).join('')}<th>Covered?</th></tr></thead><tbody class="cb"></tbody></table>
    <div class="readout ar"></div><div class="cap">A view "addresses" a concern when a stakeholder could answer their question by reading it. The mapping here is a starting point; your own AD will differ.</div>`;
  function draw() {
    const on = new Set($$('.vs input:checked', el).map(i => i.value));
    let gaps = 0;
    $('.cb', el).innerHTML = K.map(k => { const ok = k[2].some(v => on.has(v)); if (!ok) gaps++;
      return `<tr><td>${k[0]}</td><td>${k[1]}</td>${V.map(v => `<td style="text-align:center">${k[2].includes(v[0]) ? (on.has(v[0]) ? '●' : '○') : ''}</td>`).join('')}<td style="color:${ok ? 'var(--teal)' : 'var(--warn)'}">${ok ? 'yes' : 'GAP'}</td></tr>` }).join('');
    $('.ar', el).innerHTML = `<div><b>${on.size}/6</b>views finished</div><div><b>${K.length - gaps}/${K.length}</b>concerns covered</div><div><b>${gaps}</b>gaps</div>`;
  }
  el.addEventListener('change', draw); draw();
};
})();
