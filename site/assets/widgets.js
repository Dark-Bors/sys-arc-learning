/* Interactive figures used by lesson fragments (data-w="name") and the assignment checkers. */
(() => {
const C = window.Course, { $, $$, esc, store } = C, W = C.widgets;

/* ===== F0 W1: drone hub on a synthetic region ===== */
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 };
const SITES = []; for (let i = 0; i < 10; i++) { const a = rnd() * 6.283, r = 3 + rnd() * 9; SITES.push({ x: 35 + Math.cos(a) * r, y: 25 + Math.sin(a) * r * .8 }) } for (let i = 0; i < 14; i++) SITES.push({ x: 4 + rnd() * 62, y: 4 + rnd() * 42 });
const HUB0 = { x: 35, y: 25 }, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const covered = (r, h = HUB0) => SITES.filter(s => dist(s, h) <= r).length;
W.hubmap = el => {
  el.innerHTML = `<svg viewBox="0 0 700 500" role="img" aria-label="Synthetic region with 24 hospital sites and a drone hub with its range circle" style="width:100%;height:auto;display:block;touch-action:none"></svg>
  <div class="row" style="margin-top:8px"><label>One-way range <b class="rv">15 km</b></label><input type="range" min="5" max="40" value="15" aria-label="Range"><button class="rs">Reset hub</button></div>
  <div class="readout"><div><b class="cv">0</b>sites reachable direct</div><div><b class="cp">0 %</b>of 24</div><div><b class="md">0 km</b>median pair distance</div></div>
  <div class="cap">Drag the hub. 24 synthetic sites, not real data. At an assumed 60 km/h cruise, 15 km is about 15 minutes.</div>`;
  const svg = $('svg', el), rng = $('input', el); let hub = { ...HUB0 }, drag = false;
  const pairs = []; for (let i = 0; i < 24; i++) for (let j = i + 1; j < 24; j++) pairs.push(dist(SITES[i], SITES[j])); pairs.sort((a, b) => a - b);
  const med = (pairs[pairs.length / 2 - 1] + pairs[pairs.length / 2]) / 2;
  function draw() {
    const r = +rng.value, S = 10, n = covered(r, hub);
    $('.rv', el).textContent = r + ' km'; $('.cv', el).textContent = n; $('.cp', el).textContent = Math.round(n / 24 * 100) + ' %'; $('.md', el).textContent = med.toFixed(1) + ' km';
    let g = `<rect width="700" height="500" fill="var(--bg)"/><circle cx="350" cy="250" r="130" fill="var(--tealbg)" opacity=".55"/>`;
    for (let x = 0; x <= 700; x += 100) g += `<line x1="${x}" y1="0" x2="${x}" y2="500" stroke="var(--rule)" stroke-width=".6"/>`;
    for (let y = 0; y <= 500; y += 100) g += `<line x1="0" y1="${y}" x2="700" y2="${y}" stroke="var(--rule)" stroke-width=".6"/>`;
    g += `<text x="350" y="395" text-anchor="middle" font-size="13" fill="var(--mute)" font-family="Inter">city</text><circle cx="${hub.x * S}" cy="${hub.y * S}" r="${r * S}" fill="var(--teal)" fill-opacity=".1" stroke="var(--teal)" stroke-dasharray="6 5"/>`;
    SITES.forEach(s => { if (dist(s, hub) <= r) g += `<line x1="${hub.x * S}" y1="${hub.y * S}" x2="${s.x * S}" y2="${s.y * S}" stroke="var(--teal)" stroke-opacity=".45"/>` });
    SITES.forEach(s => { const c = dist(s, hub) <= r ? 'var(--teal)' : 'var(--mute)'; g += `<g transform="translate(${s.x * S},${s.y * S})"><rect x="-9" y="-9" width="18" height="18" rx="4" fill="var(--bg)" stroke="${c}" stroke-width="1.5"/><path d="M-5 0H5M0 -5V5" stroke="${c}" stroke-width="2.4"/></g>` });
    g += `<g transform="translate(${hub.x * S},${hub.y * S})" style="cursor:grab"><circle r="26" fill="transparent"/><path d="M0-17L15-8.5V8.5L0 17L-15 8.5V-8.5Z" fill="var(--teal)"/><path d="M-6 0H6M0-6V6" stroke="var(--bg)" stroke-width="2.4"/></g><text x="${hub.x * S}" y="${hub.y * S + 34}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--teal)" font-family="Inter">hub</text>`;
    g += `<g font-family="Inter" font-size="12" fill="var(--mute)"><line x1="20" y1="480" x2="120" y2="480" stroke="var(--mute)" stroke-width="2"/><text x="70" y="472" text-anchor="middle">10 km</text></g>`;
    svg.innerHTML = g;
  }
  const toKm = e => { const p = svg.getBoundingClientRect(); return { x: Math.max(0, Math.min(70, (e.clientX - p.left) / p.width * 70)), y: Math.max(0, Math.min(50, (e.clientY - p.top) / p.height * 50)) } };
  svg.addEventListener('pointerdown', e => { if (dist(toKm(e), hub) < 4) { drag = true; svg.setPointerCapture(e.pointerId) } });
  svg.addEventListener('pointermove', e => { if (drag) { hub = toKm(e); draw() } });
  svg.addEventListener('pointerup', () => drag = false);
  rng.addEventListener('input', draw); $('.rs', el).onclick = () => { hub = { ...HUB0 }; draw() }; draw();
};

/* ===== F0 W1: notebook hidden state ===== */
W.notebook = el => {
  const CELLS = [
    { src: 'sites = load_sites("region.json")   # 24 sites', run: k => { k.sites = 24 } },
    { src: 'range_km = 20', run: k => { k.range_km = 20 } },
    { src: 'range_km = range_km * 0.8   # keep 20 % wind reserve', run: k => { if (k.range_km === undefined) throw "NameError: name 'range_km' is not defined"; k.range_km = +(k.range_km * .8).toFixed(2) } },
    { src: 'reach = covered(sites, range_km)\nprint(reach, "sites within", range_km, "km")', run: k => { if (k.sites === undefined) throw "NameError: name 'sites' is not defined"; if (k.range_km === undefined) throw "NameError: name 'range_km' is not defined"; k.reach = covered(k.range_km); return `${k.reach} sites within ${k.range_km} km` } }
  ];
  el.innerHTML = `<div class="nb"><div class="cells"></div><div><div class="kernel"></div><div class="row" style="margin-top:10px"><button class="pri rerun">Restart kernel &amp; run all</button><button class="rst">Reset demo</button></div></div></div>
  <div class="cap"><b>Challenge:</b> run cells 1 to 4 in order. Then run cell 3 twice, then cell 4. The notebook now shows a coverage number the file can't explain. Then delete cell 3 and run cell 4 again: the wind reserve is still in memory. "Restart &amp; run all" is the only honest answer.</div>`;
  let nb; const init = () => { nb = { k: {}, cnt: 0, ex: CELLS.map(() => null), out: CELLS.map(() => ''), del: CELLS.map(() => false) } }; init();
  const run = i => { if (nb.del[i]) return; nb.cnt++; nb.ex[i] = nb.cnt; try { nb.out[i] = CELLS[i].run(nb.k) || '' } catch (e) { nb.out[i] = String(e) } draw() };
  function draw() {
    $('.cells', el).innerHTML = CELLS.map((c, i) => `<div class="cell${nb.del[i] ? ' del' : ''}"><span class="cnt">[${nb.ex[i] ?? ' '}]</span><pre>${esc(c.src)}</pre><span class="row" style="gap:4px"><button data-run="${i}" ${nb.del[i] ? 'disabled' : ''}>▶ Run</button><button data-del="${i}">${nb.del[i] ? 'Undo' : 'Delete'}</button></span></div>${nb.out[i] ? `<div class="out">${esc(nb.out[i])}</div>` : ''}`).join('');
    const t = {}; CELLS.forEach((c, i) => { if (!nb.del[i]) try { c.run(t) } catch (e) { } });
    const v = n => { const val = nb.k[n], bad = val !== t[n]; return `<div><span class="k">${n}</span> = <span class="${bad ? 'bad' : ''}">${val === undefined ? '—' : val}</span>${bad && val !== undefined ? ` <span class="bad">≠ file says ${t[n] ?? 'undefined'}</span>` : ''}</div>` };
    $('.kernel', el).innerHTML = `<div style="opacity:.7">kernel memory · execution count ${nb.cnt}</div>` + ['sites', 'range_km', 'reach'].map(v).join('');
  }
  $('.cells', el).addEventListener('click', e => { const r = e.target.dataset.run, d = e.target.dataset.del; if (r !== undefined) run(+r); if (d !== undefined) { nb.del[+d] = !nb.del[+d]; draw() } });
  $('.rerun', el).onclick = () => { nb.k = {}; nb.cnt = 0; nb.ex = CELLS.map(() => null); nb.out = CELLS.map(() => ''); CELLS.forEach((c, i) => run(i)) };
  $('.rst', el).onclick = () => { init(); draw() }; draw();
};

/* F0 W1 git simulator: see gitsim.js */

/* ===== F0 W1: Overpass element types ===== */
const hav = (a, b, c, d) => { const r = Math.PI / 180, p1 = a * r, p2 = c * r, dp = p2 - p1, dl = (d - b) * r; const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2; return 2 * 6371.0088 * Math.asin(Math.sqrt(h)) };
W.overpass = el => {
  const FIX = [{ type: 'node', id: 1, lat: 50, lon: 10, name: 'General Hospital A' }, { type: 'way', id: 2, lat: 50.0005, lon: 10.0005, name: 'General Hospital A' }, { type: 'way', id: 3, lat: 50.1, lon: 10.2, name: 'Clinic Hospital B' }, { type: 'relation', id: 4, lat: 49.9, lon: 10.15, name: 'University Hospital C' }, { type: 'node', id: 5, lat: 50.05, lon: 9.8, name: null }, { type: 'way', id: 6, lat: null, lon: null, name: 'Broken Geometry D' }];
  el.innerHTML = `<div class="chips"><label class="chip"><input type="checkbox" data-ty="node" checked> node</label><label class="chip"><input type="checkbox" data-ty="way"> way</label><label class="chip"><input type="checkbox" data-ty="relation"> relation</label><label class="chip"><input type="checkbox" class="cl"> apply cleaning rules</label></div>
  <div class="readout"><div><b class="n">0</b>elements returned</div><div><b class="s">0</b>distinct hospital sites</div></div><div class="els"></div>
  <div class="cap">Synthetic fixture from <code>lab/tests/fixtures/overpass_sample.json</code>. Cleaning = drop rows with no position, merge same-name points under 0.2 km.</div>`;
  function draw() {
    const on = new Set($$('[data-ty]', el).filter(x => x.checked).map(x => x.dataset.ty)), cl = $('.cl', el).checked, got = FIX.filter(e => on.has(e.type)), why = {}; let keep = got;
    if (cl) { keep = []; got.forEach(e => { if (e.lat == null) { why[e.id] = 'dropped: no position'; return } const d = keep.find(k => (k.name == null || e.name == null || k.name === e.name) && hav(k.lat, k.lon, e.lat, e.lon) < .2); if (d) why[e.id] = 'merged into ' + d.type + '/' + d.id; else keep.push(e) }) }
    $('.n', el).textContent = got.length; $('.s', el).textContent = cl ? keep.length : '—';
    $('.els', el).innerHTML = FIX.map(e => `<div class="el${on.has(e.type) ? '' : ' off'}${why[e.id] ? ' drop' : ''}"><b>${e.type}/${e.id}</b> ${esc(e.name || '(no name)')}<small>${on.has(e.type) ? (why[e.id] || (e.lat == null ? 'no centre coordinate' : e.lat.toFixed(4) + ', ' + e.lon.toFixed(4))) : 'not returned by this query'}</small></div>`).join('');
  }
  el.addEventListener('change', draw); draw();
};

/* ===== F0 W1: weighted scoring with sensitivity ===== */
W.scoring = el => {
  const CRIT = [['Open hospital data quality', 3], ['Regulator you can read in full', 3], ['Distances 5–40 km', 2], ['Real operator to compare with', 2], ['Urban + rural mix', 1], ['You know the place', 1]];
  let Wt = store.get('w', CRIT.map(c => c[1])), R = store.get('r', [{ n: 'A: mid-size EU metro + rural ring', s: [2, 3, 3, 2, 3, 1] }, { n: 'B: dense capital city', s: [3, 3, 1, 2, 1, 2] }, { n: 'C: remote mountain region', s: [1, 3, 2, 1, 2, 0] }]);
  const tot = (w, r) => r.s.reduce((a, v, i) => a + v * w[i], 0), opt = v => [0, 1, 2, 3].map(i => `<option${i == v ? ' selected' : ''}>${i}</option>`).join(''), short = r => esc(r.n.split(':')[0]);
  el.innerHTML = `<div class="scroll"><table></table></div><div class="bars"></div><p class="sens"></p><div class="cap">Example regions and scores are judgments, not data. Replace them with your own three candidates: an EU region under EASA, a US region under the FAA, and one wildcard is a good spread.</div>`;
  $('table', el).innerHTML = `<thead><tr><th>Criterion</th><th class="n">Weight</th>${R.map((r, j) => `<th class="n"><input type="text" data-rn="${j}" value="${esc(r.n)}" aria-label="Region ${j + 1} name" style="width:150px;font-size:14px"></th>`).join('')}</tr></thead><tbody>${CRIT.map((c, i) => `<tr><td>${c[0]}</td><td class="n"><select data-w="${i}" aria-label="Weight">${opt(Wt[i])}</select></td>${R.map((r, j) => `<td class="n"><select data-s="${j},${i}" aria-label="Score">${opt(r.s[i])}</select></td>`).join('')}</tr>`).join('')}</tbody>`;
  function bars() {
    const t = R.map(r => tot(Wt, r)), mx = Math.max(...t), top = Math.max(1, ...t), win = t.indexOf(mx), flips = [];
    $('.bars', el).innerHTML = R.map((r, j) => `<div class="bar${t[j] < mx ? ' lose' : ''}"><span>${short(r)}</span><i style="width:${t[j] / top * 100}%"></i><b>${t[j]}</b></div>`).join('');
    CRIT.forEach((c, i) => { for (const w of [0, 1, 2, 3].filter(x => x !== Wt[i]).sort((a, b) => Math.abs(a - Wt[i]) - Math.abs(b - Wt[i]))) { const w2 = [...Wt]; w2[i] = w; const t2 = R.map(r => tot(w2, r)), m2 = Math.max(...t2), tie = t2.filter(x => x === m2).length > 1; if (tie || t2.indexOf(m2) !== win) { flips.push(`<b>${c[0]}</b> at weight ${w} → ${tie ? 'tie' : short(R[t2.indexOf(m2)]) + ' wins'}`); break } } });
    $('.sens', el).innerHTML = `<b>${short(R[win])}</b> wins. ` + (flips.length ? 'Fragile to: ' + flips.join('; ') + '.' : 'No single weight change flips it: a robust choice.');
  }
  el.addEventListener('change', e => { const d = e.target.dataset; if (d.w) Wt[+d.w] = +e.target.value; if (d.s) { const [j, i] = d.s.split(','); R[+j].s[+i] = +e.target.value } if (d.rn) R[+d.rn].n = e.target.value; store.set('w', Wt); store.set('r', R); bars() });
  bars();
};

/* ===================================================================
   Mission M1: one drone, one hospital, 99 % reliability
   Reference model shared by the map figure and the checker. Synthetic.
   =================================================================== */
const MM = C.mission = {
  sites: { W: { x: 0, y: 0, name: 'Central pharmacy warehouse', stock: { cold_box: 4, insulin: 1 } }, N: { x: 4, y: 12, name: 'Northside clinic pharmacy', stock: { cold_box: 2, insulin: 0 } }, H: { x: 16, y: 8, name: 'Regional hospital lab' } },
  nfz: { x: 8, y: 4.5, r: 3.0, buffer: 0.5, name: 'Airport control zone' },
  mass: { cold_box: 1.2, insulin: 0.6, sample_kit: 0.3 },
  need: { cold_box: 4, insulin: 1, sample_kit: 6 },
  drone: { va: 15, pmax: 2.5, p0: 380, pk: 55, to: 25, tok: 3, batt: 800, aging: 0.92, cold: 0.012, tref: 15, reserve: 0.25, turn: 6, limits: { wind: 12, gust: 16, rain: 2.5, tmin: -10, tmax: 45 } },
  window: 150,
  usable(T) { const d = this.drone; return d.batt * d.aging * (T >= d.tref ? 1 : 1 - d.cold * (d.tref - T)) },
  leg(path, m, w = 0, dir = 0) {
    const d = this.drone; let t = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const [x1, y1] = path[i], [x2, y2] = path[i + 1], L = Math.hypot(x2 - x1, y2 - y1) * 1000; if (!L) continue;
      const b = dir * Math.PI / 180 - Math.atan2(y2 - y1, x2 - x1), cr = w * Math.sin(b), al = w * Math.cos(b);
      if (Math.abs(cr) >= d.va) return { e: Infinity, t: Infinity };
      const vg = Math.sqrt(d.va ** 2 - cr ** 2) + al; if (vg <= 1) return { e: Infinity, t: Infinity }; t += L / vg;
    }
    return { e: d.to + d.tok * m + (d.p0 + d.pk * m) * t / 3600, t };
  },
  segDist(a, b, c) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1]) }
};
function rngGen(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
MM.weather = r => { const n = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); const w = 5.5 * Math.sqrt(-Math.log(1 - r())); return { w, dir: r() * 360, gust: w * (1.3 + .3 * r()), T: 9 + 5 * n(), rain: r() < .15 ? -2 * Math.log(1 - r()) : 0, n } };

W.missionmap = (el, cfg) => {
  const S = 26, ox = 60, oy = 420, P = (x, y) => [ox + x * S, oy - y * S], s = MM.sites, z = MM.nfz;
  const plan = cfg?.plan;
  let g = `<svg viewBox="0 0 560 460" style="width:100%;height:auto;display:block" role="img" aria-label="Mission map: warehouse, clinic pharmacy, hospital and the airport no-fly zone">`;
  for (let x = 0; x <= 18; x += 2) { const [a] = P(x, 0); g += `<line x1="${a}" y1="20" x2="${a}" y2="${oy + 10}" stroke="var(--rule)" stroke-width=".6"/>${x % 4 === 0 ? `<text x="${a}" y="${oy + 26}" text-anchor="middle" font-size="11" fill="var(--mute)" font-family="Inter">${x}</text>` : ''}` }
  for (let y = 0; y <= 14; y += 2) { const [, b] = P(0, y); g += `<line x1="${ox - 10}" y1="${b}" x2="${ox + 18 * S}" y2="${b}" stroke="var(--rule)" stroke-width=".6"/>${y % 4 === 0 ? `<text x="${ox - 16}" y="${b + 4}" text-anchor="end" font-size="11" fill="var(--mute)" font-family="Inter">${y}</text>` : ''}` }
  const [zx, zy] = P(z.x, z.y);
  g += `<circle cx="${zx}" cy="${zy}" r="${(z.r + z.buffer) * S}" fill="none" stroke="var(--warn)" stroke-dasharray="4 4"/><circle cx="${zx}" cy="${zy}" r="${z.r * S}" fill="var(--warnbg)" stroke="var(--warn)"/><text x="${zx}" y="${zy + 4}" text-anchor="middle" font-size="13" fill="var(--warn)" font-family="Inter" font-weight="600">no-fly zone</text>`;
  if (plan) plan.forEach((p, k) => { g += `<polyline points="${p.map(q => P(...q).join(',')).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-opacity="${.5 + .5 / (k + 1)}"/>` });
  [['W', s.W], ['N', s.N], ['H', s.H]].forEach(([k, v]) => { const [a, b] = P(v.x, v.y); g += `<g transform="translate(${a},${b})"><rect x="-13" y="-13" width="26" height="26" rx="5" fill="${k === 'H' ? 'var(--teal)' : 'var(--bg)'}" stroke="var(--teal)" stroke-width="2"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="${k === 'H' ? 'var(--bg)' : 'var(--teal)'}" font-family="Inter">${k}</text></g><text x="${a + (k === 'H' ? -18 : 20)}" y="${b + (k === 'W' ? -16 : 5)}" text-anchor="${k === 'H' ? 'end' : 'start'}" font-size="13" fill="var(--ink)" font-family="Inter">${esc(v.name)}</text>` });
  g += `<text x="${ox + 18 * S}" y="${oy + 40}" text-anchor="end" font-size="11" fill="var(--mute)" font-family="Inter">km, synthetic map</text></svg>`;
  el.innerHTML = g + `<div class="cap">Coordinates in km. The dashed ring is the 0.5 km lateral buffer you must keep from the no-fly zone.</div>`;
};

(C.checkers = C.checkers || {}).mission = (files) => {
  const checks = [], ok = (b, msg) => checks.push({ ok: !!b, msg }), info = msg => checks.push({ ok: null, msg });
  const name = Object.keys(files).find(n => /mission_plan\.json$/i.test(n));
  if (!name) return { summary: 'No mission_plan.json found.', checks: [{ ok: false, msg: 'Add mission_plan.json (see the schema in the brief).' }] };
  let J; try { J = JSON.parse(files[name]) } catch (e) { return { summary: 'mission_plan.json is not valid JSON.', checks: [{ ok: false, msg: e.message }] } }
  const d = MM.drone, sites = MM.sites, z = MM.nfz, near = (p, s) => Math.hypot(p[0] - s.x, p[1] - s.y) <= .05;
  const S = Array.isArray(J.sorties) ? J.sorties : []; ok(S.length, `${S.length} sortie${S.length === 1 ? "" : "s"} in the plan.`);
  if (!S.length) return { summary: 'Plan has no sorties.', checks };
  let at = 'W', stock = { W: { ...sites.W.stock }, N: { ...sites.N.stock } }, deliv = { cold_box: 0, insulin: 0 }, samples = 0, time = 0, nomOK = true, pathOK = true, payOK = true;
  const legs = [];
  S.forEach((s, i) => {
    const tag = `Sortie ${i + 1}`;
    if (s.from !== at) { ok(false, `${tag} starts at ${s.from} but the drone is at ${at}.`); pathOK = false }
    const out = s.outbound || [], back = s.inbound || [], to = s.to || s.from;
    if (!sites[s.from] || !sites[to] || !near(out[0] || [], sites[s.from]) || !near(out[out.length - 1] || [], sites.H) || !near(back[0] || [], sites.H) || !near(back[back.length - 1] || [], sites[to])) { ok(false, `${tag}: outbound must run ${s.from}→H and inbound H→${to}, with exact site coordinates as first and last points.`); pathOK = false }
    [...out.slice(0, -1).map((p, k) => [p, out[k + 1]]), ...back.slice(0, -1).map((p, k) => [p, back[k + 1]])].forEach(([a, b]) => { const dd = MM.segDist(a, b, [z.x, z.y]); if (dd < z.r + z.buffer) { pathOK = false; ok(false, `${tag}: segment [${a}]→[${b}] passes ${dd.toFixed(2)} km from the no-fly zone centre (needs ≥ ${z.r + z.buffer}).`) } });
    const it = s.items || {}, mOut = (it.cold_box || 0) * MM.mass.cold_box + (it.insulin || 0) * MM.mass.insulin, mBack = (s.samples || 0) * MM.mass.sample_kit;
    if (Math.abs(mOut - (s.payload_out_kg ?? mOut)) > .01) { ok(false, `${tag}: payload_out_kg ${s.payload_out_kg} does not match the items (${mOut.toFixed(2)} kg).`); payOK = false }
    if (mOut > d.pmax || mBack > d.pmax) { ok(false, `${tag}: payload over the ${d.pmax} kg limit.`); payOK = false }
    if (s.samples && to !== 'W') { ok(false, `${tag}: sample kits must return to the central lab at W.`); payOK = false }
    for (const k of ['cold_box', 'insulin']) { stock[s.from] = stock[s.from] || {}; stock[s.from][k] = (stock[s.from][k] || 0) - (it[k] || 0); if (stock[s.from][k] < 0) { ok(false, `${tag}: ${s.from} does not have enough ${k} in stock.`); payOK = false } deliv[k] += it[k] || 0 }
    samples += s.samples || 0;
    const a = MM.leg(out, mOut), b = MM.leg(back, mBack), e = a.e + b.e, avail = MM.usable(d.tref) * (1 - d.reserve);
    if (e > avail) nomOK = false;
    info(`${tag} nominal (no wind, 15 °C): ${e.toFixed(0)} Wh used of ${avail.toFixed(0)} Wh available above reserve; ${((a.t + b.t) / 60).toFixed(1)} min in the air.`);
    time += (a.t + b.t) / 60 + (i ? d.turn : 0); legs.push({ out, back, mOut, mBack }); at = to;
  });
  ok(pathOK, pathOK ? 'Routes connect correctly and keep the no-fly-zone buffer.' : 'Route problems: see above.');
  ok(payOK && deliv.cold_box === MM.need.cold_box && deliv.insulin === MM.need.insulin && samples === MM.need.sample_kit, `Delivered ${deliv.cold_box}/4 cold boxes, ${deliv.insulin}/1 insulin; returned ${samples}/6 sample kits.`);
  ok(nomOK, nomOK ? 'Every sortie closes on energy with the 25 % reserve in nominal weather.' : 'At least one sortie breaks the reserve even in calm 15 °C weather.');
  ok(time <= MM.window, `Mission time ${time.toFixed(0)} min (window ${MM.window} min, ${d.turn} min battery swap between sorties).`);
  // Monte Carlo against the published weather model, using the plan's go/no-go rule
  const g = J.go_nogo || {}, L = d.limits, gw = Math.min(L.wind, g.max_wind_ms ?? L.wind), gg = Math.min(L.gust, g.max_gust_ms ?? L.gust), gr = Math.min(L.rain, g.max_rain_mmh ?? L.rain), gt = Math.max(L.tmin, g.min_temp_c ?? L.tmin);
  const N = 20000, r = rngGen(20261205); let go = 0, good = 0;
  for (let k = 0; k < N; k++) {
    const wx = MM.weather(r); if (wx.w > gw || wx.gust > gg || wx.rain > gr || wx.T < gt || wx.T > L.tmax) continue; go++;
    let fine = true;
    for (const l of legs) { const ws = wx.w * Math.exp(.15 * wx.n()), ds = wx.dir + 20 * wx.n(), Ts = wx.T + wx.n(), U = MM.usable(Ts); const e = MM.leg(l.out, l.mOut, ws, ds).e + MM.leg(l.back, l.mBack, ws, ds).e; if (U - e < d.reserve * U) { fine = false; break } }
    good += fine;
  }
  const p = go ? good / go : 0, zz = 1.96, n = go || 1, lb = (p + zz * zz / (2 * n) - zz * Math.sqrt(p * (1 - p) / n + zz * zz / (4 * n * n))) / (1 + zz * zz / n), avail = go / N;
  ok(lb >= .99, `Reliability: P(all sorties land with reserve | GO) = ${(p * 100).toFixed(2)} %, 95 % lower bound ${(lb * 100).toFixed(2)} % over ${go} flown missions (target lower bound ≥ 99 %).`);
  ok(avail >= .6, `Availability: GO on ${(avail * 100).toFixed(1)} % of days with your rule (target ≥ 60 %, or the hospital stops relying on you).`);
  const cl = J.claimed || {};
  if (cl.p_success_given_go != null) ok(Math.abs(cl.p_success_given_go - p) <= Math.max(.005, 2 * Math.sqrt(p * (1 - p) / n) + .003), `Your claimed reliability ${(cl.p_success_given_go * 100).toFixed(2)} % vs checker ${(p * 100).toFixed(2)} %.`);
  else ok(false, 'No claimed.p_success_given_go in the plan: state your own number and how you got it.');
  if (cl.availability != null) ok(Math.abs(cl.availability - avail) <= .02, `Your claimed availability ${(cl.availability * 100).toFixed(1)} % vs checker ${(avail * 100).toFixed(1)} %.`);
  const fails = checks.filter(c => c.ok === false).length;
  return { summary: fails ? `${fails} check${fails > 1 ? 's' : ''} failing. Fix these before asking for marking.` : 'All automatic checks pass. The rubric marking judges the reasoning, tests and report.', checks, metrics: { p, lb, avail, time } };
};

/* ===== F0 W1 S2: test bench — inject an AI-style bug, see which tests catch it ===== */
W.testbench = el => {
  const T = [['test_bbox_rejects_swapped_coordinates', 'rule'], ['test_query_asks_for_all_element_types_and_centres', 'rule'], ['test_parse_takes_centre_for_ways_and_relations', 'known value'], ['test_parse_turns_bad_bed_counts_into_nan', 'edge case'], ['test_clean_drops_missing_geometry_and_merges_duplicate_campus', 'rule'], ['test_haversine_known_value', 'known value'], ['test_distance_matrix_is_symmetric_with_zero_diagonal', 'invariant'], ['test_network_summary_counts_pairs', 'known value'], ['test_same_name_30_km_apart_stays_two_sites', 'edge case · yours']];
  const B = [
    ['BBox accepts coordinates in any order', { 0: 'F' }, 'The rule test catches it. Without it, a swapped box silently returns zero hospitals.'],
    ['Overpass query asks for node only', { 1: 'F' }, 'Caught by the query test, which exists because AI assistants make exactly this mistake.'],
    ['Parser reads lat/lon and ignores "center"', { 2: 'F', 4: 'F' }, 'Ways and relations lose their position, so cleaning drops them too: two tests go red.'],
    ['int(beds) with no guard for "n/a"', { 2: 'E', 3: 'E', 4: 'E', 6: 'E', 7: 'E' }, 'A crash in the parser takes down every test that parses the fixture. Read the first error, not the last.'],
    ['haversine forgets math.radians', { 5: 'F' }, 'Only the known-value test notices. The matrix is still symmetric with a zero diagonal: invariants alone would pass a wrong formula.'],
    ['Earth radius 6371 instead of 6371.0088', {}, 'Every test passes, and that is correct: a 0.0001 % change does not matter here. A good test fails only for errors that matter.'],
    ['Dedupe merges same names at any distance', { 8: 'F' }, 'All eight lab tests pass: the fixture never has two far-apart hospitals with one name. Only the test you add catches it. This is why you write tests for your own region.']
  ];
  el.innerHTML = `<div class="chips">${B.map((b, i) => `<label class="chip"><input type="checkbox" data-b="${i}"> ${esc(b[0])}</label>`).join('')}</div>
    <label class="chip" style="margin-top:8px"><input type="checkbox" class="mine"> add my own test (#9)</label>
    <div class="scroll"><table class="tb"><thead><tr><th>Test</th><th>Kind</th><th class="n">Result</th></tr></thead><tbody></tbody></table></div>
    <pre class="tbo" style="margin:8px 0 0;padding:8px 12px;border-radius:8px;background:var(--code);color:var(--codeink);font:13px 'JetBrains Mono'"></pre><div class="cap tbw"></div>`;
  function draw() {
    const on = $$('[data-b]', el).filter(x => x.checked).map(x => +x.dataset.b), mine = $('.mine', el).checked, rows = mine ? T : T.slice(0, 8);
    const res = rows.map((t, i) => { let r = 'P'; on.forEach(b => { const v = B[b][1][i]; if (v === 'E' || (v === 'F' && r !== 'E')) r = v }); return r });
    $('tbody', el).innerHTML = rows.map((t, i) => `<tr><td><code>${t[0]}</code></td><td>${t[1]}</td><td class="n" style="color:${res[i] === 'P' ? 'var(--ok)' : 'var(--warn)'};font-weight:600">${res[i] === 'P' ? 'PASSED' : res[i] === 'F' ? 'FAILED' : 'ERROR'}</td></tr>`).join('');
    const p = res.filter(x => x === 'P').length, f = res.filter(x => x === 'F').length, e = res.filter(x => x === 'E').length;
    $('.tbo', el).textContent = `$ python -m pytest -q tests\n${res.map(r => r === 'P' ? '.' : r).join('')}\n${[f && f + ' failed', p && p + ' passed', e && e + ' errors'].filter(Boolean).join(', ')} in 0.41s`;
    $('.tbw', el).innerHTML = on.length ? on.map(b => `<b>${esc(B[b][0])}.</b> ${esc(B[b][2])}`).join('<br>') : 'Tick a bug an AI assistant might plausibly write. Which tests catch it? Then try the last two.';
  }
  el.addEventListener('change', draw); draw();
};
})();
