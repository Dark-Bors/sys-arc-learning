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
})();
