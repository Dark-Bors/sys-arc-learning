/* Course platform core: router, page loader, shared components, AI, gradebook.
   Content lives in content/: catalog.json, lesson fragments (.html), exams and assignments (.json). */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k, d) { try { const v = localStorage.getItem('sa:' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('sa:' + k, JSON.stringify(v)) } catch (e) { } }
};
const C = window.Course = { $, $$, esc, store, widgets: {}, cat: null, page: null, views: {}, homeExtras: [], hydrateHooks: [] };

/* ---------------- AI (Claude via the artifact runtime) ---------------- */
const LEARNER = "Learner: senior hardware engineer in medtech who leads HW/FW/RF system integration; strong in V&V and test; new to formal architecture, MBSE, tradespace and management. Self-study master's-level Systems Architecture program, 52 weeks, 10 h/week. Anchor system: a medical-supply delivery drone network under both FAA and EASA rules. Never ask for or use employer information.";
const AI = C.ai = {
  fn: null, LEARNER,
  get ready() { return !!this.fn },
  async ask(input, opts = {}) {
    if (!this.fn) throw { code: 'unavailable' };
    const r = await this.fn(input, { cache: false, ...opts });
    return r.text;
  },
  async json(prompt, opts) {
    const t = await this.ask(prompt + '\n\nReply with ONLY one JSON object, no prose, no code fences.', opts);
    const m = t.match(/\{[\s\S]*\}/);
    if (!m) throw { code: 'parse', text: t };
    return JSON.parse(m[0]);
  },
  why(x) { return x?.code === 'rate_limited' ? 'Rate limited. Wait a minute and try again.' : x?.code === 'not_granted' ? 'AI access was not granted for this page.' : x?.code === 'unavailable' ? 'AI marking needs the Claude view of this course. Use self-marking below.' : 'The AI could not answer just now. Try again.' }
};
window.claude?.use?.('sample').then(s => { if (s) { AI.fn = s; document.body.classList.add('has-ai'); C.emit('ai') } }).catch(() => { });

/* ---------------- tiny event bus ---------------- */
const subs = {};
C.on = (e, f) => (subs[e] = subs[e] || []).push(f);
C.emit = (e, d) => (subs[e] || []).forEach(f => { try { f(d) } catch (x) { console.error(x) } });

/* ---------------- gradebook (db when available, localStorage always) ---------------- */
const G = C.grades = {
  all: store.get('grades', {}), db: null,
  save(id, rec, sameAttempt) {
    rec = { ...rec, id, at: new Date().toISOString() };
    const prev = this.all[id];
    rec.attempts = (prev?.attempts || 0) + (sameAttempt && prev ? 0 : 1);
    rec.best = Math.max(prev?.best ?? 0, rec.pct);
    this.all[id] = rec; store.set('grades', this.all);
    if (this.db) this.db.collection('grades').doc(id).set(rec).catch(() => { });
    C.emit('grades');
    return rec;
  },
  get(id) { return this.all[id] }
};
window.claude?.use?.('db').then(async db => {
  if (!db) return; G.db = db;
  try {
    const snap = await db.collection('grades').get();
    const docs = snap?.docs || snap || [];
    docs.forEach(d => { const v = d.data ? d.data() : d; if (v?.id && (!G.all[v.id] || G.all[v.id].at < v.at)) G.all[v.id] = v });
    store.set('grades', G.all); C.emit('grades');
  } catch (e) { }
}).catch(() => { });

/* ---------------- helpers ---------------- */
C.fetchText = async p => { const r = await fetch(p); if (!r.ok) throw new Error(p + ' ' + r.status); return r.text() };
C.fetchJSON = async p => JSON.parse(await C.fetchText(p));
C.copy = async (text, btn) => { const t = btn.textContent; try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied' } catch (e) { btn.textContent = 'Select and copy' } setTimeout(() => btn.textContent = t, 1500) };
C.weekNow = () => { const s = C.cat?.start_date; if (!s) return 1; const [y, m, d] = s.split('-').map(Number); const days = Math.floor((Date.now() - new Date(y, m - 1, d)) / 864e5); return Math.max(1, Math.min(52, Math.floor(days / 7) + 1)) };
C.findPage = id => { for (const m of C.cat.modules) for (const w of m.weeks) for (const p of w.pages || []) if (p.id === id) return { m, w, p }; return null };
C.pct = n => Math.round(n) + ' %';

/* ---------------- media cards ---------------- */
const PLAY = '<svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="26" fill="rgba(0,0,0,.35)" stroke="#fff" stroke-width="2"/><path d="M22 17L38 27L22 37Z" fill="#fff"/></svg>';
const BOOK = '<svg viewBox="0 0 54 54" aria-hidden="true"><path d="M10 12h14a5 5 0 0 1 5 5v26a4 4 0 0 0-4-4H10zM44 12H30a5 5 0 0 0-5 5v26a4 4 0 0 1 4-4h15z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';
const inArtifact = () => /claude\.ai|claudeusercontent|anthropic/.test(location.hostname);
C.card = v => {
  const yt = v.url.match(/youtube\.com\/watch\?v=([\w-]{11})/);
  return `<div class="card${yt ? '' : ' read'}">${yt && !inArtifact() ? `<div class="thumb" data-yt="${yt[1]}" role="button" tabindex="0" aria-label="Play ${esc(v.title)}">${PLAY}<span>Play here</span></div>` : `<a class="thumb" href="${esc(v.url)}" target="_blank" rel="noopener">${yt ? PLAY : BOOK}<span>${yt ? 'YouTube' : 'Reading'}</span></a>`}<a class="body" href="${esc(v.url)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><div class="t">${esc(v.title)}</div><div class="s">${esc(v.note)}</div></a></div>`;
};
document.addEventListener('click', e => { const t = e.target.closest('[data-yt]'); if (t) t.outerHTML = `<div class="thumb"><iframe src="https://www.youtube-nocookie.com/embed/${t.dataset.yt}?autoplay=1" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="video"></iframe></div>` });

/* ---------------- python runner (Pyodide) ---------------- */
let pyP = null;
const PYV = 'v0.27.2';
/* Pyodide is shipped with the course (assets/pyodide/) because the artifact viewer blocks fetches to other hosts;
   on a normal web host the CDN is the fallback. */
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s) });
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 };
function zipStore(files) { // {path: text} -> uncompressed zip bytes
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const nb = enc.encode(name), db = enc.encode(text), crc = crc32(db), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    parts.push(new Uint8Array(h.buffer), nb, db); cen.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + db.length;
  }
  const size = cen.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22)), n = Object.keys(files).length;
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)]);
}
C.python = () => {
  if (pyP) return pyP;
  pyP = (async () => {
    let base = new URL('assets/pyodide/', document.baseURI).href;
    try { await loadScript(base + 'pyodide.js') } catch (e) { base = `https://cdn.jsdelivr.net/pyodide/${PYV}/full/`; await loadScript(base + 'pyodide.js') }
    const t = new Promise((_, no) => setTimeout(() => no(new Error('Python took over 2 minutes to start. Check your connection and press Run again.')), 120000));
    const opts = { indexURL: base };
    if (!base.startsWith('https://cdn.')) opts.stdLibURL = new URL('stdlib.json', base).href;
    const realFetch = window.fetch;
    // The viewer serves no archives, so the standard library ships as plain-text JSON and is packed into the zip Pyodide expects here.
    window.fetch = async (u, ...a) => String(u).endsWith('/stdlib.json') ? new Response(zipStore(await (await realFetch(u, ...a)).json())) : realFetch(u, ...a);
    try { return await Promise.race([loadPyodide(opts), t]) } finally { window.fetch = realFetch }
  })();
  pyP.catch(() => pyP = null);
  return pyP;
};
function runner(el) {
  const key = 'code:' + el.id, orig = el.querySelector('script')?.textContent.replace(/^\n/, '') || '';
  el.innerHTML = `<div class="bar"><span>Python · runs in your browser</span><span class="row" style="gap:6px"><button data-a="reset">Reset</button><button data-a="copy">Copy</button><button class="pri" data-a="run">▶ Run</button></span></div><textarea spellcheck="false" aria-label="Python code"></textarea><pre class="res" aria-live="polite">Press Run (Ctrl+Enter).</pre>`;
  const ta = $('textarea', el), res = $('.res', el);
  ta.value = store.get(key, orig);
  ta.addEventListener('input', () => store.set(key, ta.value));
  async function run() {
    res.classList.remove('err'); res.textContent = 'Loading Python (first time about 10 MB)…';
    try {
      const py = await C.python(); let out = '';
      py.setStdout({ batched: s => out += s + '\n' }); py.setStderr({ batched: s => out += s + '\n' });
      res.textContent = 'Running…'; await py.runPythonAsync(ta.value); res.textContent = out || '(no output)';
    } catch (e) { res.classList.add('err'); res.textContent = String(e.message || e).split('\n').slice(-6).join('\n') }
  }
  ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end') } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run() });
  $('.bar', el).addEventListener('click', e => { const a = e.target.dataset.a; if (a === 'run') run(); if (a === 'reset') { ta.value = orig; store.set(key, orig) } if (a === 'copy') C.copy(ta.value, e.target) });
}

/* ---------------- mini check questions inside lessons ---------------- */
function checkQ(el, pageId) {
  const data = JSON.parse(el.querySelector('script').textContent), k = 'chk:' + pageId + ':' + el.id, ans = store.get(k, '');
  el.innerHTML = `<div class="q"><div>${esc(data.q)}</div><textarea aria-label="Your answer" placeholder="Write your answer first…">${esc(ans)}</textarea><div class="row"><button class="ai need-ai">Get AI feedback</button><details><summary>Model answer</summary><p>${esc(data.a)}</p></details></div><div class="fb" aria-live="polite"></div></div>`;
  const ta = $('textarea', el), fb = $('.fb', el);
  ta.addEventListener('input', () => store.set(k, ta.value));
  $('.need-ai', el).onclick = async e => {
    const mine = ta.value.trim(); if (mine.length < 15) { fb.textContent = 'Write two or three sentences first.'; return }
    e.target.disabled = true; fb.textContent = 'Thinking…';
    try { fb.textContent = await AI.ask(`${LEARNER}\nYou are a strict mentor. Grade the answer 0–3. Plain text under 120 words: first line "Score: n/3", then what is right, what is missing or wrong, and one question that pushes further. Do not restate the reference.\n\nQuestion: ${data.q}\nReference: ${data.a}\nAnswer: ${mine}`, { onText: ({ text }) => fb.textContent = text }) }
    catch (x) { fb.textContent = AI.why(x) }
    e.target.disabled = false;
  };
}

/* ---------------- prompt cards ---------------- */
function prompts(el) {
  const list = JSON.parse(el.querySelector('script').textContent);
  el.innerHTML = list.map((p, i) => `<div class="prompt"><b>${esc(p.title)}</b><pre>${esc(p.text)}</pre><button data-cp="${i}">Copy prompt</button></div>`).join('');
  el.addEventListener('click', e => { const i = e.target.dataset.cp; if (i !== undefined) C.copy(list[i].text, e.target) });
}

/* ---------------- hydrate a lesson fragment ---------------- */
C.hydrate = (root, pageId) => {
  $$('[data-runner]', root).forEach(runner);
  $$('[data-check]', root).forEach(el => checkQ(el, pageId));
  $$('[data-prompts]', root).forEach(prompts);
  $$('[data-cards]', root).forEach(el => { const list = JSON.parse(el.querySelector('script').textContent); el.classList.add('cards'); el.innerHTML = list.map(C.card).join('') });
  $$('[data-w]', root).forEach(el => { const f = C.widgets[el.dataset.w]; const cfg = el.querySelector('script[type="application/json"]'); if (f) try { f(el, cfg ? JSON.parse(cfg.textContent) : {}) } catch (e) { console.error(e); el.textContent = 'This figure failed to load.' } });
  // section links + done ticks
  const secs = $$('section[data-t]', root), done = store.get('done:' + pageId, {});
  const toc = $('#toc', root);
  if (toc && secs.length) {
    toc.innerHTML = secs.map(s => `<a href="#${pageId}" data-s="${s.id}">${esc(s.dataset.t)}</a>`).join('');
    toc.addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById(a.dataset.s)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) });
    const paint = () => $$('a', toc).forEach(a => { a.classList.toggle('done', !!done[a.dataset.s]); a.classList.toggle('on', a.dataset.s === C.section) });
    secs.forEach(s => {
      const lab = document.createElement('label'); lab.className = 'done-row';
      lab.innerHTML = `<input type="checkbox" ${done[s.id] ? 'checked' : ''}> Done with this part`;
      (s.querySelector('.col:last-child') || s.querySelector('.wrap') || s).appendChild(lab);
      lab.querySelector('input').onchange = ev => { done[s.id] = ev.target.checked; store.set('done:' + pageId, done); paint(); C.emit('progress') };
    });
    C.section = secs[0].id;
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { C.section = en.target.id; paint() } }), { rootMargin: '-40% 0px -55% 0px' });
    secs.forEach(s => io.observe(s)); C.page.io = io; paint();
  }
  C.hydrateHooks.forEach(f => { try { f(root, pageId) } catch (e) { console.error(e) } });
};
C.lessonProgress = (id, n) => { const d = store.get('done:' + id, {}); return Object.values(d).filter(Boolean).length / (n || 1) };

/* ---------------- mentor drawer ---------------- */
let mode = 'socratic', hist = [];
function mentor() {
  const btn = document.createElement('button'); btn.id = 'tutorBtn'; btn.textContent = 'Ask the AI mentor'; document.body.appendChild(btn);
  const box = document.createElement('aside'); box.id = 'tutor'; box.setAttribute('aria-label', 'AI mentor');
  box.innerHTML = `<header><b>AI mentor</b><span class="seg" role="group" aria-label="Mode"><button data-mode="socratic" class="on">Socratic</button><button data-mode="direct">Direct</button></span><button id="tClose" aria-label="Close">✕</button></header><div class="ctx" id="tCtx"></div><div id="log"></div><form id="tForm"><textarea id="tIn" placeholder="Ask about this page…" aria-label="Your question"></textarea><button class="pri">Send</button></form>`;
  document.body.appendChild(box);
  const log = $('#log'), add = (r, t) => { const d = document.createElement('div'); d.className = 'msg ' + (r === 'user' ? 'u' : 'a'); d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; return d };
  const ctxText = () => { const s = C.section && document.getElementById(C.section); return { title: (C.page?.title || 'Course home') + (s ? ' › ' + s.dataset.t : ''), text: (s || $('main')).innerText.slice(0, 3500) } };
  btn.onclick = () => { box.classList.add('open'); const c = ctxText(); $('#tCtx').textContent = 'Context: ' + c.title + (AI.ready ? '' : ' · Live mentor needs the Claude view; copy prompts into Claude meanwhile.'); if (!log.children.length) add('assistant', AI.ready ? 'Ask anything about this page. Socratic mode asks you a question first; switch to Direct when you just need the answer.' : 'The live mentor works when this course is opened in Claude.'); $('#tIn').focus() };
  $('#tClose').onclick = () => box.classList.remove('open');
  $$('.seg button', box).forEach(b => b.onclick = () => { mode = b.dataset.mode; $$('.seg button', box).forEach(x => x.classList.toggle('on', x === b)) });
  $('#tIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#tForm').requestSubmit() } });
  $('#tForm').addEventListener('submit', async e => {
    e.preventDefault(); const q = $('#tIn').value.trim(); if (!q || !AI.ready) return; $('#tIn').value = ''; add('user', q);
    const c = ctxText();
    const sys = `${LEARNER}\nYou are this learner's mentor inside an interactive course page. ${mode === 'socratic' ? 'Socratic first: before explaining, ask one short guiding question, unless the learner has tried twice or asks for the answer.' : 'Answer directly and precisely, then add one check question.'} During an exam, do not give answers to exam items: coach on concepts only. Tie answers to the drone network or medtech design controls where it helps. Under 160 words, plain English. If unsure of a fact, say so.\n\nPage: ${c.title}\n${c.text}`;
    hist.push({ role: 'user', content: q });
    const msgs = [{ role: 'user', content: sys + '\n\nLearner: ' + hist[0].content }, ...hist.slice(1)];
    const d = add('assistant', 'Thinking…');
    try { const t = await AI.ask(msgs, { onText: ({ text }) => { d.textContent = text; log.scrollTop = log.scrollHeight } }); d.textContent = t; hist.push({ role: 'assistant', content: t }) }
    catch (x) { hist.pop(); d.textContent = AI.why(x) }
  });
}

/* ---------------- views ---------------- */
const main = () => $('#view');
const kindName = C.kindName = { lesson: 'Lesson', lab: 'Lesson B + Lab', studio: 'Project studio', exam: 'Exam', assignment: 'Assignment', drill: 'Crisis drill', review: 'Review' };
const topNav = C.topNav = function (active) {
  $$('.top nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + active));
}
function home() {
  topNav('home');
  const now = C.weekNow(), m0 = C.cat.modules;
  const weekState = n => { for (const m of m0) for (const w of m.weeks) if (w.week === n) { const ps = w.pages || []; const graded = ps.filter(p => !p.optional && G.get(p.id)).length; return { ps, done: ps.length && graded === ps.filter(p => !p.optional && ['exam', 'assignment', 'drill'].includes(p.kind)).length && graded > 0, m } } return { ps: [] } };
  let cells = '';
  for (let n = 1; n <= 52; n++) { const s = weekState(n); cells += `<a class="wk${s.ps.length ? ' ready' : ''}${s.done ? ' done' : ''}${n === now ? ' now' : ''}" href="#mod-${s.m?.code.toLowerCase()}" title="Week ${n}">${n}</a>` }
  const grades = Object.values(G.all), avg = grades.length ? grades.reduce((a, g) => a + g.pct, 0) / grades.length : null;
  main().innerHTML = `<header class="band" style="background:var(--paper);border-bottom:1px solid var(--rule)"><div class="wrap">
    <div class="kicker">${esc(C.cat.program)} · 52 weeks · 520 hours</div>
    <h1>Systems Architecture, built around one drone network</h1>
    <p class="lede col">Interactive lectures, labs you run in the browser, AI-native assignments with real deliverables, and exams that test judgment, not recall. An AI mentor sits on every page.</p>
    <div class="readout"><div><b>Week ${now}</b>where you are</div><div><b>${grades.length}</b>graded items</div><div><b>${avg == null ? '—' : C.pct(avg)}</b>average mark</div></div>
    <div class="year" aria-label="52-week map">${cells}</div>
    <div class="legend"><span><i style="background:var(--tealbg)"></i>content ready</span><span><i style="background:var(--teal)"></i>graded</span><span><i style="background:var(--rule)"></i>built one module ahead of you</span><span><i style="outline:2px solid var(--warn)"></i>this week</span></div>
  </div></header>${C.homeExtras.map(f => { try { return f() } catch (e) { console.error(e); return '' } }).join('')}
  <section class="band"><div class="wrap"><h2>Modules</h2><div class="mods">${m0.map(m => { const ps = m.weeks.flatMap(w => w.pages || []), g = ps.filter(p => G.get(p.id)).length, gr = ps.filter(p => ['exam', 'assignment', 'drill'].includes(p.kind)).length; return `<a class="mod" href="#mod-${m.code.toLowerCase()}"><span class="code">${esc(m.code)} · ${esc(m.track)} · weeks ${m.week_start}–${m.week_end}</span><span class="t">${esc(m.title)}</span><span class="s">${ps.length ? ps.length + ' pages ready' : 'Built before you reach it'}</span><span class="meter"><i style="width:${gr ? g / gr * 100 : 0}%"></i></span></a>` }).join('')}</div></div></section>`;
}
function modView(code) {
  const m = C.cat.modules.find(x => x.code.toLowerCase() === code); if (!m) return notFound();
  topNav('home');
  main().innerHTML = `<header class="band" style="background:var(--paper);border-bottom:1px solid var(--rule)"><div class="wrap col">
    <div class="crumb"><a href="#home">Home</a> › ${esc(m.code)}</div>
    <div class="kicker">${esc(m.code)} · ${esc(m.track)} · ${m.hours} h · weeks ${m.week_start}–${m.week_end}</div>
    <h1>${esc(m.title)}</h1><p class="lede">${esc(m.goal)}</p>
    <div class="why"><b>AI lens.</b> ${esc(m.ai_lens)}</div>
    <p><b>Module artifact:</b> ${esc(m.artifact)}</p></div></header>
  <section class="band"><div class="wrap"><div class="weeks">${m.weeks.map(w => `<div class="week"><div class="kicker">Week ${w.week}</div><h3>${esc(w.topic)}</h3><p style="margin:0">${esc(w.task)}</p><div class="sess">${(w.pages && w.pages.length) ? w.pages.map(p => { const g = G.get(p.id); return `<a href="#${p.id}" class="${g ? 'graded' : ''}"><span>${esc(kindName[p.kind] || p.kind)}${p.hours ? ' · ' + p.hours + ' h' : ''}${p.optional ? ' · optional' : ''}</span><small>${esc(p.title)}</small>${g ? `<small>${C.pct(g.best)} best</small>` : ''}</a>` }).join('') : '<span>Content is built one module ahead of you</span>'}</div></div>`).join('')}</div></div></section>`;
}
function gradebook() {
  topNav('grades');
  const rows = [];
  C.cat.modules.forEach(m => m.weeks.forEach(w => (w.pages || []).filter(p => ['exam', 'assignment', 'drill'].includes(p.kind)).forEach(p => rows.push({ m, w, p, g: G.get(p.id) }))));
  const done = rows.filter(r => r.g), avg = done.length ? done.reduce((a, r) => a + r.g.best, 0) / done.length : null;
  main().innerHTML = `<section class="band"><div class="wrap">
    <div class="crumb"><a href="#home">Home</a> › Gradebook</div>
    <h1>Gradebook</h1>
    <p class="col">Exams pass at 70 %. Assignments use the program rubric (five dimensions, 1–4): pass needs an average of 3.0 and nothing below 2. AI marks are provisional until the mentor confirms them in <code>mentor/reviews/</code>.</p>
    <div class="readout"><div><b>${done.length} / ${rows.length}</b>graded</div><div><b>${avg == null ? '—' : C.pct(avg)}</b>average of best marks</div></div>
    <div class="scroll"><table class="gb"><thead><tr><th>Item</th><th>Module</th><th>Week</th><th class="n">Best</th><th class="n">Last</th><th class="n">Attempts</th><th>Status</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><a href="#${r.p.id}">${esc(r.p.title)}</a></td><td>${esc(r.m.code)}</td><td>${r.w.week}</td><td class="n">${r.g ? C.pct(r.g.best) : '—'}</td><td class="n">${r.g ? C.pct(r.g.pct) : '—'}</td><td class="n">${r.g?.attempts || 0}</td><td>${r.g ? (r.g.pass ? '<span class="tag pass">pass</span>' : '<span class="tag fail">not yet</span>') : '<span class="tag">open</span>'}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="row" style="margin-top:14px"><button id="gbCopy">Copy grades as JSON</button><span style="color:var(--mute);font-size:14px">Paste into the project chat to log them in progress.json.</span></div>
  </div></section>`;
  $('#gbCopy').onclick = e => C.copy(JSON.stringify(Object.values(G.all), null, 1), e.target);
}
function notFound() { main().innerHTML = `<section class="band"><div class="wrap"><h1>Not built yet</h1><p>This page is built one module ahead of you. <a href="#home">Back to the course map</a>.</p></div></section>` }

async function pageView(id) {
  const f = C.findPage(id); if (!f) return notFound();
  const { m, w, p } = f; topNav('home');
  C.page = { id, title: `${m.code} W${w.week} · ${p.title}`, m, w, p };
  main().innerHTML = `<div class="loading">Loading ${esc(p.title)}…</div>`;
  try {
    const crumb = `<div class="crumb"><a href="#home">Home</a> › <a href="#mod-${m.code.toLowerCase()}">${esc(m.code)} ${esc(m.title)}</a> › Week ${w.week}</div>`;
    if (p.kind === 'exam') { const d = await C.fetchJSON(p.src); C.exam(main(), d, f, crumb) }
    else if (p.kind === 'assignment') { const d = await C.fetchJSON(p.src); C.assignment(main(), d, f, crumb) }
    else if (p.kind === 'drill') { const d = await C.fetchJSON(p.src); C.drill(main(), d, f, crumb) }
    else { const html = await C.fetchText(p.src); main().innerHTML = html.replace('<!--crumb-->', crumb); C.hydrate(main(), id) }
    document.title = p.title + ' · ' + m.code;
    C.emit('page', f);
    // prev / next
    const flat = C.cat.modules.flatMap(mm => mm.weeks.flatMap(ww => ww.pages || [])), i = flat.findIndex(x => x.id === id);
    const nav = document.createElement('div'); nav.className = 'band'; nav.innerHTML = `<div class="wrap row" style="justify-content:space-between">${i > 0 ? `<a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#${flat[i - 1].id}">← ${esc(flat[i - 1].title)}</a>` : '<span></span>'}${i < flat.length - 1 ? `<a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#${flat[i + 1].id}">${esc(flat[i + 1].title)} →</a>` : ''}</div>`;
    main().appendChild(nav);
  } catch (e) { console.error(e); main().innerHTML = `<section class="band"><div class="wrap"><h1>Could not load this page</h1><p>${esc(e.message)}</p></div></section>` }
}

function route() {
  C.page?.io?.disconnect(); C.page = null; C.section = null;
  const h = location.hash.slice(1) || 'home';
  if (h === 'home') home(); else if (h === 'grades') gradebook(); else if (C.views[h]) { C.page = { id: h, title: C.views[h].title }; C.views[h](main()) } else if (h.startsWith('mod-')) modView(h.slice(4)); else pageView(h);
  C.emit('route', h);
  window.scrollTo(0, 0);
}
C.on('grades', () => { const h = location.hash.slice(1) || 'home'; if (h === 'home' || h === 'grades' || h.startsWith('mod-') || C.views[h]?.live) route() });
C.route = route; C.main = main;

(async () => {
  mentor();
  try { C.cat = await C.fetchJSON('content/catalog.json') } catch (e) { main().innerHTML = `<section class="band"><div class="wrap"><h1>Course catalog missing</h1><p>${esc(e.message)}</p></div></section>`; return }
  addEventListener('hashchange', route); route();
})();
})();
