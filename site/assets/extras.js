/* Upgrades: skills map + spaced review, "My drone network", portfolio with post ideas and an evidence log, voice. */
(() => {
const C = window.Course, { $, $$, esc, store, ai: AI } = C;
const DAY = 864e5, BOX = [1, 3, 7, 21, 60];
let SK = null; const skP = C.fetchJSON('content/skills.json').then(d => SK = d).catch(() => SK = { skills: [], network: [], params: {} });
const skillName = id => SK?.skills.find(s => s.id === id)?.name || id;

/* ---------- shared docs: localStorage always, db when available ---------- */
const docs = { get: c => store.get('docs:' + c, {}) };
C.saveDoc = (coll, id, obj) => { const all = docs.get(coll); all[id] = { ...obj, id, at: new Date().toISOString() }; store.set('docs:' + coll, all); C.grades.db?.collection(coll).doc(id).set(all[id]).catch(() => { }); C.emit('docs'); return all[id] };
C.delDoc = (coll, id) => { const all = docs.get(coll); delete all[id]; store.set('docs:' + coll, all); C.grades.db?.collection(coll).doc(id).delete?.().catch(() => { }); C.emit('docs') };
C.docs = docs;
C.on('route', async h => { // pull db copies once per session
  if (C._pulled || !C.grades.db) return; C._pulled = true;
  for (const coll of ['posts', 'evidence', 'hist', 'skillobs']) try { const snap = await C.grades.db.collection(coll).get(); const list = snap?.docs || snap || []; const all = docs.get(coll); list.forEach(d => { const v = d.data ? d.data() : d; if (v?.id && (!all[v.id] || all[v.id].at < v.at)) all[v.id] = v }); store.set('docs:' + coll, all) } catch (e) { }
});

/* ---------- skills and spaced review ---------- */
function observe(skills, f, src) { (skills || []).forEach(s => C.saveDoc('skillobs', `${s}:${src}`, { skill: s, f: Math.max(0, Math.min(1, f)), src })) }
C.mastery = () => {
  const obs = Object.values(docs.get('skillobs')), m = {};
  (SK?.skills || []).forEach(s => { const xs = obs.filter(o => o.skill === s.id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8); m[s.id] = xs.length ? { v: xs.reduce((a, o) => a + o.f, 0) / xs.length, n: xs.length } : null });
  return m;
};
C.recordItems = (X, marks, ans, src) => {
  const hist = docs.get('hist');
  X.items.forEach(it => {
    const m = marks[it.id]; if (!m || m.f == null) return;
    const key = `${X.id}/${it.id}`, prev = hist[key], conf = ans[it.id]?.c || 2;
    const good = m.f >= .99 && (it.type !== 'mcq' || conf >= 2);
    const box = good ? Math.min(BOX.length, (prev?.box || 0) + 1) : 1;
    C.saveDoc('hist', key, { box, due: Date.now() + BOX[box - 1] * DAY, f: m.f, skills: it.skills || X.skills || [], src, exam: X.id, item: it.id, type: it.type });
    observe(it.skills || X.skills, m.f, key);
  });
};
C.recordRubric = (skills, f, src) => observe(skills, f, src);
const due = () => Object.values(docs.get('hist')).filter(h => h.due <= Date.now()).sort((a, b) => a.due - b.due);

function radar(m) {
  const S = SK?.skills || [], n = S.length; if (!n) return '';
  const R = 120, cx = 170, cy = 150, pt = (i, r) => [cx + r * Math.sin(2 * Math.PI * i / n), cy - r * Math.cos(2 * Math.PI * i / n)];
  let g = '';
  [.25, .5, .75, 1].forEach(k => g += `<polygon points="${S.map((_, i) => pt(i, R * k).join(',')).join(' ')}" fill="none" stroke="var(--rule)"/>`);
  S.forEach((s, i) => { const [x, y] = pt(i, R + 16), a = x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle'; g += `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0]}" y2="${pt(i, R)[1]}" stroke="var(--rule)"/><text x="${x}" y="${y + 4}" text-anchor="${a}" font-size="10.5" font-family="Inter" fill="${m[s.id] ? 'var(--ink)' : 'var(--mute)'}">${esc(s.name.length > 22 ? s.name.slice(0, 21) + '…' : s.name)}</text>` });
  const have = S.map((s, i) => pt(i, R * (m[s.id]?.v ?? 0)));
  g += `<polygon points="${have.map(p => p.join(',')).join(' ')}" fill="var(--teal)" fill-opacity=".22" stroke="var(--teal)" stroke-width="2"/>`;
  have.forEach((p, i) => { if (m[S[i].id]) g += `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--teal)"/>` });
  return `<svg viewBox="-30 0 400 300" style="width:100%;max-width:460px;height:auto" role="img" aria-label="Skills map">${g}</svg>`;
}
C.homeExtras.push(() => {
  const d = due().length, m = C.mastery(), seen = Object.values(m).filter(Boolean), weak = Object.entries(m).filter(([, v]) => v).sort((a, b) => a[1].v - b[1].v)[0];
  return `<section class="band"><div class="wrap brief">
    <div><h2>Skills map</h2>${seen.length ? radar(m) : `<div class="fig" style="text-align:center;color:var(--mute)">${radar(m)}<p>Your map fills in as you take exams, drills and assignments.</p></div>`}
    ${weak ? `<p>Weakest so far: <b>${esc(skillName(weak[0]))}</b> (${Math.round(weak[1].v * 100)} %). The review queue brings those items back first.</p>` : ''}</div>
    <aside class="side"><h3>Today</h3>
      <div class="readout"><div><b>${d}</b>reviews due</div></div>
      <p style="font-size:15px">Items you missed, or weren't sure about, come back after 1, 3, 7, 21 and 60 days. Ten minutes a day keeps 52 weeks in your head.</p>
      <a class="btn pri" href="#review" style="display:inline-flex;align-items:center;text-decoration:none;background:var(--teal);color:var(--bg)">${d ? 'Start review' : 'Open review'}</a>
      <h3 style="margin-top:20px">Your system</h3><p style="font-size:15px">One drone network grows with every module. <a href="#network">See it</a>, or open your <a href="#portfolio">portfolio</a>.</p>
    </aside></div></section>`;
});

/* review session */
C.views.review = Object.assign(async root => {
  C.topNav('review');
  root.innerHTML = `<section class="band"><div class="wrap col"><div class="crumb"><a href="#home">Home</a> › Review</div><h1>Ten-minute review</h1><p>Answer, check, move on. Right and sure moves an item to a longer gap; wrong sends it back to tomorrow.</p><div id="rv"></div></div></section>`;
  const q = due().slice(0, 10), box = $('#rv');
  if (!q.length) { const all = Object.values(docs.get('hist')); box.innerHTML = `<div class="item"><b>Nothing due.</b> ${all.length ? `Next item comes back ${new Date(Math.min(...all.map(h => h.due))).toLocaleDateString()}.` : 'Take an exam first; its items join the queue.'}</div>`; return }
  const exams = {}; for (const h of q) if (!exams[h.exam]) { const f = C.findPage(h.exam); exams[h.exam] = f ? await C.fetchJSON(f.p.src) : null }
  let i = 0, right = 0;
  const next = () => {
    if (i >= q.length) { box.innerHTML = `<div class="item"><div class="score-big">${right} / ${q.length}</div><p>Done for today. <a href="#home">Back to the map</a>.</p></div>`; return }
    const h = q[i], X = exams[h.exam], it = X?.items.find(x => x.id === h.item); if (!it) { i++; return next() }
    let body = '';
    if (it.type === 'mcq' || it.type === 'multi') body = `<div class="opts">${it.options.map((o, j) => `<label class="opt"><input type="${it.type === 'multi' ? 'checkbox' : 'radio'}" name="rv" value="${j}"><span>${esc(o)}</span></label>`).join('')}</div>`;
    else if (it.type === 'numeric' || it.type === 'estimate') body = `<input type="text" inputmode="decimal" id="rvn" style="width:160px"> ${esc(it.unit || '')}`;
    else if (it.type === 'order') body = `<p style="color:var(--mute)">Say the order to yourself, then check.</p><ul>${[...it.items].sort().map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
    else body = `${it.artifact ? `<div class="artifact">${esc(it.artifact)}</div>` : ''}<textarea id="rvt" data-mic placeholder="Answer from memory, in a few lines"></textarea>`;
    box.innerHTML = `<div class="item"><div class="ih"><b>${i + 1} of ${q.length} · ${esc(skillName((h.skills || [])[0] || ''))}</b><span class="tag">box ${h.box}</span></div><div class="stem">${esc(it.type === 'viva' ? it.stem : it.stem)}</div>${body}<div class="row" style="margin-top:12px"><button class="pri" id="rvc">Check</button></div><div id="rvr"></div></div>`;
    $('#rvc').onclick = () => {
      let ok = null;
      if (it.type === 'mcq') ok = +($('input[name=rv]:checked')?.value ?? -1) === it.answer;
      else if (it.type === 'multi') { const s = $$('input[name=rv]:checked').map(x => +x.value); ok = s.length === it.answers.length && s.every(x => it.answers.includes(x)) }
      else if (it.type === 'numeric' || it.type === 'estimate') { const v = parseFloat(($('#rvn').value || '').replace(',', '.')), tol = it.tol_pct != null ? Math.abs(it.answer) * it.tol_pct / 100 : it.type === 'estimate' ? it.answer : (it.tol ?? 0); ok = Math.abs(v - it.answer) <= tol }
      const model = it.type === 'order' ? it.items.join(' → ') : it.model || (it.type === 'mcq' ? it.options[it.answer] : it.type === 'multi' ? it.answers.map(j => it.options[j]).join('; ') : it.answer != null ? it.answer + ' ' + (it.unit || '') : (it.rubric || it.flaws || []).join('; '));
      const fin = good => { const b = good ? Math.min(BOX.length, h.box + 1) : 1; C.saveDoc('hist', `${h.exam}/${h.item}`, { ...h, box: b, due: Date.now() + BOX[b - 1] * DAY }); observe(h.skills, good ? 1 : 0, `review:${h.exam}/${h.item}:${Date.now()}`); right += good ? 1 : 0; i++; next() };
      $('#rvc').remove();
      $('#rvr').innerHTML = `<div class="result ${ok === false ? 'bad' : 'good'}">${ok === null ? '' : ok ? '<b>Right.</b> ' : '<b>Not quite.</b> '}${esc(model)}${it.why ? '\n\n' + esc(it.why) : ''}</div><div class="row" style="margin-top:10px">${ok === null ? '<button data-g="0">I missed it</button><button class="pri" data-g="1">I had it</button>' : `<button class="pri" data-g="${ok ? 1 : 0}">Next</button>`}</div>`;
      $('#rvr').addEventListener('click', e => { if (e.target.dataset.g !== undefined) fin(e.target.dataset.g === '1') });
    };
  };
  next();
}, { title: 'Review' });

/* ---------- My drone network ---------- */
C.views.network = Object.assign(async root => {
  C.topNav('network'); await skP;
  const MM = C.mission, P = SK.params, base = { ...MM.drone };
  const plan = (() => { try { const f = store.get('asg:f0-w03-mission', {}).files || {}; const n = Object.keys(f).find(x => /mission_plan\.json$/i.test(x)); return n ? { name: 'your mission_plan.json', text: f[n] } : null } catch (e) { return null } })();
  const ref = { sorties: [{ from: 'W', to: 'W', outbound: [[0, 0], [9, 0], [16, 8]], inbound: [[16, 8], [9, 0], [0, 0]], items: { cold_box: 2 }, payload_out_kg: 2.4, samples: 6 }, { from: 'W', to: 'W', outbound: [[0, 0], [9, 0], [16, 8]], inbound: [[16, 8], [9, 0], [0, 0]], items: { cold_box: 2 }, payload_out_kg: 2.4 }, { from: 'W', to: 'W', outbound: [[0, 0], [9, 0], [16, 8]], inbound: [[16, 8], [9, 0], [0, 0]], items: { insulin: 1 }, payload_out_kg: .6 }], go_nogo: { max_wind_ms: 8, max_gust_ms: 12 } };
  const planText = plan?.text || JSON.stringify(ref);
  const layers = SK.network, doneMod = mod => C.cat.modules.find(m => m.code === mod)?.weeks.flatMap(w => w.pages || []).some(p => C.grades.get(p.id)?.pass);
  root.innerHTML = `<header class="band" style="background:var(--paper);border-bottom:1px solid var(--rule)"><div class="wrap"><div class="crumb"><a href="#home">Home</a> › My drone network</div>
    <h1>One system, built all year</h1><p class="lede col">Every module adds a layer to the same medical drone network. Parameters live in one place, so a change in one layer shows up in the others: that is change propagation, the C1 week 9 idea, working on your own system.</p></div></header>
  <section class="band"><div class="wrap brief"><div><svg id="stack" viewBox="0 0 520 ${70 + layers.length * 34}" style="width:100%;height:auto" role="img" aria-label="System layers by module"></svg></div>
    <aside class="side"><h3>Layers</h3><ul class="deliv">${layers.map(l => `<li><code>${l.module}</code><span><b>${esc(l.title)}</b><br><small style="color:var(--mute)">${esc(l.what)}</small></span></li>`).join('')}</ul></aside></div></section>
  <section class="band"><div class="wrap col"><h2>What if?</h2><p>Change a shared parameter and re-run the reliability check on ${plan ? '<b>your</b> mission plan' : 'a reference plan (submit your own in Mission M1 to use it here)'}. The layers that own the parameter light up.</p>
    <div id="knobs"></div><div class="row"><button class="pri" id="wiRun">Re-run 20,000 days</button><button id="wiReset">Reset</button></div><div id="wiOut"></div></div></section>`;
  const val = {}; Object.entries(P).forEach(([k, p]) => val[k] = base[p.key]);
  const knobs = () => $('#knobs').innerHTML = Object.entries(P).map(([k, p]) => `<div class="row"><label style="width:190px" for="k-${k}">${esc(p.name)}</label><input type="range" id="k-${k}" data-k="${k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${val[k]}"><b style="min-width:90px">${val[k]} ${p.unit === 'fraction' ? '' : p.unit}</b>${val[k] !== base[p.key] ? '<span class="tag ai">changed</span>' : ''}</div>`).join('');
  const changed = () => Object.keys(P).filter(k => val[k] !== base[P[k].key]);
  function stack() {
    const ch = changed(); let g = '';
    layers.forEach((l, i) => {
      const y = 40 + (layers.length - 1 - i) * 34, hit = l.params.some(p => ch.includes(p)), done = l.from ? doneMod(l.module) : false;
      const fill = hit ? 'var(--warnbg)' : done ? 'var(--teal)' : i === 0 ? 'var(--tealbg)' : 'var(--paper)', ink = done && !hit ? 'var(--bg)' : 'var(--ink)';
      g += `<path d="M60 ${y} L260 ${y - 22} L460 ${y} L260 ${y + 22} Z" fill="${fill}" stroke="${hit ? 'var(--warn)' : 'var(--teal)'}" stroke-width="${hit ? 2 : 1}"/><path d="M60 ${y} V${y + 8} L260 ${y + 30} L460 ${y + 8} V${y} L260 ${y + 22} Z" fill="${hit ? 'var(--warn)' : 'var(--teal)'}" fill-opacity="${hit ? .5 : .35}"/>`;
      g += `<text x="260" y="${y + 5}" text-anchor="middle" font-size="12" font-family="Inter" font-weight="600" fill="${ink}">${l.module} · ${esc(l.title)}</text>`;
    });
    $('#stack').innerHTML = g;
  }
  function run() {
    const keep = { ...MM.drone }; Object.entries(P).forEach(([k, p]) => MM.drone[p.key] = val[k]);
    let r; try { r = C.checkers.mission({ 'mission_plan.json': planText }) } finally { Object.assign(MM.drone, keep) }
    const k0 = (() => { const keep2 = { ...MM.drone }; try { return C.checkers.mission({ 'mission_plan.json': planText }) } finally { Object.assign(MM.drone, keep2) } })();
    const f = x => x == null ? '—' : (x * 100).toFixed(2) + ' %', ch = changed();
    $('#wiOut').innerHTML = `<table><thead><tr><th></th><th class="n">Baseline</th><th class="n">What-if</th></tr></thead><tbody>
      <tr><td>Reliability, 95 % lower bound</td><td class="n">${f(k0.metrics?.lb)}</td><td class="n"><b>${f(r.metrics?.lb)}</b></td></tr>
      <tr><td>Availability (days flown)</td><td class="n">${f(k0.metrics?.avail)}</td><td class="n"><b>${f(r.metrics?.avail)}</b></td></tr>
      <tr><td>Mission time</td><td class="n">${k0.metrics ? k0.metrics.time.toFixed(0) + ' min' : '—'}</td><td class="n">${r.metrics ? r.metrics.time.toFixed(0) + ' min' : '—'}</td></tr></tbody></table>
      ${ch.length ? `<p><b>Also re-open:</b> ${layers.filter(l => l.params.some(p => ch.includes(p)) && l.module !== 'F0').map(l => `${l.module} ${esc(l.title)}`).join(', ') || 'no other layer yet'}. Those layers own this parameter, so their numbers are now stale.</p>` : ''}
      ${r.checks.filter(c => c.ok === false).length ? `<p style="color:var(--warn)">Failing under the what-if: ${esc(r.checks.filter(c => c.ok === false).map(c => c.msg).join(' · ').slice(0, 400))}</p>` : ''}`;
  }
  knobs(); stack();
  $('#knobs').addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; val[k] = +e.target.value; knobs(); stack(); $(`#k-${k}`).focus() });
  $('#wiRun').onclick = run; $('#wiReset').onclick = () => { Object.entries(P).forEach(([k, p]) => val[k] = base[p.key]); knobs(); stack(); $('#wiOut').innerHTML = '' };
}, { title: 'My drone network' });

/* ---------- post ideas inside lessons ---------- */
const VOICE = "Write as the learner: a senior hardware and system-integration engineer in medtech, building expertise in systems architecture through a self-directed master's-level program and a public drone-delivery case study. First person, plain, specific, no hype, no emojis, no hashtag walls (max 3 at the end). Never mention or hint at the employer, its products or internal data. Claim only what the learner did or can show; cite public sources by name. Open with a concrete hook from the case, give one non-obvious insight, show the evidence (a number, a figure the learner can attach, a short code idea), and end with a genuine question that invites experts to disagree or add experience.";
C.hydrateHooks.push((root, pageId) => {
  $$('[data-post]', root).forEach(el => {
    const P = JSON.parse(el.querySelector('script').textContent), id = `${pageId}:${el.closest('section')?.id || el.id}`, saved = docs.get('posts')[id];
    el.innerHTML = `<details class="hint" style="border-color:var(--teal)"><summary style="color:var(--teal)">Post idea: ${esc(P.title)}</summary>
      <p><b>Hook.</b> ${esc(P.hook)}</p><p><b>Angle.</b> ${esc(P.angle)}</p><p><b>Show.</b> ${esc(P.show)}</p><p><b>Ask the audience.</b> ${esc(P.ask)}</p>
      <p style="font-size:14px;color:var(--mute)">${esc(P.format)} · Why it gets replies: ${esc(P.why)}</p><p style="font-size:13px;color:var(--mute)">The hook describes a likely result. Before you post, replace it with what you actually did and found.</p>
      <div class="row"><button class="ai need-ai" data-a="draft">Draft it in my voice</button><button data-a="save">${saved ? 'Saved to portfolio' : 'Save idea to portfolio'}</button></div><textarea data-mic placeholder="Your draft appears here; edit it before you post." hidden>${esc(saved?.draft || '')}</textarea></details>`;
    const ta = $('textarea', el); if (saved?.draft) ta.hidden = false;
    el.addEventListener('click', async e => {
      const a = e.target.dataset.a; if (!a) return;
      if (a === 'save') { C.saveDoc('posts', id, { ...(docs.get('posts')[id] || {}), title: P.title, page: pageId, idea: P, draft: ta.value, status: docs.get('posts')[id]?.status || 'idea' }); e.target.textContent = 'Saved to portfolio' }
      if (a === 'draft') { ta.hidden = false; e.target.disabled = true; ta.value = 'Drafting…'; try { ta.value = await AI.ask(`${VOICE}\n\nWrite a ${P.format} (LinkedIn post: 150–250 words; article: an outline with headline, 5 section heads and the opening paragraph).\nIdea: ${JSON.stringify(P)}\nLesson context: ${(el.closest('section')?.innerText || '').slice(0, 2500)}`, { onText: ({ text }) => ta.value = text }); C.saveDoc('posts', id, { title: P.title, page: pageId, idea: P, draft: ta.value, status: 'drafted' }) } catch (x) { ta.value = AI.why(x) } e.target.disabled = false }
    });
    ta.addEventListener('change', () => { const cur = docs.get('posts')[id]; if (cur) C.saveDoc('posts', id, { ...cur, draft: ta.value }) });
  });
});

/* ---------- portfolio and evidence log ---------- */
C.views.portfolio = Object.assign(async root => {
  C.topNav('portfolio'); await skP;
  const posts = Object.values(docs.get('posts')), ev = Object.values(docs.get('evidence')).sort((a, b) => (b.date || '').localeCompare(a.date || '')), m = C.mastery();
  const passed = Object.values(C.grades.all).filter(g => g.kind === 'assignment' && g.pass);
  root.innerHTML = `<header class="band" style="background:var(--paper);border-bottom:1px solid var(--rule)"><div class="wrap col"><div class="crumb"><a href="#home">Home</a> › Portfolio</div>
    <h1>Portfolio and evidence</h1><p class="lede">What you can show, not just what you studied: public posts and articles, case studies from passed assignments, and a skills record mapped to the INCOSE competency framework.</p>
    <div class="note"><b>About O-1.</b> This page helps you collect and date evidence such as published material about your work, original contributions and expert judgment. It is not legal advice: the criteria and what counts are set by USCIS, so review your evidence plan with an immigration attorney.</div></div></header>
  <section class="band"><div class="wrap col"><h2>Evidence log</h2><p>Log each post, article, talk, review you were asked to give, or citation of your work, with its link and the response it got.</p>
    <form id="evf" class="row" style="align-items:flex-end"><label>Type<br><select id="evt"><option>LinkedIn post</option><option>Article</option><option>Talk or webinar</option><option>Open-source release</option><option>Invited review or judging</option><option>Media mention or citation</option></select></label><label style="flex:1">Title<br><input type="text" id="evn" required style="width:100%"></label><label>Link (https)<br><input type="text" id="evu" style="width:220px"></label><label>Date<br><input type="text" id="evd" placeholder="YYYY-MM-DD" style="width:130px"></label><label>Reactions / comments / shares<br><input type="text" id="evr" placeholder="e.g. 210 / 34 / 12" style="width:170px"></label><button class="pri">Add</button></form>
    <div class="scroll"><table class="gb"><thead><tr><th>Date</th><th>Type</th><th>Title</th><th>Response</th><th></th></tr></thead><tbody>${ev.length ? ev.map(x => `<tr><td>${esc(x.date || '')}</td><td>${esc(x.type)}</td><td>${/^https:\/\//.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>` : esc(x.name)}</td><td>${esc(x.resp || '')}</td><td><button data-del="${esc(x.id)}" aria-label="Remove">✕</button></td></tr>`).join('') : '<tr><td colspan="5" style="color:var(--mute)">Nothing logged yet. Your first post idea is in the Week 1 lesson.</td></tr>'}</tbody></table></div></div></section>
  <section class="band"><div class="wrap col"><h2>Post and article pipeline</h2>${posts.length ? `<table class="stack"><thead><tr><th>Idea</th><th>Status</th><th></th></tr></thead><tbody>${posts.map(p => `<tr><td><a href="#${esc(p.page)}">${esc(p.title)}</a></td><td><select data-st="${esc(p.id)}">${['idea', 'drafted', 'published'].map(s => `<option${p.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select></td><td>${p.draft ? `<button data-cp="${esc(p.id)}">Copy draft</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<p style="color:var(--mute)">Every lesson section ends with a post idea. Save the ones you like and they collect here.</p>'}</div></section>
  <section class="band"><div class="wrap col"><h2>Case studies</h2>${passed.length ? passed.map(g => `<div class="item"><b>${esc(g.title)}</b> <span class="tag pass">passed</span><div class="row" style="margin-top:8px"><button class="ai need-ai" data-cs="${esc(g.id)}">Draft a one-page public case study</button></div><textarea id="cs-${esc(g.id)}" hidden></textarea></div>`).join('') : '<p style="color:var(--mute)">Pass an assignment and it becomes a one-page public case study for your drone-network repo.</p>'}</div></section>
  <section class="band"><div class="wrap col"><h2>Skills record</h2><p style="color:var(--mute);font-size:14px">${esc(SK.note || '')}</p><table class="stack"><thead><tr><th>Skill</th><th>INCOSE competency</th><th class="n">Level</th><th class="n">Evidence</th></tr></thead><tbody>${SK.skills.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(s.secf)}</td><td class="n">${m[s.id] ? Math.round(m[s.id].v * 100) + ' %' : '—'}</td><td class="n">${m[s.id]?.n || 0}</td></tr>`).join('')}</tbody></table>
    <button id="pfCopy">Copy portfolio summary</button></div></section>`;
  $('#evf').onsubmit = e => { e.preventDefault(); const id = 'ev' + Date.now(); C.saveDoc('evidence', id, { type: $('#evt').value, name: $('#evn').value, url: $('#evu').value.trim(), date: $('#evd').value.trim(), resp: $('#evr').value.trim() }); C.views.portfolio(root) };
  root.addEventListener('click', async e => {
    const d = e.target.dataset;
    if (d.del) { C.delDoc('evidence', d.del); C.views.portfolio(root) }
    if (d.cp) C.copy(docs.get('posts')[d.cp]?.draft || '', e.target);
    if (d.cs) {
      const ta = $('#cs-' + CSS.escape(d.cs)); ta.hidden = false; ta.value = 'Drafting…'; e.target.disabled = true;
      const files = store.get('asg:' + d.cs, {}).files || {}, g = C.grades.get(d.cs);
      try { ta.value = await AI.ask(`${VOICE}\n\nWrite a one-page public case study in Markdown for the learner's public drone-network repo, based ONLY on these submitted files and marks. Sections: Problem, Approach, Result (with the real numbers), What I'd do differently, What I learned about architecture. Mark every number with where it comes from. Synthetic data must be called synthetic.\nMarks: ${JSON.stringify(g)}\nFiles:\n${Object.entries(files).map(([n, t]) => '=== ' + n + '\n' + t.slice(0, 6000)).join('\n').slice(0, 30000)}`, { onText: ({ text }) => ta.value = text }) } catch (x) { ta.value = AI.why(x) }
      e.target.disabled = false;
    }
  });
  root.addEventListener('change', e => { const id = e.target.dataset.st; if (id) C.saveDoc('posts', id, { ...docs.get('posts')[id], status: e.target.value }) });
  $('#pfCopy').onclick = e => C.copy([`Evidence (${ev.length}):`, ...ev.map(x => `- ${x.date} ${x.type}: ${x.name} ${x.url || ''} (${x.resp || 'n/a'})`), '', 'Skills:', ...SK.skills.map(s => `- ${s.name} [${s.secf}]: ${m[s.id] ? Math.round(m[s.id].v * 100) + ' %' : 'not yet'}`)].join('\n'), e.target);
}, { title: 'Portfolio' });

/* ---------- voice: listen and dictate ---------- */
let tts = null, dict = null;
window.claude?.use?.('tts').then(t => { if (t) { tts = t; document.body.classList.add('has-tts'); addListen($('#view')) } }).catch(() => { });
window.claude?.use?.('dictation').then(d => { if (d) { dict = d; document.body.classList.add('has-dict'); addMics(document) } }).catch(() => { });
function addListen(root) {
  if (!tts || !root) return;
  $$('section[data-t]', root).forEach(s => {
    if ($('.listen', s)) return;
    const b = document.createElement('button'); b.className = 'listen'; b.textContent = '▶ Listen'; b.setAttribute('aria-label', 'Listen to this section');
    const h = $('h2', s); h ? h.insertAdjacentElement('afterend', b) : s.prepend(b);
    b.onclick = async () => {
      if (b.dataset.on) { tts.stop(); return }
      const clone = s.cloneNode(true); $$('script,.fig,.runner,svg,button,textarea,.cards,[data-post],[data-check],[data-prompts],table', clone).forEach(x => x.remove());
      const paras = clone.innerText.split(/\n+/).map(x => x.trim()).filter(x => x.length > 2).map(x => ({ text: x.slice(0, 1900) }));
      $$('.listen').forEach(x => { delete x.dataset.on; x.textContent = '▶ Listen' }); b.dataset.on = 1; b.textContent = '■ Stop';
      try { await tts.speak(paras, { language: 'en' }) } catch (e) { } delete b.dataset.on; b.textContent = '▶ Listen';
    };
  });
}
function addMics(root) {
  if (!dict) return;
  $$('textarea', root).forEach(ta => {
    if (ta.dataset.micDone || ta.closest('.runner')) return; ta.dataset.micDone = 1;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mic'; b.textContent = 'Dictate'; b.setAttribute('aria-label', 'Dictate into this box');
    ta.insertAdjacentElement('afterend', b);
    b.onclick = () => {
      if (b.dataset.on) { dict.stop().catch(() => { }); return }
      const startVal = ta.value; let fin = '';
      const offF = dict.onFinal(({ text }) => { fin += (fin ? ' ' : '') + text; ta.value = (startVal ? startVal + ' ' : '') + fin; ta.dispatchEvent(new Event('input', { bubbles: true })) });
      const offP = dict.onPartial(({ text }) => { ta.value = (startVal ? startVal + ' ' : '') + fin + (fin ? ' ' : '') + text });
      const offS = dict.onState(({ state }) => { if (state === 'listening') { b.dataset.on = 1; b.textContent = '■ Stop' } else { delete b.dataset.on; b.textContent = 'Dictate'; [offF, offP, offS].forEach(f => typeof f === 'function' && f()); ta.dispatchEvent(new Event('change', { bubbles: true })) } });
      dict.start().catch(() => { delete b.dataset.on; b.textContent = 'Dictate' });
    };
  });
}
new MutationObserver(() => { addMics(document); addListen($('#view')) }).observe(document.body, { childList: true, subtree: true });
})();
