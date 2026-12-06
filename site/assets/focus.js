/* Focus layer: "Do this now" on the home page, focus mode (one part at a time, extras folded away),
   25-minute parts with "done when" and resume, a summary at the top of each lesson,
   and a 5-minute check-in with Claude at the end of each lesson.
   Per-page data comes from pages.json: question (what the lesson answers), done ({sectionId: "done when" text}), optional. */
(() => {
const C = window.Course, { $, $$, esc, store } = C, AI = C.ai, G = C.grades;
const focusOn = () => store.get('focus', true);
const GRADED = ['exam', 'assignment', 'drill'];
const LONG = 45, CAP = 25; // a section this long gets step boxes; parts are grouped up to CAP minutes

/* ---------- top-bar switch ---------- */
const sw = document.createElement('button'); sw.id = 'focusSw'; sw.type = 'button';
const paintSw = () => { sw.textContent = focusOn() ? 'Focus mode: on' : 'Focus mode: off'; sw.setAttribute('aria-pressed', focusOn()); document.body.classList.toggle('focus', focusOn()) };
sw.onclick = () => { store.set('focus', !focusOn()); paintSw(); C.route() };
$('.top')?.appendChild(sw); paintSw();

/* ---------- helpers ---------- */
const flat = () => C.cat.modules.flatMap(m => m.weeks.flatMap(w => (w.pages || []).map(p => ({ m, w, p }))));
const mins = s => parseInt($('.time', s)?.textContent || '0', 10) || 0;
const htmlCache = {};
async function sectionsOf(p) {
  if (!htmlCache[p.id]) { const t = await C.fetchText(p.src); const d = new DOMParser().parseFromString(t, 'text/html'); htmlCache[p.id] = $$('section[data-t]', d).map(s => ({ id: s.id, t: s.dataset.t, min: mins(s) })) }
  return htmlCache[p.id];
}
function chunk(secs) { // greedy groups of consecutive sections up to CAP minutes; a long section stands alone
  const out = []; let cur = null;
  secs.forEach(s => { if (!cur || cur.min + s.min > CAP || s.min >= CAP) { cur = { secs: [], min: 0 }; out.push(cur) } cur.secs.push(s); cur.min += s.min; if (s.min >= CAP) cur = null });
  return out;
}
const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] };
const doneMap = id => store.get('done:' + id, {});
const chunkDone = (id, c) => { const d = doneMap(id); return c.secs.every(s => d[s.id]) };
function gradedState(p) { const g = G.get(p.id); return !g ? 'todo' : g.pass ? 'done' : 'retry' }
function lessonDoneQuick(p) { const n = store.get('nsec:' + p.id, 0), d = doneMap(p.id); return n > 0 && Object.values(d).filter(Boolean).length >= n }
const pageDone = p => p.kind === 'lesson' ? lessonDoneQuick(p) : gradedState(p) === 'done';
const shortKind = (p, i) => p.kind === 'lesson' ? 'Lesson ' + i : p.kind === 'exam' ? 'Exam' : p.kind === 'drill' ? 'Drill' : p.optional ? 'Mission' : 'Studio';
const recapBefore = id => { const f = flat(), i = f.findIndex(x => x.p.id === id); for (let j = i - 1; j >= 0; j--) { const r = store.get('recap:' + f[j].p.id, null); if (r?.remember) return { r, p: f[j].p } } return null };

function weekStrip(w, cur) {
  let li = 0;
  return `<ol class="wkstrip" aria-label="This week">${(w.pages || []).map(p => { if (p.kind === 'lesson') li++; const st = pageDone(p) ? ' done' : ''; return `<li class="${p.id === cur ? 'cur' : ''}${st}${p.optional ? ' opt' : ''}"><a href="#${p.id}"><b>${pageDone(p) ? '✓ ' : ''}${shortKind(p, li)}</b><small>${esc(p.hours ? p.hours + ' h' : '')}${p.optional ? ' · optional' : ''}</small></a></li>` }).join('')}</ol>`;
}

/* ---------- next step ---------- */
async function nextStep() {
  for (const x of flat()) {
    const p = x.p; if (p.optional) continue;
    if (p.kind === 'lesson') {
      const secs = await sectionsOf(p); store.set('nsec:' + p.id, secs.length);
      const cs = chunk(secs), i = cs.findIndex(c => !chunkDone(p.id, c));
      if (i >= 0) return { ...x, part: i, parts: cs.length, c: cs[i] };
      if (!store.get('recap:' + p.id, null)) return { ...x, checkin: true, parts: cs.length };
    } else { const s = gradedState(p); if (s !== 'done') return { ...x, retry: s === 'retry' } }
  }
  return null;
}
const DONE_GRADED = { exam: 'you score 70 % or more', assignment: 'the checker passes and the rubric average is 3.0 or more, nothing below 2', drill: 'you finish the drill and read the debrief' };
async function nowCard(el) {
  const n = await nextStep().catch(e => { console.error(e); return null });
  if (!n) { el.innerHTML = `<div class="kicker">Do this now</div><h2>Everything built so far is done</h2><p>The next module is built before you reach it. Meanwhile, clear your <a href="#review">review queue</a>.</p>`; return }
  const { w, p } = n, d = p.done || {};
  let what, sub = '', when, mins, label = 'Start';
  if (n.checkin) { what = `Check-in for “${esc(p.title)}”`; mins = 5; when = 'you have answered three short questions and written the one thing to remember'; label = 'Do the check-in' }
  else if (n.c) { what = esc(p.title); sub = `Part ${n.part + 1} of ${n.parts}: ${n.c.secs.map(s => esc(s.t)).join(', ')}`; mins = n.c.min; when = n.c.secs.map(s => d[s.id]).filter(Boolean).map(esc).join('; ') || 'you have ticked this part as done'; if (n.part > 0 || Object.keys(doneMap(p.id)).length) label = 'Continue' }
  else { what = `${C.kindName[p.kind] || p.kind}: ${esc(p.title)}`; mins = Math.round((p.hours || 1) * 60); when = DONE_GRADED[p.kind] || 'you have finished it'; if (n.retry) { what = 'Try again: ' + what; label = 'Retake' } }
  const rc = recapBefore(p.id);
  el.innerHTML = `<div class="kicker">Do this now · Week ${w.week}</div>
    <h2>${what}</h2>${sub ? `<p class="nowsub">${sub}</p>` : ''}
    <p class="nowmeta"><span>About ${mins >= 60 ? (mins / 60).toFixed(1).replace('.0', '') + ' h' : mins + ' min'}</span>${mins > CAP && p.kind === 'lesson' ? '<span>Long part: tick each step, stop any time</span>' : ''}</p>
    <p><b>You're done when</b> ${when}.</p>
    ${rc ? `<details class="recall"><summary>Warm-up: what did you say you'd remember from “${esc(rc.p.title)}”? Try to recall it, then open.</summary><p>${esc(rc.r.remember)}</p></details>` : ''}
    <a class="btn pri nowgo" href="#${p.id}">${label} →</a>`;
  $('.nowgo', el).onclick = () => store.set('goto', { id: p.id, part: n.c ? n.part : n.checkin ? 'checkin' : null });
}

/* ---------- home ---------- */
C.on('route', h => {
  if (h !== 'home') return;
  const v = C.main(), card = document.createElement('section'); card.className = 'band nowband';
  card.innerHTML = '<div class="wrap"><div class="now" aria-live="polite"><div class="kicker">Do this now</div><p>Finding your next step…</p></div></div>';
  if (focusOn()) {
    const more = document.createElement('details'); more.className = 'wrap homemore';
    more.innerHTML = '<summary>Course map, skills and progress</summary>';
    while (v.firstChild) more.appendChild(v.firstChild);
    const b = document.createElement('section'); b.className = 'band'; b.appendChild(more); v.appendChild(b);
  }
  v.prepend(card); nowCard($('.now', card));
});

/* ---------- lessons: summary, parts, extras, check-in ---------- */
C.hydrateHooks.push((root, id) => {
  const f = C.findPage(id); if (!f || f.p.kind !== 'lesson') return;
  const { w, p } = f, secs = $$('section[data-t]', root); if (!secs.length) return;
  store.set('nsec:' + id, secs.length);
  const info = secs.map(s => ({ id: s.id, t: s.dataset.t, min: mins(s) })), cs = chunk(info), d = p.done || {};
  const focus = focusOn();

  // summary at the top
  const rc = recapBefore(id), sum = document.createElement('section'); sum.className = 'band summary';
  sum.innerHTML = `<div class="wrap col"><div class="sumbox">
    ${p.question ? `<p class="lq"><span>This lesson answers</span>${esc(p.question)}</p>` : ''}
    <p class="sumline">${cs.length} short parts (most about ${median(cs.map(c => c.min))} min), then a 5-minute check-in. Your place is saved.</p>
    <div class="wkfit"><span>This week</span>${weekStrip(w, id)}</div>
    ${rc ? `<details class="recall"><summary>Warm-up: recall the one thing from “${esc(rc.p.title)}”, then open to check.</summary><p>${esc(rc.r.remember)}</p></details>` : ''}
  </div></div>`;
  const toc = $('nav.toc', root); (toc || secs[0]).before(sum);

  // done-when line on every section
  secs.forEach(s => { if (d[s.id]) { const x = document.createElement('p'); x.className = 'donewhen'; x.innerHTML = `<b>Done when</b> ${esc(d[s.id])}.`; $('.time', s)?.after(x) } });

  // long sections: step boxes so you can stop after any step
  secs.filter(s => mins(s) >= LONG).forEach(s => {
    const ol = $('.wrap > ol, .col > ol', s); if (!ol) return;
    const k = `steps:${id}:${s.id}`, st = store.get(k, {});
    const note = document.createElement('p'); note.className = 'longnote'; note.textContent = `Long part (${mins(s)} min). Tick each step as you finish it. Stop after any step; you will come back to the first unticked one.`;
    ol.before(note);
    [...ol.children].forEach((li, i) => {
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.className = 'stepcb'; cb.checked = !!st[i]; cb.setAttribute('aria-label', 'Step ' + (i + 1) + ' done');
      cb.onchange = () => { st[i] = cb.checked; store.set(k, st); li.classList.toggle('ticked', cb.checked) };
      li.classList.toggle('ticked', cb.checked); li.prepend(cb);
    });
  });

  // check-in band
  const ck = document.createElement('section'); ck.className = 'band checkin'; ck.id = 's-checkin';
  secs[secs.length - 1].after(ck); checkin(ck, root, p);

  if (!focus) return;
  // fold extras away
  secs.forEach(s => {
    const xs = $$('[data-post], .note', s).filter(x => !x.classList.contains('note') || /^\s*(Extend|Optional)/i.test(x.textContent));
    if (s.id !== 's-watch' && $$('.runner, .fig, ol, pre, table', s).length) xs.push(...$$('.cards', s));
    if (!xs.length) return;
    const det = document.createElement('details'); det.className = 'more';
    det.innerHTML = `<summary>More for this part (${[...new Set(xs.map(x => x.matches('[data-post]') ? 'post idea' : x.matches('.cards') ? 'links' : 'optional extension'))].join(', ')})</summary>`;
    xs.forEach(x => det.appendChild(x));
    const row = $('.done-row', s); row ? row.before(det) : ($('.col:last-child', s) || $('.wrap', s) || s).appendChild(det);
  });

  // one part at a time
  const parts = [...cs.map(c => c.secs.map(x => document.getElementById(x.id))), [ck]];
  const g = store.get('goto', null); if (g?.id === id) store.set('goto', null);
  let cur = g?.id === id ? (g.part === 'checkin' ? parts.length - 1 : g.part ?? 0) : store.get('part:' + id, null);
  if (cur == null) { cur = cs.findIndex(c => !chunkDone(id, c)); if (cur < 0) cur = parts.length - 1 }
  const bar = document.createElement('div'); bar.className = 'partbar wrap';
  const foot = document.createElement('div'); foot.className = 'partfoot band';
  root.querySelectorAll('.done-row').forEach(r => r.hidden = true);
  function show(i, scroll) {
    cur = Math.max(0, Math.min(parts.length - 1, i)); store.set('part:' + id, cur);
    parts.flat().forEach(s => s.classList.add('off')); parts[cur].forEach(s => s.classList.remove('off'));
    const last = cur === parts.length - 1, c = cs[cur];
    bar.innerHTML = `<div class="dots" aria-label="Parts">${parts.map((_, j) => `<button type="button" data-p="${j}" class="${j === cur ? 'on' : ''}${j < cs.length && chunkDone(id, cs[j]) ? ' ok' : ''}" aria-label="Part ${j + 1}">${j + 1}</button>`).join('')}</div>
      <span>${last ? 'Check-in · 5 min' : `Part ${cur + 1} of ${cs.length} · about ${c.min} min`}</span>`;
    foot.innerHTML = `<div class="wrap row" style="justify-content:space-between">${cur > 0 ? '<button type="button" data-nav="-1">← Back</button>' : '<span></span>'}${last ? '' : `<button type="button" class="pri" data-nav="done">${chunkDone(id, c) ? 'Next part →' : "I'm done with this part →"}</button>`}</div>`;
    parts[cur][0].before(bar); parts[cur][parts[cur].length - 1].after(foot);
    if (c) { const firstOpen = $$('.stepcb', parts[cur][0]).find(x => !x.checked); if (firstOpen && scroll !== false && $$('.stepcb:checked', parts[cur][0]).length) { firstOpen.closest('li').scrollIntoView({ block: 'center' }); return } }
    if (scroll) bar.scrollIntoView({ block: 'start' });
  }
  bar.addEventListener('click', e => { const j = e.target.dataset.p; if (j != null) show(+j, true) });
  foot.addEventListener('click', e => {
    const a = e.target.dataset.nav; if (!a) return;
    if (a === 'done') { cs[cur].secs.forEach(s => { const cb = $(`#${s.id} .done-row input`, root); if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event('change')) } }); show(cur + 1, true) }
    else show(cur - 1, true);
  });
  toc?.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; const j = parts.findIndex(ps => ps.some(s => s.id === a.dataset.s)); if (j >= 0 && j !== cur) show(j, false) }, true);
  show(cur, !!g);
});

/* ---------- 5-minute check-in ---------- */
function checkin(el, root, p) {
  const k = 'recap:' + p.id, saved = store.get(k, null);
  const pageText = () => [p.title, p.question, ...$$('h2, .obj li, .why, .q', root).map(x => x.innerText)].filter(Boolean).join('\n').slice(0, 3500);
  const local = $$('[data-check] script', root).map(s => { try { return JSON.parse(s.textContent).q } catch (e) { return null } }).filter(Boolean).slice(0, 3);
  el.innerHTML = `<div class="wrap col"><div class="time">5 min</div><h2>Check-in: what stuck?</h2>
    <p>Three short questions on this lesson, then the one thing to carry into the next session. It comes back as a warm-up next time.</p>
    <div class="ckq"></div>
    <label class="cklab">The one thing I'll remember<textarea class="ckrem" rows="2" placeholder="One sentence, in your own words">${esc(saved?.remember || '')}</textarea></label>
    <div class="row"><button type="button" class="pri" data-c="start">${AI.ready ? 'Ask me three questions' : 'Show three questions'}</button><button type="button" data-c="finish" hidden>${AI.ready ? 'Get feedback' : 'Save'}</button><button type="button" data-c="save">Save the one thing</button></div>
    <div class="ckfb" aria-live="polite">${saved?.remember ? '<p class="ok">Saved. It will show as a warm-up before your next session.</p>' : ''}</div></div>`;
  let qs = [];
  const fb = $('.ckfb', el), qBox = $('.ckq', el), rem = $('.ckrem', el);
  const save = extra => { store.set(k, { ...(store.get(k, {}) || {}), ...extra, remember: rem.value.trim(), at: new Date().toISOString() }); C.emit('progress') };
  const render = () => { qBox.innerHTML = qs.map((q, i) => `<label class="cklab">${i + 1}. ${esc(q)}<textarea rows="2" data-i="${i}"></textarea></label>`).join(''); $('[data-c=finish]', el).hidden = false };
  el.addEventListener('click', async e => {
    const a = e.target.dataset.c; if (!a) return;
    if (a === 'save') { if (!rem.value.trim()) { fb.textContent = 'Write one sentence first.'; return } save({}); fb.innerHTML = '<p class="ok">Saved. It will show as a warm-up before your next session.</p>'; return }
    if (a === 'start') {
      if (!AI.ready) { qs = local.length ? local : ['What is the main idea of this lesson, in one sentence?', 'Where would it change a decision on the drone network?', 'What would you check before trusting it?']; render(); fb.innerHTML = '<p class="mute">Answer in a line each. With the course open in Claude, Claude asks the questions and gives feedback.</p>'; return }
      e.target.disabled = true; fb.textContent = 'Writing three questions…';
      try { const r = await AI.json(`${AI.LEARNER}\nYou run a 5-minute end-of-session check-in. Write exactly 3 short questions (under 25 words each) on the lesson below: one recall, one application to the drone network, one "how would you check it". No answers. JSON: {"questions":["","",""]}\n\nLesson:\n${pageText()}`); qs = (r.questions || []).slice(0, 3); render(); fb.textContent = '' }
      catch (x) { qs = local.length ? local : []; if (qs.length) render(); fb.textContent = AI.why(x) }
      e.target.disabled = false; return;
    }
    if (a === 'finish') {
      const ans = qs.map((q, i) => ({ q, a: $(`[data-i="${i}"]`, el)?.value.trim() || '' }));
      if (ans.filter(x => x.a.length > 3).length < qs.length) { fb.textContent = 'Answer each question in a line first.'; return }
      if (!AI.ready) { save({ qs: ans }); fb.innerHTML = rem.value.trim() ? '<p class="ok">Saved. Compare your answers with the self-check answers above.</p>' : '<p>Saved your answers. Now write the one thing you will remember.</p>'; return }
      e.target.disabled = true; fb.textContent = 'Reading your answers…';
      try {
        const r = await AI.json(`${AI.LEARNER}\nYou are a strict, kind mentor closing a 5-minute check-in. For each answer give one line: right, partly right or wrong, and the fix. Then give the single most useful idea to carry forward, in one sentence the learner could have written. JSON: {"feedback":["","",""],"remember":""}\n\nLesson:\n${pageText()}\n\nAnswers:\n${JSON.stringify(ans)}`);
        fb.innerHTML = `<ol>${(r.feedback || []).map(t => `<li>${esc(t)}</li>`).join('')}</ol>`;
        if (!rem.value.trim() && r.remember) rem.value = r.remember;
        save({ qs: ans, feedback: r.feedback }); fb.insertAdjacentHTML('beforeend', '<p class="ok">Saved. Edit the one thing if you would put it differently.</p>');
      } catch (x) { fb.textContent = AI.why(x) }
      e.target.disabled = false;
    }
  });
  rem.addEventListener('change', () => { if (store.get(k, null)) save({}) });
}

/* ---------- strip on studios, exams and drills ---------- */
C.on('page', f => {
  if (!f || f.p.kind === 'lesson') return;
  const s = document.createElement('div'); s.className = 'band summary'; s.innerHTML = `<div class="wrap"><div class="wkfit"><span>This week</span>${weekStrip(f.w, f.p.id)}</div>${f.p.optional ? '<p class="mute" style="margin:8px 0 0">Optional. Do it when the core week is done and you have time left.</p>' : ''}</div>`;
  C.main().prepend(s);
});
})();
