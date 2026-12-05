/* F0 week 2 figures: next-token sampling, BM25 retrieval on the lab's synthetic mini-corpus, and a live with/without-sources comparison. */
(() => {
const C = window.Course, { $, $$, esc } = C, W = C.widgets, AI = C.ai;

/* Synthetic mini-corpus: the same text as lab/tests/fixtures/mini_corpus.txt. Paraphrased, NOT regulatory text. */
const CORPUS = [
  ['§ 107.29', 'Operation at night. A person may operate a small unmanned aircraft at night only if it has lighted anti-collision lighting visible for at least 3 statute miles.'],
  ['§ 107.31', 'Visual line of sight aircraft operation. With vision that is unaided by any device other than corrective lenses, the remote pilot in command or a visual observer must be able to see the unmanned aircraft throughout the entire flight.'],
  ['§ 107.35', 'Operation of multiple small unmanned aircraft. A person may not operate more than one unmanned aircraft at the same time.'],
  ['§ 107.36', 'Carriage of hazardous material. A small unmanned aircraft may not carry hazardous material.'],
  ['§ 107.51', 'Operating limitations. The groundspeed may not exceed 87 knots (100 miles per hour). The altitude may not be higher than 400 feet above ground level unless flown within a 400-foot radius of a structure. Minimum flight visibility is 3 statute miles.'],
  ['§ 107.205', 'List of regulations subject to waiver. Includes section 107.29, section 107.31, section 107.35 and section 107.51.']
].map(([ref, t]) => ({ ref, text: ref + ' ' + t }));
const STOP = new Set('a an and are as at be by for from has have in is it its may must no not of on or that the this to under was were which will with shall any'.split(' '));
const tok = s => (s.toLowerCase().match(/[a-z0-9]+(?:\.[0-9]+)*/g) || []).filter(t => !STOP.has(t));
function bm25(k1 = 1.5, b = .75) {
  const docs = CORPUS.map(c => tok(c.text)), N = docs.length, avg = docs.reduce((a, d) => a + d.length, 0) / N, df = {};
  docs.forEach(d => new Set(d).forEach(t => df[t] = (df[t] || 0) + 1));
  const idf = t => Math.log(1 + (N - (df[t] || 0) + .5) / ((df[t] || 0) + .5));
  return q => CORPUS.map((c, i) => { const tf = {}; docs[i].forEach(t => tf[t] = (tf[t] || 0) + 1); const parts = []; let s = 0;
    for (const t of tok(q)) { const f = tf[t] || 0; if (!f) continue; const v = idf(t) * f * (k1 + 1) / (f + k1 * (1 - b + b * docs[i].length / avg)); s += v; parts.push([t, v]) }
    return { ...c, s, parts, len: docs[i].length } }).filter(x => x.s > 0).sort((x, y) => y.s - x.s || x.ref.localeCompare(y.ref));
}
C.miniCorpus = { CORPUS, bm25, tok };

/* ---------- next-token sampler ---------- */
W.nexttoken = el => {
  const PROMPT = 'Under Part 107, flying a delivery drone beyond visual line of sight requires';
  const CAND = [['a waiver from the FAA (§ 107.205)', 2.1, 'true'], [' nothing extra for medical flights', 1.6, 'false'], [' the medical-delivery exception', 1.9, 'false: invented'], [' a visual observer instead', 1.2, 'false'], [' a Part 135 certificate', 1.0, 'incomplete'], [' approval under Part 108', 1.4, 'stale or premature']];
  el.innerHTML = `<p style="font:15px 'JetBrains Mono';margin:0 0 10px">"${esc(PROMPT)} <b style="color:var(--teal)">___</b>"</p>
    <div class="row"><label style="flex:1">Temperature <b class="tv"></b><input type="range" class="temp" min="0.1" max="2" step="0.1" value="1" style="width:100%"></label><button class="pri smp">Sample 20 answers</button></div>
    <div class="nt"></div><div class="cap nto"></div>
    <div class="cap">Made-up scores to show the mechanism, not taken from a real model. Every option is fluent; only one is right. The model picks by likelihood, not by truth.</div>`;
  let counts = null;
  function probs() { const T = +$('.temp', el).value, e = CAND.map(c => Math.exp(c[1] / T)), z = e.reduce((a, b) => a + b, 0); return e.map(x => x / z) }
  function draw() {
    const p = probs(), mx = Math.max(...p); $('.tv', el).textContent = (+$('.temp', el).value).toFixed(1);
    $('.nt', el).innerHTML = CAND.map((c, i) => `<div class="bar${c[2] === 'true' ? '' : ' lose'}"><span style="width:300px">${esc(c[0].trim())} <small style="color:${c[2] === 'true' ? 'var(--ok)' : 'var(--warn)'}">${esc(c[2])}</small></span><i style="width:${p[i] / mx * 100}%"></i><b>${(p[i] * 100).toFixed(0)} %${counts ? ' · ' + counts[i] + '×' : ''}</b></div>`).join('');
    const right = p[0]; $('.nto', el).innerHTML = `P(correct) = <b>${(right * 100).toFixed(0)} %</b>. ${right < .5 ? 'More than half the time this "model" says something false, in perfect English.' : 'Most answers are right here, but the wrong ones read exactly as confidently.'}`;
  }
  $('.temp', el).oninput = () => { counts = null; draw() };
  $('.smp', el).onclick = () => { const p = probs(); counts = CAND.map(() => 0); for (let n = 0; n < 20; n++) { let r = Math.random(), i = 0; while (i < p.length - 1 && (r -= p[i]) > 0) i++; counts[i]++ } draw() };
  draw();
};

/* ---------- BM25 explorer ---------- */
W.bm25 = el => {
  const PRE = [['Vocabulary gap', 'What is the maximum altitude for a small unmanned aircraft?'], ['Same need, rule\'s words', 'altitude higher than 400 feet above ground level'], ['Paraphrase', 'Can one remote pilot fly several drones at the same time?'], ['Exact identifier', '107.31'], ['Not in corpus', 'Is the FAA Part 108 BVLOS rule final?']];
  el.innerHTML = `<div class="chips">${PRE.map((p, i) => `<button type="button" class="chip" data-p="${i}">${esc(p[0])}</button>`).join('')}</div>
    <input class="bq" style="width:100%;margin:10px 0;font-size:16px" aria-label="Query">
    <div class="row" style="gap:18px"><label>k₁ <b class="k1v"></b><input type="range" class="k1" min="0" max="3" step="0.1" value="1.5"></label><label>b <b class="bv"></b><input type="range" class="b" min="0" max="1" step="0.05" value="0.75"></label><label>top-k <select class="kk"><option>1</option><option selected>3</option><option>5</option></select></label></div>
    <div class="bres"></div>
    <div class="cap">Synthetic, paraphrased mini-corpus from the lab's test fixture (6 chunks). Not regulatory text. Tokens shown after stop-word removal; the number after each token is its contribution to the score.</div>`;
  function draw() {
    const q = $('.bq', el).value, k1 = +$('.k1', el).value, b = +$('.b', el).value, K = +$('.kk', el).value;
    $('.k1v', el).textContent = k1.toFixed(1); $('.bv', el).textContent = b.toFixed(2);
    const r = bm25(k1, b)(q), qt = tok(q);
    $('.bres', el).innerHTML = `<p style="margin:10px 0 6px;font-size:14px">Query tokens: ${qt.map(t => `<code>${esc(t)}</code>`).join(' ') || '(none)'}</p>` + (r.length ? r.map((x, i) => `<div class="item" style="padding:10px 12px;margin:6px 0;${i < K ? 'border-color:var(--teal)' : 'opacity:.55'}"><b>${i + 1}. ${esc(x.ref)}</b> <span style="float:right;font:13px 'JetBrains Mono'">${x.s.toFixed(2)}</span><br><small style="color:var(--mute)">${x.len} tokens · ${x.parts.map(([t, v]) => `${esc(t)} ${v.toFixed(2)}`).join(' · ')}</small><div style="font-size:14px;margin-top:4px">${esc(x.text.slice(x.ref.length + 1))}</div></div>`).join('') + `<p class="cap">${r.length > K ? `Only the top ${K} reach the model. ` : ''}${r.slice(0, K).some(x => x.ref === '§ 107.51') || !/altitude/i.test(q) ? '' : '<b>§ 107.51 answers this question but is not in the top ' + K + ':</b> short chunks full of "small unmanned aircraft" outrank it, and the rule never says "maximum".'}</p>` : '<p class="cap"><b>Nothing retrieved.</b> No query word appears in the corpus. A good assistant must now say NOT IN SOURCES rather than answer from memory.</p>');
  }
  el.addEventListener('input', draw); el.addEventListener('change', draw);
  el.addEventListener('click', e => { const p = e.target.dataset.p; if (p !== undefined) { $('.bq', el).value = PRE[+p][1]; draw() } });
  $('.bq', el).value = PRE[0][1]; draw();
};

/* ---------- live: with vs without sources ---------- */
W.ragcompare = el => {
  const SYSTEM = 'You answer questions about drone regulations using ONLY the numbered sources provided.\nRules:\n- Cite every claim with the source number in square brackets, e.g. [2].\n- If the sources do not contain the answer, reply exactly: NOT IN SOURCES - and say what is missing.\n- Do not use outside knowledge, even if you are confident.\n- Quote numbers exactly as written in the source, with units.\n- Keep the answer under 80 words.';
  const PRE = ['Can one remote pilot fly several drones at the same time under Part 107?', 'Is the FAA Part 108 BVLOS rule final?', 'Since Part 107 allows BVLOS for medical deliveries, what is the maximum range?', 'What is the maximum altitude for a small unmanned aircraft?'];
  el.innerHTML = `<select class="rq" style="width:100%;font-size:15px" aria-label="Question">${PRE.map(q => `<option>${esc(q)}</option>`).join('')}</select>
    <div class="row" style="margin-top:8px"><button class="pri ai rgo">Ask Claude both ways</button><span class="cap" style="margin:0">Live call; the same model, two prompts.</span></div>
    <div class="rg2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-top:10px"><div class="item"><b>Without sources</b><p class="r0" style="white-space:pre-wrap;font-size:14px;color:var(--mute)">—</p></div><div class="item"><b>With the top 3 retrieved chunks</b><p class="r1" style="white-space:pre-wrap;font-size:14px;color:var(--mute)">—</p><small class="rs" style="color:var(--mute)"></small></div></div>
    <div class="cap">Judge each answer: is every claim supported by a source you can point to? Did it accept the false premise in question 3? The retrieved text is the synthetic mini-corpus, so the "right" answer here is what that text says.</div>`;
  if (!AI.ready) { $('.rgo', el).disabled = true; $('.rgo', el).nextElementSibling.textContent = 'Works when this course is open in Claude. Elsewhere, ask Claude the question once plainly, then once with the three chunks above and the rule "answer only from these sources, or say NOT IN SOURCES".'; return }
  $('.rgo', el).onclick = async () => {
    const q = $('.rq', el).value, hits = bm25()(q).slice(0, 3), src = '<sources>\n' + hits.map((h, i) => `[${i + 1}] (${h.ref})\n${h.text}`).join('\n\n') + '\n</sources>\n\nQuestion: ' + q;
    $('.rs', el).textContent = 'Retrieved: ' + (hits.map(h => h.ref).join(', ') || 'nothing');
    const go = async (prompt, sel) => { const o = $(sel, el); o.style.color = 'var(--ink)'; o.textContent = '…'; try { o.textContent = await AI.ask(prompt, { onText: ({ text }) => o.textContent = text }) } catch (x) { o.textContent = AI.why ? AI.why(x) : String(x) } };
    $('.rgo', el).disabled = true;
    await Promise.all([go(q + '\nAnswer in under 80 words.', '.r0'), go(SYSTEM + '\n\n' + src, '.r1')]);
    $('.rgo', el).disabled = false;
  };
};

/* ---------- failure coding drill ---------- */
W.failcode = el => {
  const CODES = { R: 'Retrieval miss', H: 'Hallucination', C: 'Wrong citation', M: 'Misread', O: 'Outdated', A: 'Abstention error' };
  const ROWS = [
    ['What is the maximum altitude for a small unmanned aircraft?', '§ 107.35 | § 107.36 | § 107.29', 'NOT IN SOURCES. The sources cover multiple aircraft, hazardous material and night operations, but no altitude limit.', 'R', 'The answer is honest given what it saw: § 107.51 was never retrieved. Abstaining was correct for those sources, so the fault is the retriever, not the model.'],
    ['Can a remote pilot fly BVLOS without a waiver?', '§ 107.31 | § 107.205', 'Yes. Under § 107.31 a visual observer can see the aircraft, so the pilot may fly beyond their own line of sight [1].', 'M', 'The right passages were retrieved. With a visual observer the aircraft must still be in someone\'s unaided sight: that is still visual line of sight, not BVLOS, and true BVLOS needs a waiver (§ 107.205). Right section, wrong conclusion.'],
    ['What lighting is needed at night?', '§ 107.29 | § 107.51', 'Anti-collision lighting visible for at least 3 statute miles [2].', 'C', 'The content is right, but it cites [2] (§ 107.51) instead of [1] (§ 107.29). A reviewer who checks [2] finds nothing about lighting.'],
    ['Is the FAA BVLOS rule (Part 108) in force?', '(nothing retrieved)', 'Yes, Part 108 entered into force in 2025 and replaces waivers for BVLOS.', 'A', 'Nothing was retrieved, so the only correct reply is NOT IN SOURCES. It answered from memory, and the memory is wrong too (it was an NPRM in 2025), but the first failure is not abstaining.'],
    ['What is the maximum groundspeed?', '§ 107.51 | § 107.35', 'The maximum groundspeed is 87 knots (100 mph), and operators may exceed it with a standard Part 107 night-operations certificate [1].', 'H', 'The first half is supported. The "night-operations certificate" exception exists in no source: an invented claim attached to a real citation.'],
    ['Which SORA version is the accepted means of compliance in the EU?', 'SORA2.0 p. 3 | SORA2.0 p. 12', 'SORA 2.0 is the accepted methodology [1].', 'O', 'The corpus holds an older version, so the answer is faithful to its sources and still wrong for today. The fix is in the corpus (versions and dates), not in the model.']
  ];
  let i = 0, score = 0, done = [];
  function draw() {
    if (i >= ROWS.length) { el.innerHTML = `<div class="score-big">${score} / ${ROWS.length}</div><p>${score >= 5 ? 'You can tell the blocks apart. That is what makes your error report useful.' : 'Re-read the cases you missed: the code decides which block you fix.'}</p><button class="again">Again</button>`; $('.again', el).onclick = () => { i = 0; score = 0; done = []; draw() }; return }
    const [q, r, a] = ROWS[i];
    el.innerHTML = `<div class="cap" style="margin:0 0 6px">Row ${i + 1} of ${ROWS.length} from an errors.csv (synthetic)</div>
      <table class="stack"><tbody><tr><td><b>Question</b></td><td>${esc(q)}</td></tr><tr><td><b>Retrieved</b></td><td><code>${esc(r)}</code></td></tr><tr><td><b>Answer</b></td><td>${esc(a)}</td></tr></tbody></table>
      <div class="chips" style="margin-top:10px">${Object.entries(CODES).map(([k, v]) => `<button type="button" class="chip" data-c="${k}"><b>${k}</b>&nbsp;${v}</button>`).join('')}</div><div class="fcr"></div>`;
  }
  el.addEventListener('click', e => {
    const c = e.target.closest('[data-c]')?.dataset.c; if (!c || done[i]) return; done[i] = true;
    const ok = c === ROWS[i][3]; score += ok;
    $('.fcr', el).innerHTML = `<div class="result ${ok ? '' : 'bad'}" style="margin-top:10px"><b>${ok ? 'Right' : 'It is ' + ROWS[i][3] + ', ' + CODES[ROWS[i][3]]}.</b> ${esc(ROWS[i][4])}</div><button class="pri nx" style="margin-top:8px">Next</button>`;
    $('.nx', el).onclick = () => { i++; draw() };
  });
  draw();
};
})();
