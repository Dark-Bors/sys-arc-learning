/* Crisis drill: timed injects, the AI plays each stakeholder, then marks the whole transcript and the incident report. */
(() => {
const C = window.Course, { $, $$, esc, store, ai: AI } = C;
C.drill = (root, D, f, crumb) => {
  const key = 'drill:' + D.id;
  let st = store.get(key, { i: -1, log: [], report: '', mark: null, t0: null });
  const save = () => store.set(key, st), role = id => D.roles.find(r => r.id === id) || { name: id };
  const DIMS = D.rubric.map(r => r[0]);
  function render() {
    root.innerHTML = `<header class="band" style="background:var(--warnbg);border-bottom:1px solid var(--rule)"><div class="wrap col">${crumb}
      <div class="kicker">Crisis drill · about ${D.minutes} min · AI plays the people · rubric-marked</div>
      <h1>${esc(D.title)}</h1><p class="lede">${esc(D.brief)}</p>
      <table class="stack"><thead><tr><th>Who</th><th>Role</th></tr></thead><tbody>${D.roles.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(r.who)}</td></tr>`).join('')}</tbody></table>
      <div class="note"><b>How it works.</b> Each message arrives on the clock. Answer as you would in the room: what you decide, who you tell, what you say. Keep it short; you have about ${D.per_inject_min} minutes per message. Then write the incident report. You are marked on ${DIMS.join(', ').toLowerCase()}.</div>
      ${st.i < 0 ? '<button class="pri" id="dStart">Start the drill</button>' : ''}</div></header>
      <section class="band"><div class="wrap col" id="dBody"></div></section>`;
    $('#dStart')?.addEventListener('click', () => { st.i = 0; st.t0 = Date.now(); save(); render() });
    if (st.i >= 0) body();
  }
  function body() {
    const b = $('#dBody');
    b.innerHTML = st.log.map(e => `<div class="msg ${e.r === 'u' ? 'u' : 'a'}"><b>${esc(e.who)}${e.at ? ' · ' + esc(e.at) : ''}</b>\n${esc(e.t)}</div>`).join('');
    if (st.i < D.injects.length) {
      const inj = D.injects[st.i];
      if (!st.log.some(e => e.inj === st.i)) { st.log.push({ r: 'a', who: role(inj.from).name, at: inj.at, t: inj.text, inj: st.i }); save(); return body() }
      b.insertAdjacentHTML('beforeend', `<form id="dForm"><textarea id="dIn" data-mic placeholder="Your decision and what you say, to whom" style="width:100%;min-height:110px"></textarea><div class="row"><button class="pri">Send</button><span id="dClock" style="color:var(--mute)"></span></div></form>`);
      const t1 = Date.now(), tick = setInterval(() => { const c = $('#dClock'); if (!c) return clearInterval(tick); const s = Math.floor((Date.now() - t1) / 1000); c.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} on this message`; c.style.color = s > D.per_inject_min * 60 ? 'var(--warn)' : 'var(--mute)' }, 1000);
      $('#dForm').onsubmit = async e => {
        e.preventDefault(); const txt = $('#dIn').value.trim(); if (!txt) return; clearInterval(tick);
        st.log.push({ r: 'u', who: 'You', t: txt, secs: Math.round((Date.now() - t1) / 1000) }); save(); body();
        const nxt = D.injects[st.i + 1], who = role(inj.reply_from || inj.from);
        if (AI.ready) {
          b.insertAdjacentHTML('beforeend', '<div class="msg a" id="dWait">…</div>');
          try {
            const r = await AI.ask(`You are role-playing ${who.name} (${who.who}) in a crisis drill for a medical drone delivery operator. Scenario: ${D.brief}\nFacts so far: ${D.injects.slice(0, st.i + 1).map(x => x.at + ' ' + x.text).join(' | ')}\nThe operations lead (the learner) just said: "${txt}"\nReply in character in 1–3 sentences: react realistically to what they said, ask the one question this person would really ask, and do NOT coach or reveal what the right answer is. Do not introduce new facts beyond: ${inj.allowed_facts || 'none'}.`);
            st.log.push({ r: 'a', who: who.name, t: r });
          } catch (x) { }
        }
        st.i++; save(); body(); window.scrollTo(0, document.body.scrollHeight);
      };
      return;
    }
    // incident report and marking
    b.insertAdjacentHTML('beforeend', st.mark ? '' : `<h2>Incident report</h2><p>${esc(D.report_prompt)}</p><textarea id="dRep" data-mic style="width:100%;min-height:220px">${esc(st.report)}</textarea><div class="row"><button class="pri" id="dMark">Submit for marking</button><button id="dRestart">Restart drill</button></div><div id="dSelf"></div>`);
    $('#dRep')?.addEventListener('input', e => { st.report = e.target.value; save() });
    $('#dRestart')?.addEventListener('click', () => { st = { i: -1, log: [], report: '', mark: null }; save(); render() });
    $('#dMark')?.addEventListener('click', mark);
    if (st.mark) showMark();
  }
  async function mark() {
    if ((st.report || '').trim().length < 80) { $('#dSelf').innerHTML = '<div class="result bad">Write the incident report first (a few paragraphs).</div>'; return }
    if (!AI.ready) return selfMark();
    $('#dMark').disabled = true; $('#dSelf').innerHTML = '<div class="result">Marking the whole drill…</div>';
    const tr = st.log.map(e => `${e.who}${e.at ? ' ' + e.at : ''}${e.secs ? ` (answered in ${e.secs}s)` : ''}: ${e.t}`).join('\n');
    try {
      const r = await AI.json(`${AI.LEARNER}\nYou are a strict panel (a chief pilot, a safety manager and a hospital executive) marking a crisis drill. Inflated marks are worthless; quote the transcript as evidence.\nScenario: ${D.brief}\nWhat good looks like: ${D.model.join(' | ')}\nRubric (score each 1–4; 4 = first descriptor, 2 = second):\n${D.rubric.map(r => `${r[0]}: 4 = ${r[1]}; 2 = ${r[2]}`).join('\n')}\nTranscript:\n${tr}\nIncident report:\n${st.report}\nReturn {"dims":[{"score":1-4,"evidence":"one sentence"} x${D.rubric.length}],"best":"the strongest moment","miss":"the most important thing missed","feedback":"under 100 words"}.`);
      if (!Array.isArray(r.dims) || r.dims.length !== D.rubric.length) throw { code: 'parse' };
      r.dims = r.dims.map(d => ({ score: Math.max(1, Math.min(4, Math.round(+d.score || 1))), evidence: String(d.evidence || '') }));
      st.mark = r; save(); body(); window.scrollTo(0, 0);
    } catch (x) { $('#dSelf').innerHTML = `<div class="result bad">${esc(AI.why(x))}</div>`; $('#dMark').disabled = false }
  }
  function selfMark() {
    $('#dSelf').innerHTML = `<div class="item"><b>Self-mark against the model</b><ul>${D.model.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${D.rubric.map((r, k) => `<div class="row"><span style="flex:1"><b>${esc(r[0])}</b>: 4 = ${esc(r[1])}</span><select data-k="${k}">${[1, 2, 3, 4].map(v => `<option>${v}</option>`).join('')}</select></div>`).join('')}<button class="pri" id="dSelfOk">Save my self-mark</button></div>`;
    $('#dSelfOk').onclick = () => { st.mark = { dims: $$('[data-k]').map(s => ({ score: +s.value, evidence: 'self-marked' })), feedback: 'Self-marked: ask the mentor to review the transcript.', self: true }; save(); body() };
  }
  function showMark() {
    const m = st.mark, avg = m.dims.reduce((a, d) => a + d.score, 0) / m.dims.length, pass = avg >= 3 && m.dims.every(d => d.score >= 2);
    $('#dBody').insertAdjacentHTML('afterbegin', `<div class="item" style="border-color:${pass ? 'var(--ok)' : 'var(--warn)'}"><div class="score-big">${avg.toFixed(2)} / 4</div><p><span class="tag ${pass ? 'pass' : 'fail'}">${pass ? 'Pass' : 'Not yet'}</span>${m.self ? ' (self-marked)' : ' AI panel mark, provisional'}</p>
      <table class="stack"><thead><tr><th>Dimension</th><th class="n">Score</th><th>Evidence</th></tr></thead><tbody>${m.dims.map((d, k) => `<tr><td>${esc(DIMS[k])}</td><td class="n">${d.score}</td><td>${esc(d.evidence)}</td></tr>`).join('')}</tbody></table>
      ${m.best ? `<p><b>Best moment.</b> ${esc(m.best)}</p>` : ''}${m.miss ? `<p><b>Most important miss.</b> ${esc(m.miss)}</p>` : ''}<p>${esc(m.feedback || '')}</p>
      <details><summary>What a strong response looks like</summary><ul>${D.model.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
      <div class="row"><button id="dAgain">Run the drill again</button></div></div>`);
    $('#dAgain').onclick = () => { st = { i: -1, log: [], report: '', mark: null }; save(); render() };
    if (!st.saved) { C.grades.save(D.id, { kind: 'assignment', title: D.title, pct: Math.round(avg / 4 * 100), pass, rubric: m.dims.map(d => d.score) }); C.recordRubric?.(D.skills || [], (avg - 1) / 3, D.id); st.saved = true; save() }
  }
  render();
};
})();
