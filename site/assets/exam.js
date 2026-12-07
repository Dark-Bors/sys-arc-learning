/* Exam engine. Item types:
   mcq (certainty-based marking), multi (select all), numeric (tolerance), order (sequence),
   estimate (Fermi, within a factor), open (rubric, AI-marked), critique (find the flaws in an AI output, AI-marked),
   viva (short oral exam with an AI examiner). Objective items mark instantly; AI items fall back to self-marking. */
(() => {
const C = window.Course, { $, $$, esc, store, ai: AI } = C;
const CBM = { 1: [1, 0], 2: [2, -2], 3: [3, -6] }; // [right, wrong] per certainty level (Gardner-Medwin)
const typeName = { mcq: 'Multiple choice + certainty', multi: 'Select all that apply', numeric: 'Calculation', order: 'Put in order', estimate: 'Estimate', open: 'Open answer · AI-marked', critique: 'Critique the AI · AI-marked', viva: 'Oral exam · AI examiner', board: 'Design review · AI chief engineer' };
const oral = it => it.type === 'viva' || it.type === 'board';

C.exam = (root, X, f, crumb) => {
  const key = 'exam:' + X.id;
  let st = store.get(key, { a: {}, started: null, marks: null, viva: {} });
  const save = () => store.set(key, st);
  const pts = X.items.reduce((a, it) => a + (it.points || 1), 0);

  function head() {
    return `<header class="band" style="background:var(--paper);border-bottom:1px solid var(--rule)"><div class="wrap col">${crumb}
      <div class="kicker">Exam · ${X.minutes} min suggested · ${X.items.length} items · ${pts} points · pass ${X.pass || 70} %</div>
      <h1>${esc(X.title)}</h1><p class="lede">${esc(X.intro)}</p>
      <div class="note"><b>How marking works.</b> Multiple choice uses <b>certainty-based marking</b>: say how sure you are. Sure and right earns 3, sure and wrong costs 6, unsure earns 1 or 0. Honest confidence beats guessing. Open answers and critiques are marked by the AI against a written rubric; you can appeal any mark to the mentor. The AI mentor will coach concepts during the exam, but won't answer items.</div>
      ${st.marks ? '' : `<div class="row"><button class="pri" id="exStart">${st.started ? 'Continue' : 'Start the exam'}</button><span id="exClock" style="color:var(--mute)"></span></div>`}
    </div></header>`;
  }

  function itemHTML(it, i) {
    const a = st.a[it.id] ?? {}, done = !!st.marks, m = st.marks?.[it.id];
    let body = '';
    if (it.type === 'mcq' || it.type === 'multi') {
      const multi = it.type === 'multi';
      body = `<div class="opts">${it.options.map((o, j) => {
        const sel = multi ? (a.sel || []).includes(j) : a.sel === j;
        const right = multi ? it.answers.includes(j) : it.answer === j;
        const cls = done ? (right ? ' right' : sel ? ' wrong' : '') : '';
        return `<label class="opt${cls}"><input type="${multi ? 'checkbox' : 'radio'}" name="${it.id}" data-i="${it.id}" data-j="${j}" ${sel ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${esc(o)}</span></label>` }).join('')}</div>`;
      if (!multi) body += `<div class="conf">How sure are you?${[1, 2, 3].map(c => `<label><input type="radio" name="${it.id}-c" data-c="${it.id}" value="${c}" ${(a.c || 2) == c ? 'checked' : ''} ${done ? 'disabled' : ''}>${['', 'Unsure', 'Fairly sure', 'Certain'][c]}</label>`).join('')}</div>`;
    } else if (it.type === 'numeric' || it.type === 'estimate') {
      body = `<div class="row"><input type="text" inputmode="decimal" data-num="${it.id}" value="${esc(a.v ?? '')}" ${done ? 'disabled' : ''} aria-label="Your answer" style="width:160px"> <span>${esc(it.unit || '')}</span></div>${it.type === 'numeric' ? `<textarea data-txt="${it.id}" placeholder="Show your working (optional, but the mentor reads it)" ${done ? 'disabled' : ''}>${esc(a.work || '')}</textarea>` : ''}`;
    } else if (it.type === 'order') {
      const ord = a.ord || shuffle(it.items.map((_, j) => j), it.id);
      if (!a.ord) { st.a[it.id] = { ...a, ord }; }
      body = `<div class="ord" data-ord="${it.id}">${ord.map((j, k) => `<div><b>${k + 1}</b><span>${esc(it.items[j])}</span>${done ? '' : `<button data-up="${k}" aria-label="Move up">↑</button><button data-dn="${k}" aria-label="Move down">↓</button>`}</div>`).join('')}</div>`;
    } else if (it.type === 'open' || it.type === 'critique') {
      body = (it.artifact ? `<div class="artifact">${esc(it.artifact)}</div>` : '') + `<textarea data-txt="${it.id}" ${done ? 'disabled' : ''} placeholder="${it.type === 'critique' ? 'List each flaw: what is wrong, why it matters, how you would check or fix it.' : 'Your answer…'}">${esc(a.text || '')}</textarea>`;
    } else if (oral(it)) {
      const v = st.viva[it.id] || { turns: [] };
      body = `<div class="viva" id="viva-${it.id}">${[{ r: 'a', t: it.stem }].concat(v.turns).map(t => `<div class="msg ${t.r}">${esc(t.t)}</div>`).join('')}</div>
        ${done || v.final ? '' : `<form class="row" data-viva="${it.id}" style="margin-top:8px"><textarea style="flex:1;min-height:70px" aria-label="Your spoken-style answer" placeholder="Answer as you would out loud…"></textarea><button class="pri need-ai">Answer</button></form><div class="ai-off" style="font-size:14px;color:var(--mute)">The oral exam needs the Claude view of this course; without it this item is left out of your total.</div>`}`;
    }
    let res = '';
    if (done && m) res = `<div class="result ${m.f >= .6 ? 'good' : 'bad'}"><b>${fmt(m.f * (it.points || 1))} / ${it.points || 1}</b> ${esc(m.note || '')}${it.why ? '\n\n' + esc(it.why) : ''}${it.model ? '\n\nModel answer: ' + esc(it.model) : ''}</div>`;
    return `<div class="item${it.type === 'board' ? ' board' : ''}" id="it-${it.id}"><div class="ih"><b>${i + 1} · ${typeName[it.type]}</b><span class="tag">${it.points || 1} pt</span></div><div class="stem">${oral(it) ? esc(it.topic) : esc(it.stem)}</div>${it.bring ? `<p style="font-size:15px"><b>Bring:</b> ${esc(it.bring)}</p>` : ''}${body}${res}</div>`;
  }

  function render() {
    root.innerHTML = head() + `<section class="band"><div class="wrap col" id="exBody">${st.started || st.marks ? X.items.map(itemHTML).join('') + (st.marks ? '' : `<div class="row"><button class="pri" id="exSubmit">Submit for marking</button><span style="color:var(--mute);font-size:14px">Answers save as you go.</span></div>`) : ''}<div id="exResult"></div></div></section>`;
    if (st.marks) showTotal();
    bind();
  }
  const fmt = n => (Math.round(n * 10) / 10).toString();
  function shuffle(a, seed) { let s = [...seed].reduce((h, c) => h * 31 + c.charCodeAt(0) >>> 0, 7); const r = () => (s = s * 16807 % 2147483647) / 2147483647; const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[b[i], b[j]] = [b[j], b[i]] } if (b.every((v, i) => v === i)) b.reverse(); return b }

  let tick = null;
  function bind() {
    $('#exStart')?.addEventListener('click', () => { if (!st.started) st.started = Date.now(); save(); render() });
    clearInterval(tick);
    if (st.started && !st.marks) tick = setInterval(() => { const c = $('#exClock'); if (!c) return clearInterval(tick); const m = Math.floor((Date.now() - st.started) / 6e4); c.textContent = `${m} of ${X.minutes} min used`; c.style.color = m > X.minutes ? 'var(--warn)' : 'var(--mute)' }, 1000);
    const body = $('#exBody'); if (!body) return;
    body.addEventListener('change', e => {
      const t = e.target, d = t.dataset;
      if (d.i) { const it = X.items.find(x => x.id === d.i), a = st.a[d.i] || {}; if (it.type === 'multi') { const s = new Set(a.sel || []); t.checked ? s.add(+d.j) : s.delete(+d.j); a.sel = [...s] } else a.sel = +d.j; st.a[d.i] = a; save() }
      if (d.c) { st.a[d.c] = { ...(st.a[d.c] || {}), c: +t.value }; save() }
    });
    body.addEventListener('input', e => { const d = e.target.dataset; if (d.num) { st.a[d.num] = { ...(st.a[d.num] || {}), v: e.target.value }; save() } if (d.txt) { const it = X.items.find(x => x.id === d.txt); st.a[d.txt] = { ...(st.a[d.txt] || {}), [it.type === 'numeric' ? 'work' : 'text']: e.target.value }; save() } });
    body.addEventListener('click', e => {
      const b = e.target, box = b.closest('[data-ord]'); if (!box || !(b.dataset.up || b.dataset.dn)) return;
      const id = box.dataset.ord, o = st.a[id].ord, k = +(b.dataset.up ?? b.dataset.dn), j = b.dataset.up !== undefined ? k - 1 : k + 1;
      if (j < 0 || j >= o.length) return;[o[k], o[j]] = [o[j], o[k]]; save(); $('#it-' + id).outerHTML = itemHTML(X.items.find(x => x.id === id), X.items.findIndex(x => x.id === id));
    });
    $$('[data-viva]', body).forEach(fm => fm.addEventListener('submit', e => { e.preventDefault(); vivaTurn(fm.dataset.viva, $('textarea', fm)) }));
    $('#exSubmit')?.addEventListener('click', submit);
  }

  /* ---- viva: three exchanges, then a mark ---- */
  async function vivaTurn(id, ta) {
    const it = X.items.find(x => x.id === id), v = st.viva[id] || { turns: [] }, ans = ta.value.trim(); if (!ans || !AI.ready) return;
    v.turns.push({ r: 'u', t: ans }); ta.value = ''; st.viva[id] = v; save();
    const box = $('#viva-' + id); box.insertAdjacentHTML('beforeend', `<div class="msg u">${esc(ans)}</div><div class="msg a">Thinking…</div>`); box.scrollTop = box.scrollHeight;
    const last = box.lastElementChild, n = v.turns.filter(t => t.r === 'u').length;
    const transcript = [{ r: 'a', t: it.stem }, ...v.turns].map(t => (t.r === 'a' ? 'Examiner: ' : 'Candidate: ') + t.t).join('\n');
    try {
      if (it.type === 'board' && n === (it.inject_at || 1) && it.changes?.length) {
        v.change = v.change || it.changes[Math.floor(Math.random() * it.changes.length)];
        const q = `Late change, effective now: ${v.change} What breaks first in your design, what do you change, and what do you re-verify?`;
        last.textContent = q; v.turns.push({ r: 'a', t: q });
      } else if (it.type === 'board' && n < (it.turns || 4)) {
        const q = await AI.ask(`${AI.LEARNER}\nYou chair a design review board (PDR/CDR) as a demanding chief engineer. Fair, never rude, never satisfied by hand-waving. Topic: ${it.topic}. ${v.change ? 'You injected this late requirement change: ' + v.change + '. ' : ''}What a strong answer shows: ${it.rubric.join('; ')}.\nTranscript so far:\n${transcript}\n\nAsk ONE short, pointed question (one or two sentences) that attacks the weakest claim in the last answer: ask for the number, the margin, the evidence, the interface that breaks, or the test that proves it. Do not teach, do not praise, do not give answers.`);
        last.textContent = q; v.turns.push({ r: 'a', t: q });
      } else if (it.type !== 'board' && n < (it.turns || 3)) {
        const q = await AI.ask(`${AI.LEARNER}\nYou are a strict oral examiner for a master's-level systems architecture course. Topic: ${it.topic}. What a strong answer covers: ${it.rubric.join('; ')}.\nTranscript so far:\n${transcript}\n\nAsk ONE short follow-up question that probes the weakest or vaguest part of the last answer, or pushes one level deeper ("what would break this?"). Do not teach, do not give the answer, do not praise. One or two sentences.`);
        last.textContent = q; v.turns.push({ r: 'a', t: q });
      } else {
        const r = await AI.json(`${AI.LEARNER}\nYou are a strict ${it.type === 'board' ? 'design review board chair' : 'oral examiner'}. Topic: ${it.topic}.${v.change ? ' Late change injected: ' + v.change + '.' : ''} Rubric points: ${JSON.stringify(it.rubric)}.\nTranscript:\n${transcript}\n\nMark the candidate. Return {"score": number from 0 to 1, "met": [rubric points clearly demonstrated], "missed": [rubric points missing or wrong], "feedback": "under 80 words, specific"}. Be strict: vague or hand-waving answers earn little.`);
        v.final = { f: Math.max(0, Math.min(1, +r.score || 0)), note: `Met: ${(r.met || []).join('; ') || 'none'}. Missed: ${(r.missed || []).join('; ') || 'none'}. ${r.feedback || ''}` };
        last.textContent = it.type === 'board' ? 'That closes the review. The board\'s verdict appears when you submit the exam.' : 'Thank you, that is the end of the oral. Your mark appears when you submit the exam.'; v.turns.push({ r: 'a', t: last.textContent });
        $(`[data-viva="${id}"]`)?.remove();
      }
      st.viva[id] = v; save();
    } catch (x) { last.textContent = AI.why(x); v.turns.pop(); save() }
  }

  /* ---- marking ---- */
  async function submit() {
    const btn = $('#exSubmit'); btn.disabled = true; btn.textContent = 'Marking…';
    const marks = {};
    for (const it of X.items) {
      const a = st.a[it.id] || {};
      try { marks[it.id] = await markItem(it, a) } catch (x) { marks[it.id] = { f: null, note: AI.why(x), self: true } }
    }
    st.marks = marks; st.finished = Date.now(); save(); C.recordItems?.(X, marks, st.a, X.id); render(); window.scrollTo(0, 0);
  }
  async function markItem(it, a) {
    if (it.type === 'mcq') { if (a.sel == null) return { f: 0, note: 'No answer.' }; const c = a.c || 2, ok = a.sel === it.answer, raw = CBM[c][ok ? 0 : 1]; return { f: raw / 3, note: `${ok ? 'Right' : 'Wrong'} at "${['', 'Unsure', 'Fairly sure', 'Certain'][c]}": ${raw > 0 ? '+' : ''}${raw} certainty marks.`, cbm: { c, ok } } }
    if (it.type === 'multi') { const s = a.sel || [], good = s.filter(j => it.answers.includes(j)).length, bad = s.length - good; const f = Math.max(0, (good - bad) / it.answers.length); return { f, note: `${good} of ${it.answers.length} correct picks, ${bad} wrong.` } }
    if (it.type === 'numeric') { const v = parseFloat(String(a.v || '').replace(',', '.')); if (isNaN(v)) return { f: 0, note: 'No number given.' }; const tol = it.tol_pct != null ? Math.abs(it.answer) * it.tol_pct / 100 : (it.tol ?? 0); const ok = Math.abs(v - it.answer) <= tol, near = Math.abs(v - it.answer) <= 3 * tol; return { f: ok ? 1 : near ? .5 : 0, note: `Expected ${it.answer} ${it.unit || ''} (±${fmt(tol)}). You gave ${v}.` } }
    if (it.type === 'estimate') { const v = parseFloat(String(a.v || '').replace(',', '.')); if (!(v > 0)) return { f: 0, note: 'No estimate given.' }; const r = Math.max(v / it.answer, it.answer / v), k = it.factor || 2; return { f: r <= k ? 1 : r <= k * k ? .5 : 0, note: `Reference ${it.answer} ${it.unit || ''}; you were off by ×${fmt(r)} (full marks within ×${k}).` } }
    if (it.type === 'order') { const o = a.ord || []; let ok = 0; for (let k = 0; k < o.length - 1; k++) if (o[k + 1] === o[k] + 1) ok++; const f = o.every((v, k) => v === k) ? 1 : ok / (o.length - 1) * .8; return { f, note: `Correct order: ${it.items.join(' → ')}.` } }
    if (oral(it)) { const v = st.viva[it.id]?.final; return v ? v : { f: null, note: 'Oral not completed: left out of the total.', skip: true } }
    // open / critique: AI marking with a strict rubric
    const text = (a.text || '').trim();
    if (text.length < 20) return { f: 0, note: 'No real answer given.' };
    if (!AI.ready) return { f: null, note: 'Self-mark this item against the rubric below.', self: true };
    const rub = it.type === 'critique' ? it.flaws.map(x => 'Finds: ' + x) : it.rubric;
    const r = await AI.json(`${AI.LEARNER}\nYou are a strict examiner. Mark this ${it.type === 'critique' ? 'critique of an AI-generated artifact' : 'open answer'} against the rubric. Award a rubric point only if the answer clearly and correctly makes it; partial or vague = not awarded. ${it.type === 'critique' ? 'Also note any extra valid flaws the candidate found (worth a small bonus) and any false claims (a penalty).' : ''}\n\nQuestion: ${it.stem}\n${it.artifact ? 'Artifact:\n' + it.artifact + '\n' : ''}Rubric points: ${JSON.stringify(rub)}\n${it.model ? 'Model answer: ' + it.model + '\n' : ''}Candidate answer: ${text}\n\nReturn {"awarded":[true/false per rubric point, same order], "bonus": 0 to 0.1, "penalty": 0 to 0.3, "feedback": "under 90 words: what was right, what was missed, one push deeper"}.`);
    const aw = (r.awarded || []).filter(Boolean).length, f = Math.max(0, Math.min(1, aw / rub.length + (+r.bonus || 0) - (+r.penalty || 0)));
    return { f, note: `${aw} of ${rub.length} rubric points. ${r.feedback || ''}`, ai: true };
  }

  function showTotal() {
    const M = st.marks; let got = 0, max = 0; const selfItems = [];
    X.items.forEach(it => { const m = M[it.id]; if (!m || m.skip) return; if (m.f == null) { selfItems.push(it); return } got += m.f * (it.points || 1); max += it.points || 1 });
    // self-marking for AI items when AI is unavailable
    const self = st.self || {};
    selfItems.forEach(it => { const ticks = self[it.id] || []; const rub = it.type === 'critique' ? it.flaws : it.rubric; got += ticks.filter(Boolean).length / rub.length * (it.points || 1); max += it.points || 1 });
    const pct = max ? Math.max(0, got / max * 100) : 0, pass = pct >= (X.pass || 70);
    const cb = X.items.filter(it => M[it.id]?.cbm).map(it => M[it.id].cbm), cal = [1, 2, 3].map(c => { const xs = cb.filter(x => x.c === c); return xs.length ? `${['', 'Unsure', 'Fairly sure', 'Certain'][c]}: ${xs.filter(x => x.ok).length}/${xs.length} right` : null }).filter(Boolean).join(' · ');
    $('#exResult').innerHTML = `<div class="item" style="border-color:${pass ? 'var(--ok)' : 'var(--warn)'}"><div class="score-big">${Math.round(pct)} %</div><p><span class="tag ${pass ? 'pass' : 'fail'}">${pass ? 'Pass' : 'Not yet'}</span> ${fmt(got)} of ${fmt(max)} points · pass mark ${X.pass || 70} %</p>${cal ? `<p><b>Calibration:</b> ${cal}. Certain and wrong is the expensive mistake in engineering too.</p>` : ''}
      ${selfItems.length ? `<h3>Self-mark these items</h3>${selfItems.map(it => { const rub = it.type === 'critique' ? it.flaws : it.rubric; return `<div class="prompt"><b>${esc(it.stem.slice(0, 120))}</b>${rub.map((r, k) => `<label class="opt"><input type="checkbox" data-self="${it.id}" data-k="${k}" ${(self[it.id] || [])[k] ? 'checked' : ''}><span>${esc(r)}</span></label>`).join('')}</div>` }).join('')}` : ''}
      ${!pass ? `<p><b>Remediation:</b> reread the sections behind the items you lost, then retake. Your best mark counts.</p>` : ''}
      <div class="row"><button id="exRetake">Retake</button><button id="exCopy">Copy result for the mentor</button></div></div>`;
    $$('[data-self]').forEach(c => c.onchange = () => { const s = st.self = st.self || {}; (s[c.dataset.self] = s[c.dataset.self] || [])[+c.dataset.k] = c.checked; save(); showTotal() });
    $('#exRetake').onclick = () => { st = { a: {}, started: null, marks: null, viva: {} }; save(); render() };
    $('#exCopy').onclick = e => C.copy(JSON.stringify({ exam: X.id, pct: Math.round(pct), pass, items: Object.fromEntries(X.items.map(it => [it.id, M[it.id]?.f == null ? 'self' : +M[it.id].f.toFixed(2)])) }), e.target);
    const g = C.grades.get(X.id);
    const rec = { kind: 'exam', title: X.title, pct: Math.round(pct), pass, points: +fmt(got), max: +fmt(max), finished: st.finished };
    if (!g || g.finished !== st.finished) C.grades.save(X.id, rec); else if (g.pct !== rec.pct) C.grades.save(X.id, rec, true);
  }
  render();
};
})();
