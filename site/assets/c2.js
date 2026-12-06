/* C2 figures (weeks 11-16). Regulatory facts are as verified on the dates the lessons state; check current status before relying on them. */
(() => {
const C = window.Course, { $, $$, esc } = C, W = C.widgets;

/* ---------- W11: V-model mapped to an approval path (US or EU) ---------- */
// Same stages and evidence as the S2 runner (py-vpath).
C.vStages = [['concept', 'Concept of operations'], ['req', 'Requirements'], ['arch', 'Architecture'], ['design', 'Detailed design'], ['build', 'Build and code'],
  ['unit', 'Unit verification'], ['integ', 'Integration verification'], ['sys', 'System verification'], ['valid', 'Validation in operation']];
C.vEvidence = {
  US: [['ConOps and operating area', 'concept'], ['Safety risk assessment of the operation', 'arch'], ['Aircraft and system description', 'design'], ['Operations manual and procedures', 'design'],
    ['Training programme and crew records', 'build'], ['Test and demonstration flights', 'sys'], ['Proving operations observed by the authority', 'valid']],
  EU: [['ConOps (SORA step 1)', 'concept'], ['Ground and air risk classes, mitigations (SORA)', 'arch'], ['Containment and system description', 'design'], ['Operations manual and emergency response plan', 'design'],
    ['Evidence for operational safety objectives (OSOs)', 'sys'], ['Crew training and competence', 'build'], ['Operational authorisation from the national authority', 'valid']]};
W.vpath = el => {
  el.innerHTML = `<div class="row" style="gap:12px;font-size:14px"><label><input type="radio" name="vr" value="US" checked> United States (FAA)</label><label><input type="radio" name="vr" value="EU"> European Union (EASA rules, national authority)</label></div>
    <svg viewBox="0 0 640 300" style="width:100%;max-width:660px" role="img" aria-label="V-model with approval evidence"></svg><div class="vnote" style="font-size:14px"></div>
    <div class="cap">Click a stage. Status as verified on 6 Dec 2026: FAA Part 108 (BVLOS) was still a proposed rule awaiting final publication; US delivery operators fly under Part 135 certificates with waivers and exemptions. EU operations of this kind fall in the "specific" category: an operational authorisation based on a risk assessment such as SORA. Check current status before you rely on it.</div>`;
  let sel = 'arch';
  function draw() {
    const reg = $('input[name=vr]:checked', el).value, S = C.vStages, ev = C.vEvidence[reg];
    const pos = i => i < 5 ? [12 + i * 62, 30 + i * 52] : [12 + i * 62, 30 + (8 - i) * 52];
    let g = `<path d="${S.map((s, i) => (i ? 'L' : 'M') + (pos(i)[0] + 61) + ' ' + (pos(i)[1] + 14)).join('')}" stroke="var(--rule)" stroke-width="3" fill="none"/>`;
    S.forEach((s, i) => { const [x, y] = pos(i), n = ev.filter(e => e[1] === s[0]).length;
      g += `<g data-s="${s[0]}" style="cursor:pointer"><rect x="${x}" y="${y}" width="122" height="28" rx="6" fill="${sel === s[0] ? 'var(--teal)' : 'var(--paper)'}" stroke="var(--teal)"/><text x="${x + 61}" y="${y + 18}" font-size="10.5" text-anchor="middle" fill="${sel === s[0] ? 'var(--paper)' : 'var(--ink)'}">${s[1]}</text>${n ? `<circle cx="${x + 120}" cy="${y}" r="8" fill="var(--warn)"/><text x="${x + 120}" y="${y + 4}" font-size="10" text-anchor="middle" fill="#fff">${n}</text>` : ''}</g>` });
    g += `<text x="20" y="292" font-size="11" fill="var(--mute)">left: define and design · right: verify and validate · orange: approval evidence produced at that stage</text>`;
    $('svg', el).innerHTML = g;
    const here = ev.filter(e => e[1] === sel), st = S.find(s => s[0] === sel)[1];
    $('.vnote', el).innerHTML = `<b>${esc(st)}</b> produces for the ${reg === 'US' ? 'FAA' : 'national authority'}: ${here.length ? here.map(e => esc(e[0])).join('; ') : 'no submission item directly, but evidence that later items rely on'}.`;
  }
  el.addEventListener('click', e => { const g = e.target.closest('g[data-s]'); if (g) { sel = g.dataset.s; draw() } });
  el.addEventListener('change', draw); draw();
};
})();
