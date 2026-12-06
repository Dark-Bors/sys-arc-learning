/* C2 figures (weeks 11-16). Regulatory facts are as verified on the dates the lessons state; check current status before relying on them. */
(() => {
const C = window.Course, { $, $$, esc } = C, W = C.widgets;

/* ---------- W11: V-model mapped to an approval path (US or EU) ---------- */
// Same stages and evidence as the S2 runner (py-vpath).
C.vStages = [['concept', 'Concept of operations'], ['req', 'Requirements'], ['arch', 'Architecture'], ['design', 'Detailed design'], ['build', 'Build and code'],
  ['unit', 'Unit verification'], ['integ', 'Integration verification'], ['sys', 'System verification'], ['valid', 'Validation in operation']];
C.vEvidence = {
  US: [['ConOps and operating area', 'concept'], ['Safety risk assessment of the operation', 'arch'], ['Aircraft and system description', 'design'], ['Operations manual and procedures', 'design'],
    ['Training programme and crew records', 'build'], ['Test and demonstration flights', 'sys'], ['Proving operations observed by the authority', 'valid']],
  EU: [['ConOps (SORA step 1)', 'concept'], ['Ground and air risk classes, mitigations (SORA)', 'arch'], ['Containment and system description', 'design'], ['Operations manual and emergency response plan', 'design'],
    ['Evidence for operational safety objectives (OSOs)', 'sys'], ['Crew training and competence', 'build'], ['Operational authorisation from the national authority', 'valid']]};
W.vpath = el => {
  el.innerHTML = `<div class="row" style="gap:12px;font-size:14px"><label><input type="radio" name="vr" value="US" checked> United States (FAA)</label><label><input type="radio" name="vr" value="EU"> European Union (EASA rules, national authority)</label></div>
    <svg viewBox="0 0 640 300" style="width:100%;max-width:660px" role="img" aria-label="V-model with approval evidence"></svg><div class="vnote" style="font-size:14px"></div>
    <div class="cap">Click a stage. Status as verified on 6 Dec 2026: FAA Part 108 (BVLOS) was still a proposed rule awaiting final publication; US delivery operators fly under Part 135 certificates with waivers and exemptions. EU operations of this kind fall in the "specific" category: an operational authorisation based on a risk assessment such as SORA. Check current status before you rely on it.</div>`;
  let sel = 'arch';
  function draw() {
    const reg = $('input[name=vr]:checked', el).value, S = C.vStages, ev = C.vEvidence[reg];
    const pos = i => i < 5 ? [12 + i * 62, 30 + i * 52] : [12 + i * 62, 30 + (8 - i) * 52];
    let g = `<path d="${S.map((s, i) => (i ? 'L' : 'M') + (pos(i)[0] + 61) + ' ' + (pos(i)[1] + 14)).join('')}" stroke="var(--rule)" stroke-width="3" fill="none"/>`;
    S.forEach((s, i) => { const [x, y] = pos(i), n = ev.filter(e => e[1] === s[0]).length;
      g += `<g data-s="${s[0]}" style="cursor:pointer"><rect x="${x}" y="${y}" width="122" height="28" rx="6" fill="${sel === s[0] ? 'var(--teal)' : 'var(--paper)'}" stroke="var(--teal)"/><text x="${x + 61}" y="${y + 18}" font-size="10.5" text-anchor="middle" fill="${sel === s[0] ? 'var(--paper)' : 'var(--ink)'}">${s[1]}</text>${n ? `<circle cx="${x + 120}" cy="${y}" r="8" fill="var(--warn)"/><text x="${x + 120}" y="${y + 4}" font-size="10" text-anchor="middle" fill="#fff">${n}</text>` : ''}</g>` });
    g += `<text x="20" y="292" font-size="11" fill="var(--mute)">left: define and design · right: verify and validate · orange: approval evidence produced at that stage</text>`;
    $('svg', el).innerHTML = g;
    const here = ev.filter(e => e[1] === sel), st = S.find(s => s[0] === sel)[1];
    $('.vnote', el).innerHTML = `<b>${esc(st)}</b> produces for the ${reg === 'US' ? 'FAA' : 'national authority'}: ${here.length ? here.map(e => esc(e[0])).join('; ') : 'no submission item directly, but evidence that later items rely on'}.`;
  }
  el.addEventListener('click', e => { const g = e.target.closest('g[data-s]'); if (g) { sel = g.dataset.s; draw() } });
  el.addEventListener('change', draw); draw();
};
/* ---------- W12: stakeholder needs in tension ---------- */
// Teaching satisfaction functions (0-100), not survey data. Same functions as the S2 runner (py-needs).
C.stakeSat = (p) => {   // p: hours (12-24), direct (0 roads only .. 1 direct over homes), alt (60-120 m), ratio (drones per pilot 1-10)
  const T = 14 + 10 * (1 - p.direct);                                  // one-way minutes, teaching
  return {
    'Lab manager': Math.round(100 * (0.5 * (p.hours - 12) / 12 + 0.5 * Math.max(0, Math.min(1, (30 - T) / 12)))),
    'Remote pilot': Math.round(100 * Math.max(0, 1 - (p.ratio - 1) / 7) * (p.hours > 20 ? 0.8 : 1)),
    'Regulator': Math.round(100 * (0.6 * (1 - p.direct) + 0.4 * Math.max(0, 1 - (p.ratio - 1) / 9))),
    'Neighbour': Math.round(100 * (0.4 * (1 - p.direct) + 0.3 * (p.alt - 60) / 60 + 0.3 * (p.hours <= 16 ? 1 : (24 - p.hours) / 8))),
    _T: T };
};
W.stake = el => {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;font-size:14px">
    <label>Operating hours <b class="hv"></b><input type="range" class="h" min="12" max="24" step="2" value="16"></label>
    <label>Route: roads only ↔ direct over homes <b class="dv"></b><input type="range" class="d" min="0" max="1" step="0.25" value="0.5"></label>
    <label>Cruise height <b class="av"></b><input type="range" class="a" min="60" max="120" step="10" value="90"></label>
    <label>Drones per pilot <b class="rv"></b><input type="range" class="r" min="1" max="10" step="1" value="3"></label></div>
    <div class="sbars" style="margin-top:10px"></div><div class="readout sr"></div>
    <div class="cap">Satisfaction scores are teaching functions that show the shape of the tensions, not survey data. Your role-play interviews replace them with real statements.</div>`;
  function draw() {
    const p = { hours: +$('.h', el).value, direct: +$('.d', el).value, alt: +$('.a', el).value, ratio: +$('.r', el).value };
    $('.hv', el).textContent = p.hours + ' h/day'; $('.dv', el).textContent = Math.round(p.direct * 100) + ' % direct'; $('.av', el).textContent = p.alt + ' m'; $('.rv', el).textContent = p.ratio;
    const s = C.stakeSat(p), names = Object.keys(s).filter(k => k[0] !== '_');
    $('.sbars', el).innerHTML = names.map(n => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:14px"><span style="width:110px">${n}</span><span style="height:14px;width:${s[n] * 2.4}px;background:${s[n] < 40 ? 'var(--warn)' : 'var(--teal)'}"></span><b>${s[n]}</b></div>`).join('');
    const min = Math.min(...names.map(n => s[n]));
    $('.sr', el).innerHTML = `<div><b>${s._T.toFixed(0)} min</b>one-way flight</div><div><b>${min}</b>least satisfied</div><div><b>${names.filter(n => s[n] < 40).length}</b>below 40</div>`;
  }
  el.addEventListener('input', draw); draw();
};
/* ---------- W13: requirement checker (rules after NASA SE Handbook Appendix C) ---------- */
// Same rules as the S2 runner (py-reqlint).
C.reqRules = [
  ['no "shall"', 'Use "shall" for binding requirements (Appendix C: shall, will, should have distinct meanings).', r => !/\bshall\b/i.test(r)],
  ['vague term', 'Unverifiable or open-ended wording. Replace with a number and a condition.', r => /\b(fast|quick|robust|user[- ]friendly|easy|flexible|adequate|sufficient|minimi[sz]e|maximi[sz]e|as appropriate|etc\.?|but not limited to)\b/i.test(r)],
  ['and/or', 'Ambiguous: does it mean both, either, or one of them?', r => /\band\/or\b/i.test(r)],
  ['TBD', 'Open value. Use TBR with a best estimate and an owner, or resolve it.', r => /\bTBD\b/.test(r)],
  ['negative statement', 'State what the system shall do where possible; keep genuine prohibitions.', r => /\bshall not\b/i.test(r)],
  ['two thoughts', 'One requirement, one thought. Split it.', r => (r.match(/\bshall\b/gi) || []).length > 1],
  ['passive voice', 'Say who or what performs the action.', r => /\bshall be \w+ed\b/i.test(r)]];
W.reqlint = el => {
  const EX = ['The drone shall be fast and robust.', 'The system shall deliver urgent samples to the lab within 30 minutes of the request (95th percentile).',
    'The dispatch software shall log every flight and shall alert the pilot on lost link.', 'The system should minimise noise.', 'The drone shall carry a payload of TBD kg.', 'Landing stations shall be inspected daily.'];
  el.innerHTML = `<label style="font-size:14px">Try an example <select class="ex" style="max-width:100%">${EX.map(e => `<option>${esc(e)}</option>`).join('')}</select></label>
    <textarea class="rq" rows="3" style="width:100%;margin-top:8px" aria-label="Requirement text"></textarea><div class="rout" style="font-size:14px;margin-top:6px"></div>
    <div class="cap">A rule checker catches wording problems fast. It cannot tell whether a requirement is right, necessary or verifiable in practice; that is your review. Session 2 measures how often it is wrong.</div>`;
  const ta = $('.rq', el);
  function draw() {
    const r = ta.value, hits = C.reqRules.filter(x => x[2](r));
    $('.rout', el).innerHTML = !r.trim() ? '' : hits.length ? hits.map(h => `<div class="why" style="margin:4px 0"><b>${esc(h[0])}.</b> ${esc(h[1])}</div>`).join('') : '<div style="color:var(--teal)"><b>No rule fired.</b> Now ask: is it necessary, feasible, traceable to a need, and how will it be verified?</div>';
  }
  $('.ex', el).onchange = () => { ta.value = $('.ex', el).value; draw() };
  ta.addEventListener('input', draw); ta.value = EX[0]; draw();
};
/* ---------- W14: N-squared chart with interface risk ranking ---------- */
// Same elements, flows and scores as the S1 runner (py-n2). Scores are teaching judgements.
C.n2Elems = ['Drone', 'Hub', 'Dispatch', 'Pilot stn', 'USS', 'Hospital'];
C.n2Flows = [ // from, to, what, type, complexity, novelty, criticality, organisations, standard exists
  ['Drone', 'Pilot stn', 'telemetry, health, video', 'info', 2, 2, 3, 1, 1], ['Pilot stn', 'Drone', 'commands, route upload, abort', 'info', 2, 2, 3, 1, 1],
  ['Drone', 'Hub', 'returned drone, used battery, flight log', 'matter', 1, 1, 2, 1, 0], ['Hub', 'Drone', 'charged battery, loaded box', 'energy', 2, 2, 2, 1, 0],
  ['Dispatch', 'Hub', 'mission order: drone, box, departure time', 'info', 1, 2, 2, 1, 0], ['Hub', 'Dispatch', 'drone and battery availability', 'info', 1, 2, 2, 1, 0],
  ['Dispatch', 'Pilot stn', 'mission plan and route', 'info', 2, 2, 3, 1, 0], ['Pilot stn', 'Dispatch', 'mission status', 'info', 1, 1, 2, 1, 0],
  ['Dispatch', 'USS', 'operational intent (planned volume, times)', 'info', 2, 3, 2, 3, 1], ['USS', 'Dispatch', 'intent accepted or rejected, constraints', 'info', 2, 3, 3, 3, 1],
  ['Pilot stn', 'USS', 'position reports for conformance', 'info', 2, 3, 2, 3, 1], ['Hospital', 'Dispatch', 'delivery request with priority', 'info', 2, 2, 2, 3, 0],
  ['Dispatch', 'Hospital', 'ETA and arrival notice', 'info', 1, 2, 2, 3, 0], ['Drone', 'Hospital', 'box hand-over at the landing station', 'mechanical', 3, 3, 3, 2, 0],
  ['Hospital', 'Drone', 'pad clear signal, landing guidance', 'info', 2, 3, 3, 2, 0]];
C.n2Risk = (f, std) => f[4] * (std && f[8] ? 1 : f[5]) * f[6] * f[7];
W.n2 = el => {
  const E = C.n2Elems, F = C.n2Flows, n = E.length, s = 52, o = 70;
  el.innerHTML = `<label style="font-size:14px"><input type="checkbox" class="std"> Adopt published standards where they exist (USS, pilot link)</label>
    <svg viewBox="0 0 ${o + n * s + 6} ${o + n * s + 6}" style="width:100%;max-width:420px" role="img" aria-label="N-squared chart"></svg>
    <div class="n2note" style="font-size:14px;min-height:3em"></div><ol class="n2top" style="font-size:14px;margin:6px 0 0 18px"></ol>
    <div class="cap">Row = producer, column = consumer: read a cell as "row sends to column". Colour = risk score (complexity × novelty × criticality × organisations), teaching judgements on a 1 to 3 scale. Click a cell.</div>`;
  let sel = F[13];
  function draw() {
    const std = $('.std', el).checked, rk = F.map(f => [C.n2Risk(f, std), f]).sort((a, b) => b[0] - a[0]);
    let g = '';
    E.forEach((e, i) => { g += `<text x="${o - 6}" y="${o + i * s + s / 2 + 4}" font-size="11" text-anchor="end">${e}</text><text x="${o + i * s + 14}" y="${o - 6}" font-size="11" text-anchor="start" transform="rotate(-40 ${o + i * s + 14} ${o - 6})">${e}</text>` });
    E.forEach((a, i) => E.forEach((b, j) => {
      const x = o + j * s, y = o + i * s, f = F.find(f => f[0] === a && f[1] === b);
      if (i === j) { g += `<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" fill="var(--ink)"/>`; return }
      if (!f) { g += `<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" fill="var(--paper)" stroke="var(--rule)"/>`; return }
      const r = C.n2Risk(f, std), hot = r >= 36 ? 'var(--warn)' : r >= 12 ? '#e9b949' : 'var(--teal)';
      g += `<g data-f="${F.indexOf(f)}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" fill="${hot}" stroke="${f === sel ? 'var(--ink)' : 'none'}" stroke-width="3"/><text x="${x + s / 2 - 1}" y="${y + s / 2 + 4}" font-size="13" text-anchor="middle" fill="#fff" font-weight="700">${r}</text></g>`;
    }));
    $('svg', el).innerHTML = g;
    $('.n2note', el).innerHTML = `<b>${esc(sel[0])} → ${esc(sel[1])}</b> (${sel[3]}): ${esc(sel[2])}. Complexity ${sel[4]} × novelty ${std && sel[8] ? '1 (standard)' : sel[5]} × criticality ${sel[6]} × organisations ${sel[7]} = <b>${C.n2Risk(sel, std)}</b>.`;
    $('.n2top', el).innerHTML = rk.slice(0, 5).map(([r, f]) => `<li>${r}: ${esc(f[0])} → ${esc(f[1])}, ${esc(f[2])}</li>`).join('');
  }
  el.addEventListener('click', e => { const g = e.target.closest('g[data-f]'); if (g) { sel = F[+g.dataset.f]; draw() } });
  el.addEventListener('change', draw); draw();
};
/* ---------- W15: fault matrix and V&V method allocation ---------- */
// Same cells, costs and confidence as the S1 runner (py-vvplan). Teaching estimates.
C.fmPhases = ['pre-flight', 'take-off', 'cruise', 'approach', 'landing'];
C.fmFaults = { 'C2 link loss': [0, 1, 2, 3, 4], 'battery brownout': [1, 2, 3, 4], 'clock drift': [0, 2], 'USS timeout': [0, 2], 'GNSS degraded': [1, 2, 3, 4], 'pad blocked': [3, 4] };
C.fmHaz = ['battery brownout|1', 'battery brownout|2', 'battery brownout|3', 'battery brownout|4', 'C2 link loss|3', 'C2 link loss|4', 'GNSS degraded|3', 'GNSS degraded|4'];
C.fmMethod = { '-': [0, 0], sim: [2, 0.6], HIL: [6, 0.75], flight: [20, 0.9] };
W.faultmx = el => {
  const P = C.fmPhases, Fz = C.fmFaults, M = C.fmMethod, cells = Object.entries(Fz).flatMap(([f, ps]) => ps.map(p => f + '|' + p));
  const presets = { 'Balanced': () => { const b = {}; cells.forEach(c => b[c] = /brownout|link/.test(c) ? 'HIL' : 'sim'); ['C2 link loss|2', 'GNSS degraded|2', 'pad blocked|4', 'battery brownout|2'].forEach(c => b[c] = 'flight'); return b },
    'Flight-test everything': () => Object.fromEntries(cells.map(c => [c, 'flight'])), 'Simulation only': () => Object.fromEntries(cells.map(c => [c, 'sim'])), 'Clear': () => ({}) };
  let plan = presets['Balanced']();
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:6px">${Object.keys(presets).map(k => `<button class="btn ghost" data-p="${k}">${k}</button>`).join('')}</div>
    <div class="fmgrid" style="overflow-x:auto;margin-top:8px"></div><div class="readout fmr"></div>
    <div class="cap">Click a cell to cycle: none, sim, HIL, flight. Orange border: injecting this fault in real flight needs a closed test range (flight cost doubles). Hours and confidence are teaching estimates. Budget line: 200 h.</div>`;
  const cost = c => { const m = plan[c] || '-'; return M[m][0] * (m === 'flight' && C.fmHaz.includes(c) ? 2 : 1) };
  function draw() {
    const col = { '-': 'var(--paper)', sim: '#9fd3c7', HIL: 'var(--teal)', flight: 'var(--ink)' };
    $('.fmgrid', el).innerHTML = `<table style="border-collapse:separate;border-spacing:3px;font-size:12px"><tr><th></th>${P.map(p => `<th style="font-weight:600">${p}</th>`).join('')}</tr>` +
      Object.keys(Fz).map(f => `<tr><th style="text-align:right;font-weight:600;padding-right:6px">${f}</th>${P.map((p, i) => { const c = f + '|' + i;
        if (!Fz[f].includes(i)) return '<td style="background:transparent"></td>';
        const m = plan[c] || '-'; return `<td data-c="${c}" style="cursor:pointer;min-width:64px;text-align:center;padding:7px 4px;border-radius:5px;background:${col[m]};color:${m === 'HIL' || m === 'flight' ? '#fff' : 'var(--ink)'};outline:${C.fmHaz.includes(c) ? '2px solid var(--warn)' : '1px solid var(--rule)'}">${m === '-' ? 'none' : m}</td>` }).join('')}</tr>`).join('') + '</table>';
    const hrs = cells.reduce((a, c) => a + cost(c), 0), cov = cells.filter(c => plan[c] && plan[c] !== '-').length;
    const conf = cells.reduce((a, c) => a + M[plan[c] || '-'][1], 0) / cells.length, fl = cells.filter(c => plan[c] === 'flight').length;
    $('.fmr', el).innerHTML = `<div><b>${cov}/${cells.length}</b>cells covered</div><div><b style="color:${hrs > 200 ? 'var(--warn)' : 'inherit'}">${hrs} h</b>effort (budget 200)</div><div><b>${conf.toFixed(2)}</b>mean confidence</div><div><b>${fl}</b>flight tests</div>`;
  }
  el.addEventListener('click', e => { const b = e.target.closest('[data-p]'), td = e.target.closest('td[data-c]');
    if (b) { plan = presets[b.dataset.p](); draw() }
    if (td) { const o = ['-', 'sim', 'HIL', 'flight'], c = td.dataset.c; plan[c] = o[(o.indexOf(plan[c] || '-') + 1) % 4]; draw() } });
  draw();
};
/* ---------- W16: SORA 2.5 ground risk and SAIL ---------- */
// Tables 2, 5 and 7 of JARUS SORA 2.5 Main Body (13.05.2024), as in the S1 runner (py-sora). Read 6 Dec 2026.
C.soraCols = ['1 m / 25 m/s', '3 m / 35 m/s', '8 m / 75 m/s', '20 m / 120 m/s', '40 m / 200 m/s'];
C.soraIgrc = { 'controlled ground area': [1, 1, 2, 3, 3], '< 5': [2, 3, 4, 5, 6], '< 50': [3, 4, 5, 6, 7], '< 500': [4, 5, 6, 7, 8], '< 5,000': [5, 6, 7, 8, 9], '< 50,000': [6, 7, 8, 9, 10], '> 50,000': [7, 8, null, null, null] };
C.soraMit = { 'M1(A) sheltering': { low: -1, medium: -2 }, 'M1(B) operational restrictions': { medium: -1, high: -2 }, 'M1(C) ground observation': { low: -1 }, 'M2 impact dynamics reduced': { medium: -1, high: -2 } };
C.soraSail = { 2: ['I', 'II', 'IV', 'VI'], 3: ['II', 'II', 'IV', 'VI'], 4: ['III', 'III', 'IV', 'VI'], 5: ['IV', 'IV', 'IV', 'VI'], 6: ['V', 'V', 'V', 'VI'], 7: ['VI', 'VI', 'VI', 'VI'] };
C.sora = (col, band, mits, arc) => {
  const i = C.soraCols.indexOf(col), igrc = C.soraIgrc[band][i];
  if (igrc == null) return { igrc: null, grc: null, out: 'outside SORA scope' };
  let grc = igrc; mits.forEach(([m, l]) => grc += C.soraMit[m][l]);
  grc = Math.max(grc, C.soraIgrc['controlled ground area'][i]);
  if (grc > 7) return { igrc, grc, out: 'final GRC above 7: certified category' };
  return { igrc, grc, sail: C.soraSail[Math.max(grc, 2)]['abcd'.indexOf(arc)] };
};
W.sora = el => {
  const sel = (cls, opts, v) => `<select class="${cls}">${opts.map(o => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
  el.innerHTML = `<div style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;font-size:14px;align-items:center">
    <span>Drone (max dimension / speed)</span>${sel('col', C.soraCols, '3 m / 35 m/s')}
    <span>Population density (people/km²)</span>${sel('pop', Object.keys(C.soraIgrc), '< 5,000')}
    ${Object.entries(C.soraMit).map(([m, lv], k) => `<span>${m}</span>${sel('m' + k, ['none', ...Object.keys(lv)], k === 1 || k === 3 ? 'medium' : 'none')}`).join('')}
    <span>Residual air risk class</span>${sel('arc', ['ARC-a', 'ARC-b', 'ARC-c', 'ARC-d'], 'ARC-b')}</div>
    <div class="readout sr16" style="margin-top:10px"></div>
    <div class="cap">Tables 2, 5 and 7 of JARUS SORA 2.5 (Main Body, 13 May 2024). Mitigations apply in numerical order and cannot take the final GRC below the controlled-ground-area value; above 7 is the certified category. The ARC comes from the decision tree and the authority, not from this menu. A teaching tool, not an assessment.</div>`;
  function draw() {
    const mits = Object.keys(C.soraMit).map((m, k) => [m, $('.m' + k, el).value]).filter(x => x[1] !== 'none');
    const r = C.sora($('.col', el).value, $('.pop', el).value, mits, $('.arc', el).value.slice(-1));
    $('.sr16', el).innerHTML = `<div><b>${r.igrc ?? '–'}</b>intrinsic GRC</div><div><b>${r.grc ?? '–'}</b>final GRC</div><div><b style="color:${r.sail ? 'inherit' : 'var(--warn)'}">${r.sail ? 'SAIL ' + r.sail : esc(r.out)}</b>${r.sail ? 'sets OSO robustness' : ''}</div>`;
  }
  el.addEventListener('change', draw); draw();
};
})();
