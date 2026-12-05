/* Assignment engine: brief, inputs, AI policy, deliverable files, hidden tiered hints,
   an automatic checker (a widget that tests the submitted files), and AI marking on the program rubric. */
(() => {
const C = window.Course, { $, $$, esc, store, ai: AI } = C;
const DIMS = ['Correctness', 'Completeness & consistency', 'Reasoning', 'Communication', 'AI use'];

C.checkers = C.checkers || {};   // name -> (files: {name: text}, A) => {checks:[{ok, msg}], metrics:{}, summary}

C.assignment = (root, A, f, crumb) => {
  const key = 'asg:' + A.id;
  const st = store.get(key, { hints: {}, files: {}, check: null, mark: null });
  const save = () => store.set(key, st);
  const table = t => `<div class="scroll"><table class="stack"><thead><tr>${t.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const list = xs => `<ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;

  root.innerHTML = `<header class="band" style="background:var(--paper);border-bottom:1px solid var(--rule)"><div class="wrap">${crumb}
    <div class="kicker">Assignment · ${A.hours} h · ${esc(A.mode)} · rubric-marked</div>
    <h1>${esc(A.title)}</h1><p class="lede col">${esc(A.summary)}</p>
    ${A.figure ? `<div class="fig" data-w="${A.figure}"></div>` : ''}
  </div></header>
  <section class="band"><div class="wrap brief">
    <div>
      <h2>The request</h2>${A.scenario.map(p => `<p>${esc(p)}</p>`).join('')}
      ${A.inputs.map(i => `<h3>${esc(i.title)}</h3>${i.text ? `<p>${esc(i.text)}</p>` : ''}${i.table ? table(i.table) : ''}${i.list ? list(i.list) : ''}`).join('')}
      ${A.schema ? `<h3>File format: mission_plan.json</h3><div class="artifact">${esc(A.schema)}</div><button id="copySchema">Copy the template</button>` : ''}
      <h3>What you must produce</h3>${list(A.tasks)}
      <h3>Acceptance criteria</h3><p>The automatic checker below tests these where it can. The rest are marked on the rubric.</p>${list(A.acceptance)}
      <h3>How to use AI on this one</h3>
      <table class="stack"><thead><tr><th>Encouraged</th><th>Required</th><th>Not allowed</th></tr></thead><tbody><tr><td>${list(A.ai.encouraged)}</td><td>${list(A.ai.required)}</td><td>${list(A.ai.forbidden)}</td></tr></tbody></table>
      ${A.prompts ? `<div data-prompts><script type="application/json">${JSON.stringify(A.prompts).replace(/</g, '\\u003c')}</script></div>` : ''}
      <h3>Stuck? Hidden hints</h3><p style="color:var(--mute)">Try for at least 30 minutes first. Each hint has three levels, from a nudge to nearly the method. Hints you open are recorded and shown to the marker, without penalty: knowing when to ask is a skill.</p>
      <div id="hints"></div>
    </div>
    <aside class="side">
      <h3>Deliverables</h3><ul class="deliv">${A.deliverables.map(d => `<li><code>${esc(d.file)}</code><span>${esc(d.what)}${d.optional ? ' <span class="tag">optional</span>' : ''}</span></li>`).join('')}</ul>
      <h3 style="margin-top:18px">Rubric</h3><table class="rub" style="font-size:14px"><tbody>${A.rubric.map((r, k) => `<tr><td>${esc(DIMS[k])}</td><td><b>4:</b> ${esc(r[0])}<br><b>2:</b> ${esc(r[1])}</td></tr>`).join('')}</tbody></table>
      <p style="font-size:14px;color:var(--mute)">Pass: average ≥ 3.0 and no dimension below 2.</p>
    </aside>
  </div></section>
  <section class="band" id="submit"><div class="wrap col">
    <h2>Submit and get marked</h2>
    <p>Add your deliverable files (text formats: .py, .json, .md, .csv, .txt, .ipynb). Nothing leaves your browser except to the AI marker in Claude.</p>
    <div class="drop" id="drop" tabindex="0">Drop files here or <label style="color:var(--teal);cursor:pointer;text-decoration:underline">choose files<input type="file" id="pick" multiple hidden></label></div>
    <ul class="files" id="files"></ul>
    <div class="row"><button class="pri" id="runCheck">Run the automatic checker</button><button class="ai need-ai" id="runMark">Get AI marking</button><button id="clearFiles">Clear files</button></div>
    <div id="checkOut"></div><div id="markOut"></div>
  </div></section>`;

  C.hydrate(root, A.id);
  $('#copySchema')?.addEventListener('click', e => C.copy(A.schema.replace(/\s*\/\/.*$/gm, ''), e.target));

  /* hints */
  const hb = $('#hints');
  hb.innerHTML = A.hints.map((h, i) => `<details class="hint" data-h="${i}"><summary>${esc(h.title)}</summary>${h.tiers.map((t, k) => `<div data-tier="${k}" ${k > (st.hints[i] ?? -1) ? 'hidden' : ''}><p><b>Level ${k + 1}.</b> ${esc(t)}</p></div>`).join('')}<p><button data-more="${i}">${(st.hints[i] ?? -1) < 0 ? 'Show level 1' : 'Show next level'}</button></p></details>`).join('');
  hb.addEventListener('click', e => {
    const i = e.target.dataset.more; if (i === undefined) return;
    const lvl = Math.min(A.hints[i].tiers.length - 1, (st.hints[i] ?? -1) + 1); st.hints[i] = lvl; save();
    $$(`[data-h="${i}"] [data-tier]`, hb).forEach(d => d.hidden = +d.dataset.tier > lvl);
    e.target.textContent = lvl >= A.hints[i].tiers.length - 1 ? 'All levels shown' : 'Show next level'; e.target.disabled = lvl >= A.hints[i].tiers.length - 1;
  });

  /* files */
  const drawFiles = () => {
    const want = A.deliverables.filter(d => !d.optional).map(d => d.file.split('/').pop());
    const have = Object.keys(st.files);
    $('#files').innerHTML = have.map(n => `<li><code>${esc(n)}</code><span>${(st.files[n].length / 1024).toFixed(1)} kB</span></li>`).join('') + want.filter(w => !have.includes(w)).map(w => `<li style="color:var(--mute)"><code>${esc(w)}</code><span>missing</span></li>`).join('');
  };
  async function addFiles(list) {
    for (const file of list) { if (file.size > 400 * 1024) { alertBox(file.name + ' is over 400 kB: submit a smaller text file.'); continue } st.files[file.name] = await file.text() }
    try { save() } catch (e) { } drawFiles();
  }
  const alertBox = m => $('#checkOut').innerHTML = `<div class="result bad">${esc(m)}</div>`;
  $('#pick').onchange = e => addFiles(e.target.files);
  const drop = $('#drop');
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over') });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files) });
  $('#clearFiles').onclick = () => { st.files = {}; st.check = null; save(); drawFiles(); $('#checkOut').innerHTML = '' };
  drawFiles();

  /* checker */
  function showCheck(r) {
    $('#checkOut').innerHTML = `<h3>Checker</h3><p>${esc(r.summary || '')}</p><ul class="checks">${r.checks.map(c => `<li class="${c.ok === true ? 'ok' : c.ok === false ? 'no' : 'info'}">${esc(c.msg)}</li>`).join('')}</ul>`;
  }
  $('#runCheck').onclick = () => {
    const fn = C.checkers[A.checker]; if (!fn) { alertBox('No automatic checker for this assignment.'); return }
    try { st.check = fn(st.files, A); save(); showCheck(st.check) } catch (e) { alertBox('Checker error: ' + e.message) }
  };
  if (st.check) showCheck(st.check);

  /* AI marking */
  function showMark(m) {
    const avg = m.dims.reduce((a, d) => a + d.score, 0) / m.dims.length, pass = avg >= 3 && m.dims.every(d => d.score >= 2);
    $('#markOut').innerHTML = `<div class="item" style="border-color:${pass ? 'var(--ok)' : 'var(--warn)'}"><div class="score-big">${avg.toFixed(2)} / 4</div><p><span class="tag ${pass ? 'pass' : 'fail'}">${pass ? 'Pass (provisional)' : 'Not yet'}</span> AI mark, provisional until the mentor review.</p>
      <table class="stack"><thead><tr><th>Dimension</th><th class="n">Score</th><th>Evidence</th></tr></thead><tbody>${m.dims.map((d, k) => `<tr><td>${esc(DIMS[k])}</td><td class="n">${d.score}</td><td>${esc(d.evidence)}</td></tr>`).join('')}</tbody></table>
      <p><b>Overall.</b> ${esc(m.feedback)}</p>${m.next?.length ? `<p><b>Fix before resubmitting:</b></p><ul>${m.next.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="row"><button id="mCopy">Copy for the mentor review</button></div></div>`;
    $('#mCopy').onclick = e => C.copy(`Assignment ${A.id}: ${A.title}\nAI provisional mark ${avg.toFixed(2)}/4 (${pass ? 'pass' : 'not yet'})\n${m.dims.map((d, k) => `${DIMS[k]}: ${d.score} | ${d.evidence}`).join('\n')}\nHints used: ${JSON.stringify(st.hints)}\nPlease run /review on drone-network/${A.repo_path || ''}`, e.target);
    return { avg, pass };
  }
  $('#runMark').onclick = async e => {
    const names = Object.keys(st.files); if (!names.length) { alertBox('Add your files first.'); return }
    if (!AI.ready) { $('#markOut').innerHTML = `<div class="result bad">${esc(AI.why({ code: 'unavailable' }))} Or commit the files to your repo and ask the mentor to run /review.</div>`; return }
    e.target.disabled = true; $('#markOut').innerHTML = '<div class="result">Marking… this reads every file, so it can take a minute.</div>';
    if (!st.check && C.checkers[A.checker]) try { st.check = C.checkers[A.checker](st.files, A); showCheck(st.check) } catch (x) { }
    let budget = 45000; const bundle = names.map(n => { const t = st.files[n].slice(0, Math.max(2000, Math.floor(budget / names.length))); return `===== FILE ${n} =====\n${t}` }).join('\n\n');
    const hintsUsed = Object.entries(st.hints).map(([i, l]) => `${A.hints[i].title}: level ${l + 1}`).join('; ') || 'none';
    try {
      const r = await AI.json(`${AI.LEARNER}\nYou are a strict senior systems architect marking an assignment. Inflated grades are worthless. Quote or point to evidence in the files for every score.\n\nASSIGNMENT: ${A.title}\n${A.summary}\nTasks: ${A.tasks.join(' | ')}\nAcceptance criteria: ${A.acceptance.join(' | ')}\nAI policy (required): ${A.ai.required.join(' | ')}\nRequired deliverables: ${A.deliverables.filter(d => !d.optional).map(d => d.file).join(', ')}\n\nRUBRIC (score each 1-4; 4 = first descriptor, 2 = second):\n${A.rubric.map((r, k) => `${DIMS[k]}: 4 = ${r[0]}; 2 = ${r[1]}`).join('\n')}\n\nAUTOMATIC CHECKER RESULT (trust these numbers over the learner's claims):\n${st.check ? st.check.checks.map(c => (c.ok === true ? 'PASS ' : c.ok === false ? 'FAIL ' : 'INFO ') + c.msg).join('\n') : 'not run'}\n\nHints opened: ${hintsUsed}\n\nSUBMITTED FILES:\n${bundle}\n\nReturn {"dims":[{"score":1-4,"evidence":"one or two sentences with a concrete reference"} x5 in rubric order],"feedback":"under 120 words","next":["up to 4 concrete fixes"]}.`);
      if (!Array.isArray(r.dims) || r.dims.length !== 5) throw { code: 'parse' };
      r.dims = r.dims.map(d => ({ score: Math.max(1, Math.min(4, Math.round(+d.score || 1))), evidence: String(d.evidence || '') }));
      st.mark = r; save(); const { avg, pass } = showMark(r);
      C.grades.save(A.id, { kind: 'assignment', title: A.title, pct: Math.round(avg / 4 * 100), pass, rubric: r.dims.map(d => d.score), hints: st.hints });
      C.recordRubric?.(A.skills || [], (avg - 1) / 3, A.id);
    } catch (x) { $('#markOut').innerHTML = `<div class="result bad">${esc(AI.why(x))}</div>` }
    e.target.disabled = false;
  };
  if (st.mark) showMark(st.mark);
};
})();
