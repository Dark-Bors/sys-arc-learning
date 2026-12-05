/* F0 week 3 figures: a fast FIFO c-server drone simulation with a Gantt strip and fleet sweep, the M/D/1 knee, and a mutation bench for simulator bugs. */
(() => {
const C = window.Course, { $, $$, esc } = C, W = C.widgets;

/* Same synthetic example as lab/dronesim.py example_config(). SIMULATED values. */
const EX = { H: ['H1', 'H2', 'H3', 'H4', 'H5'], d: [4, 7.5, 11, 15, 18], lam: [.8, .6, .5, .3, .3], v: 80, load: 3, drop: 2, swap: 4, days: 7, warm: 24 };
const COL = ['#0b5d63', '#2a8f8f', '#5cc3c9', '#b4540a', '#f0a050'];
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
const mission = (c, i) => c.load + 2 * 60 * c.d[i] / c.v + c.drop + c.swap, leadFree = (c, i) => c.load + 60 * c.d[i] / c.v + c.drop;
const rho = (c, n, k) => c.lam.reduce((a, l, i) => a + k * l * mission(c, i), 0) / (60 * n);
/* FIFO with n identical drones: each request, in arrival order, takes the drone that frees first. Exact for FIFO and deterministic missions. */
function simulate(c, n, k, seed, keep) {
  const r = rng(seed), T = c.days * 1440, req = [];
  c.lam.forEach((l, i) => { const rate = k * l / 60; if (!rate) return; let t = 0; for (;;) { t += -Math.log(1 - r()) / rate; if (t > T) break; req.push([t, i]) } });
  req.sort((a, b) => a[0] - b[0]);
  const free = new Array(n).fill(0), leads = [], waits = [], bars = []; let busy = 0;
  for (const [t, i] of req) {
    let j = 0; for (let q = 1; q < n; q++) if (free[q] < free[j]) j = q;
    const s = Math.max(t, free[j]), m = mission(c, i); free[j] = s + m; if (s + m <= T) busy += m;
    if (t >= c.warm * 60) { waits.push(s - t); leads.push(s - t + leadFree(c, i)) }
    if (keep && s < keep) bars.push([j, s, m, i, s - t]);
  }
  leads.sort((a, b) => a - b); const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
  return { lead: mean(leads), p95: leads[Math.floor(.95 * (leads.length - 1))] || 0, wait: mean(waits), util: busy / (n * T), n: leads.length, bars };
}
function reps(c, n, k, R = 20, seed = 42) {
  const xs = Array.from({ length: R }, (_, i) => simulate(c, n, k, seed + i)), f = key => { const v = xs.map(x => x[key]), m = v.reduce((a, b) => a + b, 0) / R, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (R - 1)); return [m, 2.093 * sd / Math.sqrt(R)] };
  return { lead: f('lead'), p95: f('p95'), wait: f('wait'), util: f('util') };
}
C.w03 = { EX, simulate, reps, rho, mission };

/* ---------- the simulation figure ---------- */
W.dessim = el => {
  el.innerHTML = `<div class="row" style="gap:18px;flex-wrap:wrap"><label>Drones <b class="nv"></b><input type="range" class="n" min="1" max="6" value="3"></label><label>Demand × <b class="kv"></b><input type="range" class="k" min="0.5" max="3.5" step="0.25" value="1"></label><button class="pri go">Run 20 replications</button></div>
    <div class="readout"><div><b class="rho">–</b>offered ρ (hand)</div><div><b class="ut">–</b>utilisation (sim)</div><div><b class="ml">–</b>mean lead, min</div><div><b class="pp">–</b>p95 lead, min</div></div>
    <div class="scroll"><svg class="gantt" role="img" aria-label="Drone schedule, first 8 hours"></svg></div>
    <div class="cap">First 8 hours of one replication after warm-up. Each row is a drone; each bar a mission (load, out, drop, back, swap), coloured by hospital. A red tick marks a request that had to wait. ${EX.H.map((h, i) => `<span style="color:${COL[i]}">■</span> ${h} ${EX.d[i]} km`).join(' · ')}.</div>
    <div class="sweep"></div>
    <div class="cap">SIMULATED demand and distances (the lab's example). Readout: mean ± 95 % half-width over 20 replications; table: means of 10 replications. 7 days each, first 24 h discarded.</div>`;
  const n = () => +$('.n', el).value, k = () => +$('.k', el).value;
  function hand() { $('.nv', el).textContent = n(); $('.kv', el).textContent = k().toFixed(2); const r = rho(EX, n(), k()); $('.rho', el).textContent = r.toFixed(3); $('.rho', el).style.color = r >= 1 ? 'var(--warn)' : ''; }
  function gantt() {
    const N = n(), s = simulate(EX, N, k(), 42, EX.warm * 60 + 480), t0 = EX.warm * 60, Wd = 760, px = (Wd - 60) / 480, rowH = 22, H = 24 + N * rowH + 18;
    let g = ''; for (let h = 0; h <= 8; h++) g += `<line x1="${60 + h * 60 * px}" y1="14" x2="${60 + h * 60 * px}" y2="${H - 16}" stroke="var(--rule)"/><text x="${60 + h * 60 * px}" y="${H - 4}" font-size="10" text-anchor="middle" fill="var(--mute)">+${h} h</text>`;
    for (let j = 0; j < N; j++) g += `<text x="4" y="${24 + j * rowH + 14}" font-size="11" fill="var(--mute)">drone ${j + 1}</text>`;
    s.bars.filter(b => b[1] + b[2] > t0).forEach(([j, st, m, i, w]) => { const x = 60 + Math.max(0, st - t0) * px, x2 = 60 + Math.min(480, st + m - t0) * px; if (x2 <= 60) return; g += `<rect x="${x}" y="${24 + j * rowH + 3}" width="${Math.max(1, x2 - x - 1)}" height="${rowH - 6}" rx="3" fill="${COL[i]}"><title>${EX.H[i]} · ${m.toFixed(1)} min mission${w > .01 ? ' · waited ' + w.toFixed(1) + ' min' : ''}</title></rect>${w > .01 && st - t0 >= 0 ? `<rect x="${x - 1}" y="${24 + j * rowH}" width="2" height="${rowH}" fill="var(--warn)"/>` : ''}` });
    const sv = $('.gantt', el); sv.setAttribute('width', Wd); sv.setAttribute('height', H); sv.setAttribute('viewBox', `0 0 ${Wd} ${H}`); sv.innerHTML = g;
  }
  function run() {
    const r = reps(EX, n(), k()), f = ([m, h], d = 1) => `${m.toFixed(d)}<small style="font-size:12px"> ±${h.toFixed(d)}</small>`;
    $('.ut', el).innerHTML = f(r.util, 3); $('.ml', el).innerHTML = f(r.lead); $('.pp', el).innerHTML = f(r.p95);
    const rows = [1, 2, 3, 4, 5, 6].map(N => { const q = rho(EX, N, k()); if (q >= 1) return `<tr><td class="n">${N}</td><td class="n" style="color:var(--warn)">${q.toFixed(2)}</td><td colspan="3" style="color:var(--warn)">unstable: the queue grows without limit</td></tr>`; const x = reps(EX, N, k(), 10); return `<tr${N === n() ? ' style="background:var(--tealbg)"' : ''}><td class="n">${N}</td><td class="n">${q.toFixed(2)}</td><td class="n">${x.wait[0].toFixed(1)}</td><td class="n">${x.lead[0].toFixed(1)}</td><td class="n">${x.p95[0].toFixed(1)}</td></tr>` });
    $('.sweep', el).innerHTML = `<table class="stack" style="margin-top:12px"><thead><tr><th class="n">Drones</th><th class="n">ρ</th><th class="n">Mean wait</th><th class="n">Mean lead</th><th class="n">p95 lead</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
    gantt();
  }
  el.addEventListener('input', () => { hand(); gantt() }); $('.go', el).onclick = run; hand(); run();
};

/* ---------- the knee ---------- */
W.knee = el => {
  el.innerHTML = `<label>Utilisation ρ <b class="rv"></b><input type="range" class="r" min="0.05" max="0.97" step="0.01" value="0.5" style="width:100%"></label><svg viewBox="0 0 640 260" style="width:100%;max-width:640px" role="img" aria-label="Mean wait versus utilisation"></svg><div class="cap kc"></div>`;
  const X = r => 50 + r * 570, Y = w => 230 - Math.min(w, 10) * 21;
  function draw() {
    const r = +$('.r', el).value, wq = x => x / (2 * (1 - x)); $('.rv', el).textContent = r.toFixed(2);
    let p = '', q = ''; for (let x = 0; x <= .975; x += .005) { p += `${p ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(wq(x)).toFixed(1)}`; q += `${q ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(x / (1 - x)).toFixed(1)}` }
    let g = `<line x1="50" y1="230" x2="620" y2="230" stroke="var(--mute)"/><line x1="50" y1="20" x2="50" y2="230" stroke="var(--mute)"/>`;
    [0, .2, .4, .6, .8, 1].forEach(t => g += `<text x="${X(t)}" y="246" font-size="11" text-anchor="middle" fill="var(--mute)">${t}</text>`);
    [0, 2, 4, 6, 8, 10].forEach(t => g += `<text x="44" y="${Y(t) + 4}" font-size="11" text-anchor="end" fill="var(--mute)">${t}</text>`);
    g += `<rect x="${X(.7)}" y="20" width="${X(.8) - X(.7)}" height="210" fill="var(--warnbg)"/><text x="${X(.75)}" y="34" font-size="11" text-anchor="middle" fill="var(--warn)">knee</text>`;
    g += `<path d="${q}" stroke="var(--mute)" stroke-dasharray="4 4" fill="none" stroke-width="1.5"/><path d="${p}" stroke="var(--teal)" fill="none" stroke-width="2.5"/>`;
    g += `<circle cx="${X(r)}" cy="${Y(wq(r))}" r="6" fill="var(--warn)"/><text x="330" y="258" font-size="11" text-anchor="middle" fill="var(--mute)">utilisation ρ</text><text x="14" y="125" font-size="11" fill="var(--mute)" transform="rotate(-90 14 125)">mean wait / service time</text>`;
    $('svg', el).innerHTML = g;
    $('.kc', el).innerHTML = `M/D/1 (deterministic missions, solid): W<sub>q</sub> = ρ·S / 2(1−ρ) = <b>${wq(r).toFixed(2)} × S</b>. M/M/1 (random service times, dashed) is twice that. From ρ = 0.5 to 0.9 the wait grows ninefold; the extra drone you skip to save money is paid for in the tail.`;
  }
  el.addEventListener('input', draw); draw();
};

/* ---------- mutation bench: AI-style simulator bugs vs the lab's tests ---------- */
W.mutsim = el => {
  const T = ['test_flight_time_by_hand', 'test_mission_and_lead_time_by_hand', 'test_offered_utilisation_by_hand', 'test_example_config_is_stable', 'test_config_rejects_bad_input (4 cases)', 'test_same_seed_same_result_different_seed_different_result', 'test_no_queue_means_lead_time_equals_formula', 'test_simulated_utilisation_matches_offered_load', 'test_mm1_wait_time_matches_theory', 'test_littles_law_on_the_queue', 'test_more_drones_never_worse_on_average', 'test_replicate_returns_mean_and_halfwidth'];
  const B = [
    ['Drone released at drop, before the flight back', { 7: 'F', 8: 'F' }, 'The classic non-crashing DES bug. Utilisation and the M/D/1 wait both come out too low. Note Little\'s law still holds: it is true for any consistent system, so it cannot catch a wrong system.'],
    ['Busy time added twice per mission', { 7: 'F' }, 'Only the utilisation-vs-offered-load test notices. Without a theory comparison this would ship.'],
    ['mission_min forgets the battery swap', { 1: 'F', 2: 'F', 7: 'F' }, 'Hand-computed values catch it at once, and the simulation (which still waits for the swap) no longer agrees with the formula.'],
    ['Warm-up filter uses delivery time, not request time', {}, 'Every test passes: the bias is tiny and inside the 10 % tolerances. Only a code review against the spec ("discard requests that arrive before…") finds it. Tolerances are a design decision.'],
    ['Each hospital gets its own generator with the same seed', {}, 'Every test passes, but all five hospitals now send requests at the same instants: perfectly correlated bursts that inflate p95. No test checks independence. Write one: arrival times at two hospitals must differ.'],
    ['Config accepts a warm-up longer than the run', { 4: 'F' }, 'Input validation catches it. Without it, the summary would average zero records and report nonsense.']
  ];
  el.innerHTML = `<div class="chips">${B.map((b, i) => `<label class="chip"><input type="checkbox" data-b="${i}"> ${esc(b[0])}</label>`).join('')}</div>
    <div class="scroll"><table class="tb"><thead><tr><th>Test in lab/tests/test_dronesim.py</th><th class="n">Result</th></tr></thead><tbody></tbody></table></div>
    <pre class="tbo" style="margin:8px 0 0;padding:8px 12px;border-radius:8px;background:var(--code);color:var(--codeink);font:13px 'JetBrains Mono'"></pre><div class="cap tbw"></div>`;
  function draw() {
    const on = $$('[data-b]', el).filter(x => x.checked).map(x => +x.dataset.b), res = T.map((t, i) => on.some(b => B[b][1][i]) ? 'F' : 'P');
    $('tbody', el).innerHTML = T.map((t, i) => `<tr><td><code>${t}</code></td><td class="n" style="color:${res[i] === 'P' ? 'var(--ok)' : 'var(--warn)'};font-weight:600">${res[i] === 'P' ? 'PASSED' : 'FAILED'}</td></tr>`).join('');
    const f = res.reduce((a, x, i) => a + (x === 'F' ? (i === 4 ? 4 : 1) : 0), 0); $('.tbo', el).textContent = `$ python -m pytest -q tests\n${f ? f + ' failed, ' : ''}${15 - f} passed in 1.02s`;
    $('.tbw', el).innerHTML = on.length ? on.map(b => `<b>${esc(B[b][0])}.</b> ${esc(B[b][2])}`).join('<br>') : 'Tick a bug that an AI pair-programmer could plausibly write. Which tests catch it? Two of them pass everything.';
  }
  el.addEventListener('change', draw); draw();
};
})();
