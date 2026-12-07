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
      ${A.schema ? `<h3>${esc(A.schema_title || 'File format: mission_plan.json')}</h3><div class="artifact">${esc(A.schema)}</div><button id="copySchema">Copy the template</button>` : ''}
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

/* F0 W1 S3: repository checker. Reads the uploaded text files; never sees the repo itself. */
C.checkers.repo = files => {
  const F = n => files[n] || '', has = n => n in files, checks = [], add = (ok, msg) => checks.push({ ok, msg });
  const all = Object.values(files).join('\n'), ls = F('git-log.txt');
  const req = ['README.md', '.gitignore', 'requirements.txt', 'pyproject.toml', 'test_hospitals.py', 'data-README.md', 'ai-use-log.md', 'git-log.txt', 'clean-clone.txt'];
  const miss = req.filter(n => !has(n)); add(!miss.length, miss.length ? 'Missing files: ' + miss.join(', ') : 'All 9 files are here.');
  const secret = all.match(/sk-ant-[\w-]{8,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}|(?:api[_-]?key|secret|token)\s*[:=]\s*["']?[A-Za-z0-9_\-]{16,}/i);
  add(!secret, secret ? 'Something that looks like a secret appears in the files you uploaded. Remove it, rotate the key, and check git history.' : 'No secret-looking strings found.');
  if (has('README.md')) { const r = F('README.md'); const cmd = /pip install|requirements\.txt/i.test(r) && /pytest/i.test(r); add(cmd, cmd ? 'README has the exact setup and test commands.' : 'README needs the exact setup and test commands (venv, pip install -r requirements.txt, pytest).'); add(/region/i.test(r), /region/i.test(r) ? 'README names the anchor region.' : 'README does not mention your anchor region and why.'); add(/employer/i.test(r), /employer/i.test(r) ? 'README states there is no employer information.' : 'Add the line: "No employer information. Simulated data is labelled."'); add(/licen[cs]e|MIT|ODbL/i.test(r), /licen[cs]e|MIT|ODbL/i.test(r) ? 'README covers licensing.' : 'README says nothing about licences (code MIT, OSM-derived data ODbL).') }
  if (has('.gitignore')) { const g = F('.gitignore'), need = ['.venv', '.env', '__pycache__', '.ipynb_checkpoints'].filter(x => !g.includes(x)); add(!need.length, need.length ? '.gitignore is missing: ' + need.join(', ') : '.gitignore covers .venv, .env, __pycache__ and .ipynb_checkpoints.') }
  if (has('requirements.txt')) { const q = F('requirements.txt'), pin = (q.match(/==/g) || []).length; add(/pandas/i.test(q) && /pytest/i.test(q), /pandas/i.test(q) && /pytest/i.test(q) ? 'requirements.txt lists pandas and pytest.' : 'requirements.txt should list pandas and pytest.'); add(pin > 0 ? true : null, pin ? `${pin} pinned version(s) (==).` : 'No pinned versions. Fine for now; pin them before you tag a baseline others will rerun.') }
  if (has('pyproject.toml')) add(/pythonpath\s*=\s*\[\s*["']src["']/.test(F('pyproject.toml')), /pythonpath\s*=\s*\[\s*["']src["']/.test(F('pyproject.toml')) ? 'pyproject.toml puts src/ on the pytest path.' : 'pyproject.toml: add [tool.pytest.ini_options] pythonpath = ["src"].');
  if (has('test_hospitals.py')) { const n = (F('test_hospitals.py').match(/^\s*def test_/gm) || []).length; add(n >= 9, `${n} tests${n >= 9 ? '' : ': the lab ships 8; add at least one of your own for your region'}.`) }
  if (has('data-README.md')) { const d = F('data-README.md'), miss2 = [[/ODbL/i, 'ODbL licence'], [/OpenStreetMap contributors/i, '"© OpenStreetMap contributors"'], [/20\d\d-\d\d-\d\d/, 'download date (YYYY-MM-DD)'], [/overpass|query|amenity/i, 'the query']].filter(([re]) => !re.test(d)).map(x => x[1]); add(!miss2.length, miss2.length ? 'data/README.md is missing: ' + miss2.join(', ') : 'data/README.md has source, licence, query and date.') }
  if (has('ai-use-log.md')) { const a = F('ai-use-log.md'); add(/20\d\d-\d\d-\d\d/.test(a) && /verif|test|check/i.test(a), /20\d\d-\d\d-\d\d/.test(a) && /verif|test|check/i.test(a) ? 'AI-use log has a dated entry with a verification method.' : 'AI-use log needs a dated entry that says how you verified the AI output.') }
  if (ls) {
    add(/v0\.1-wk01/.test(ls), /v0\.1-wk01/.test(ls) ? 'Tag v0.1-wk01 appears in your git output.' : 'No v0.1-wk01 tag in git-log.txt. Did you tag and push it (git push origin v0.1-wk01)?');
    const want = ['src/dronenet/hospitals.py', 'notebooks/01-hospitals.ipynb', 'data/raw/hospitals_overpass.json', 'tests/'].filter(x => !ls.includes(x)); add(!want.length, want.length ? 'Not in git ls-files: ' + want.join(', ') : 'Package, notebook, cached raw data and tests are tracked.');
    const L2 = ls.split('\n').map(l => l.trim()), bad = [['.env', l => l === '.env' || l.endsWith('/.env')], ['.venv/', l => /(^|\/)\.?venv\//.test(l)], ['.ipynb_checkpoints', l => l.includes('.ipynb_checkpoints/')], ['__pycache__', l => l.includes('__pycache__/')]].filter(([, f]) => L2.some(f)).map(x => x[0]); add(!bad.length, bad.length ? 'Tracked by Git but should not be: ' + bad.join(', ') : 'No .env, venv, checkpoints or caches tracked.');
    const msgs = ls.split('\n').filter(l => /^[0-9a-f]{7,} /.test(l)), good = msgs.filter(l => /: .+/.test(l.replace(/^[0-9a-f]+ (\([^)]*\) )?/, ''))).length; add(msgs.length ? good / msgs.length >= .6 : null, msgs.length ? `${good} of ${msgs.length} commit messages follow "area: what — why".` : 'Paste git log --oneline --decorate output so commit messages can be checked.');
  }
  if (has('clean-clone.txt')) { const c = F('clean-clone.txt'), pass = /\d+ passed/.test(c), fail = /\d+ failed|error/i.test(c); add(pass && !fail, pass && !fail ? 'Clean clone: tests pass.' : 'clean-clone.txt does not show a green pytest run from a fresh clone.') }
  const ok = checks.filter(c => c.ok === true).length, no = checks.filter(c => c.ok === false).length;
  return { summary: `${ok} passed, ${no} to fix. The checker reads only what you upload: the mentor review checks the live repo.`, checks, metrics: { ok, no } };
};

/* F0 W2 S3: regulation-assistant evaluation checker. */
const csvRows = t => { const out = []; let row = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c } else if (c === '"') q = true; else if (c === ',') { row.push(f); f = '' } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(x => x.trim())) out.push(row); row = [] } else f += c } row.push(f); if (row.some(x => x.trim())) out.push(row); const h = (out.shift() || []).map(x => x.trim()); return { h, rows: out.map(r => Object.fromEntries(h.map((k, i) => [k, (r[i] || '').trim()]))) } };
C.csvRows = csvRows;
C.checkers.regassist = files => {
  const F = n => files[n] || '', has = n => n in files, checks = [], add = (ok, msg) => checks.push({ ok, msg });
  const req = ['regassist-eval.md', 'errors.csv', 'gold_questions.csv', 'ai-policy.md', 'git-log.txt', 'pytest.txt'];
  const miss = req.filter(n => !has(n)); add(!miss.length, miss.length ? 'Missing files: ' + miss.join(', ') : 'All 6 files are here.');
  const all = Object.values(files).join('\n'); const secret = /sk-ant-[\w-]{8,}|ANTHROPIC_API_KEY\s*=\s*\S{12,}/.test(all);
  add(!secret, secret ? 'An API key appears in your files. Rotate it now, then remove it from the repo and its history.' : 'No API key in the uploaded files.');
  if (has('gold_questions.csv')) {
    const { h, rows } = csvRows(F('gold_questions.csv')), k = x => rows.filter(r => (r.kind || '').toLowerCase() === x).length;
    add(rows.length >= 30, `${rows.length} gold items (need at least 30).`);
    add(k('unanswerable') >= 6 && k('trap') >= 2, `${k('answerable')} answerable, ${k('unanswerable')} unanswerable, ${k('trap')} trap (need at least 6 unanswerable and 2 traps).`);
    const noref = rows.filter(r => (r.kind || '').toLowerCase() === 'answerable' && !r.expected_ref).map(r => r.id); add(!noref.length, noref.length ? 'Answerable items with no expected_ref: ' + noref.slice(0, 8).join(', ') : 'Every answerable item names its expected source.');
    const added = rows.slice(20), nonote = added.filter(r => !(r.note || '').trim()).map(r => r.id); add(!nonote.length, nonote.length ? 'New items with no source note (say which passage you checked): ' + nonote.slice(0, 8).join(', ') : 'Every new item records the passage it was checked against.');
    const verify = rows.filter(r => /\[VERIFY\]/i.test(r.note || '')).map(r => r.id); add(verify.length ? null : true, verify.length ? `Still marked [VERIFY]: ${verify.join(', ')}. Check them against your document version.` : 'No [VERIFY] marks left.');
  }
  if (has('errors.csv')) {
    const { h, rows } = csvRows(F('errors.csv'));
    if (!h.includes('failure_code')) add(false, 'errors.csv has no failure_code column.');
    else { const bad = rows.filter(r => !/^[RHCMOA]$/.test(r.failure_code || '')), cnt = {}; rows.forEach(r => cnt[r.failure_code] = (cnt[r.failure_code] || 0) + 1);
      add(rows.length > 0 && !bad.length, rows.length ? (bad.length ? `${bad.length} of ${rows.length} failures have no valid code (R, H, C, M, O or A).` : `All ${rows.length} failures coded: ` + Object.entries(cnt).map(([c, n]) => `${c} ${n}`).join(', ') + '.') : 'errors.csv has no rows.') }
  }
  if (has('regassist-eval.md')) {
    const e = F('regassist-eval.md'), lo = e.toLowerCase(), ia = lo.indexOf('acceptance'), ir = lo.search(/\n#+\s*results?/);
    add(ia >= 0 && (ir < 0 || ia < ir), ia >= 0 ? (ir < 0 || ia < ir ? 'Acceptance criteria come before the results.' : 'Acceptance criteria appear after the results: state them first.') : 'No acceptance criteria section.');
    add(/run\s*[123]|3 runs|three runs|range|min.*max|±/i.test(e), /run\s*[123]|3 runs|three runs|range|min.*max|±/i.test(e) ? 'Reports more than one run (spread).' : 'Report 3 runs and their spread, not one number.');
    add(/recall/i.test(e) && /abstain|abstention/i.test(e), /recall/i.test(e) && /abstain|abstention/i.test(e) ? 'Reports recall and abstention separately from accuracy.' : 'Report recall@k and abstention, not only accuracy.');
    add(/before/i.test(e) && /after/i.test(e), /before/i.test(e) && /after/i.test(e) ? 'Has a before/after comparison for the one change.' : 'Show the one change with before and after numbers.');
    add(/decision|fit for|not fit|fit-for/i.test(e), /decision|fit for|not fit|fit-for/i.test(e) ? 'States a fit-for-use decision.' : 'No decision: say whether it is fit for the intended use, and under which controls.');
    const ver = /20\d\d-\d\d-\d\d|version|v2\.5/i.test(e); add(ver, ver ? 'Names document versions or dates.' : 'Name the document versions and download dates of your corpus.');
  }
  if (has('ai-policy.md')) { const a = F('ai-policy.md'); add(/never|off-limits|forbidden/i.test(a) && /verif/i.test(a), /never|off-limits|forbidden/i.test(a) && /verif/i.test(a) ? 'AI policy has a verify tier and a never tier.' : 'AI policy needs a "verify first" tier (with how) and a "never" tier.') }
  if (has('git-log.txt')) { const g = F('git-log.txt'); add(/v0\.2-wk02/.test(g), /v0\.2-wk02/.test(g) ? 'Tag v0.2-wk02 found.' : 'No v0.2-wk02 tag in git-log.txt.'); add(!g.split('\n').some(l => /(^|\/)\.env$/.test(l.trim())), '.env is not tracked.') }
  if (has('pytest.txt')) { const t = F('pytest.txt'); add(/\d+ passed/.test(t) && !/\d+ failed|error/i.test(t), /\d+ passed/.test(t) && !/\d+ failed|error/i.test(t) ? 'Tests pass offline.' : 'pytest.txt does not show a clean, passing run.') }
  const ok = checks.filter(c => c.ok === true).length, no = checks.filter(c => c.ok === false).length;
  return { summary: `${ok} passed, ${no} to fix. Keyword checks only: the AI marker and the mentor read the report itself.`, checks, metrics: { ok, no } };
};

/* F0 W3 S3: SimPy pairing checker. */
C.checkers.sim = files => {
  const F = n => files[n] || '', has = n => n in files, checks = [], add = (ok, msg) => checks.push({ ok, msg });
  const req = ['SPEC.md', 'test_dronesim.py', 'sim-wk03.md', 'ai-use-log.md', 'git-log.txt', 'pytest.txt'];
  const miss = req.filter(n => !has(n)); add(!miss.length, miss.length ? 'Missing files: ' + miss.join(', ') : 'All 6 files are here.');
  if (has('SPEC.md')) { const sp = F('SPEC.md'), items = ['E1', 'E2', 'E3'].filter(x => sp.includes(x)); add(items.length === 3, items.length === 3 ? 'Spec covers E1 priorities, E2 battery limit and E3 results.' : 'Spec is missing: ' + ['E1', 'E2', 'E3'].filter(x => !items.includes(x)).join(', ')); const exp = /expect|=\s*\d|\d+(\.\d+)?\s*min/i.test(sp); add(exp, exp ? 'Spec states expected values.' : 'Each spec item needs an acceptance test with a hand-computed expected value.') }
  if (has('test_dronesim.py')) { const t = F('test_dronesim.py'), n = (t.match(/^\s*def test_/gm) || []).length; add(n >= 15, `${n} test functions (the baseline has 12; add at least 3).`); const kinds = [[/urgent|priorit/i, 'priority'], [/reject|range|battery/i, 'battery limit'], [/regress|baseline|urgent_share\s*=\s*0|share.*0\b/i, 'baseline regression']].filter(([re]) => !re.test(t)).map(x => x[1]); add(!kinds.length, kinds.length ? 'No test found for: ' + kinds.join(', ') : 'Tests cover priority, the battery limit and the baseline regression.'); add(/PreemptiveResource/.test(t + F('SPEC.md')) ? false : null, /PreemptiveResource/.test(t + F('SPEC.md')) ? 'PreemptiveResource appears: urgent requests must not pre-empt a drone already flying.' : 'No pre-emption found (good: use PriorityResource).') }
  if (has('git-log.txt')) {
    const L = F('git-log.txt').split('\n'), ix = re => L.findIndex(l => re.test(l));
    const iT = ix(/test|spec/i), iI = ix(/^\S+\s+(\([^)]*\)\s+)?(sim|feat|impl)[:(]/i);
    add(iT >= 0 && iI >= 0 ? iT > iI : null, iT >= 0 && iI >= 0 ? (iT > iI ? 'The spec/test commit comes before the implementation (log is newest first).' : 'The implementation commit is older than the tests: write and commit the tests first.') : 'Could not find separate spec/test and sim implementation commits in git-log.txt.');
    add(/v0\.3-f0/.test(F('git-log.txt')), /v0\.3-f0/.test(F('git-log.txt')) ? 'Tag v0.3-f0 found: F0 baselined.' : 'No v0.3-f0 tag.');
  }
  if (has('sim-wk03.md')) { const d = F('sim-wk03.md'); [[/±|confidence|CI\b|half-width/i, 'Results carry a confidence interval.', 'Report mean ± 95 % CI, not single numbers.'], [/replicat/i, 'States the number of replications.', 'State how many replications you ran (at least 10).'], [/warm-?up/i, 'States the warm-up.', 'State the warm-up period.'], [/SIMULATED/, 'Demand is labelled SIMULATED.', 'Label simulated demand as SIMULATED.'], [/\d+\s*drones?/i, 'Gives a fleet-size answer.', 'Answer the question: how many drones keep urgent p95 under 20 min at 2× demand?'], [/assumption|sensitiv/i, 'Names the deciding assumption.', 'Name the assumption that would change the answer, with a sensitivity number.']].forEach(([re, y, n]) => add(re.test(d), re.test(d) ? y : n)) }
  if (has('ai-use-log.md')) { const a = F('ai-use-log.md'); add(/wrong|bug|caught|fail|error/i.test(a), /wrong|bug|caught|fail|error/i.test(a) ? 'AI-use log records at least one AI error and how it was caught.' : 'Log at least one AI error and the test that caught it (or explain how you looked).'); add(/mutat|broke|break/i.test(a), /mutat|broke|break/i.test(a) ? 'Mutation checks are logged.' : 'Log your mutation checks: which change you made and which test failed.') }
  if (has('pytest.txt')) { const t = F('pytest.txt'); add(/\d+ passed/.test(t) && !/\d+ failed|error/i.test(t), /\d+ passed/.test(t) && !/\d+ failed|error/i.test(t) ? 'Tests pass.' : 'pytest.txt does not show a clean passing run.') }
  const ok = checks.filter(c => c.ok === true).length, no = checks.filter(c => c.ok === false).length;
  return { summary: `${ok} passed, ${no} to fix. The mentor review reads sim/ and the log itself.`, checks, metrics: { ok, no } };
};

/* Generic checker for C1 onward, driven by the assignment JSON:
   "checker": "spec", "checks": [{ "file", "re", "flags", "min", "ok", "bad", "advisory", "csv": {"min_rows", "cols"} }]
   Every non-optional deliverable must be present. A check passes when the regex matches at least `min` times (default 1),
   or, for csv checks, when the file has the columns and at least min_rows rows. Advisory checks report null instead of false. */
C.checkers.spec = (files, A) => {
  const checks = [], add = (ok, msg) => checks.push({ ok, msg });
  const need = (A.deliverables || []).filter(d => !d.optional).map(d => d.file), miss = need.filter(n => !(n in files));
  add(!miss.length, miss.length ? 'Missing files: ' + miss.join(', ') : `All ${need.length} required files are here.`);
  const all = Object.values(files).join('\n');
  const secret = all.match(/sk-ant-[\w-]{8,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,}/);
  if (secret) add(false, 'Something that looks like a secret key is in your files. Remove it and rotate the key.');
  (A.checks || []).forEach(c => {
    const t = c.file === '*' ? all : files[c.file];
    if (t == null) return;
    let pass;
    if (c.csv) {
      const { h, rows } = csvRows(t), lower = h.map(x => x.toLowerCase());
      const missCols = (c.csv.cols || []).filter(x => !lower.includes(x.toLowerCase()));
      pass = !missCols.length && rows.length >= (c.csv.min_rows || 1);
      add(pass ? true : c.advisory ? null : false, pass ? c.ok : `${c.bad}${missCols.length ? ' Missing columns: ' + missCols.join(', ') + '.' : ''} (${rows.length} rows found.)`);
      return;
    }
    const n = (t.match(new RegExp(c.re, (c.flags || 'i').replace('g', '') + 'g')) || []).length;
    pass = c.max != null ? n <= c.max : n >= (c.min || 1);   // max: flag text that should NOT appear
    add(pass ? true : c.advisory ? null : false, (pass ? c.ok : c.bad) + (c.min > 1 ? ` (${n} found, ${c.min} needed)` : ''));
  });
  const ok = checks.filter(c => c.ok === true).length, no = checks.filter(c => c.ok === false).length;
  return { summary: `${ok} passed, ${no} to fix. The checker tests structure and coverage; the rubric and the mentor judge the thinking.`, checks, metrics: { ok, no } };
};
})();
