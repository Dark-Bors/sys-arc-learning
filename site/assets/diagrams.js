/* Diagrams as code: any <pre class="mermaid"> in a lesson is drawn with the bundled Mermaid
   (assets/vendor, MIT licence). Loaded only on pages that have a diagram; no network calls. */
(() => {
const C = window.Course;
let loading = null;
const load = () => loading ||= new Promise((ok, no) => {
  if (window.mermaid) return ok(window.mermaid);
  const s = document.createElement('script'); s.src = 'assets/vendor/mermaid-12.4.1.min.js';
  s.onload = () => ok(window.mermaid); s.onerror = () => no(new Error('Diagram library did not load')); document.head.appendChild(s);
});
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches };
async function draw(root) {
  const nodes = [...root.querySelectorAll('pre.mermaid:not([data-done])')]; if (!nodes.length) return;
  nodes.forEach(n => { n.dataset.src = n.textContent; n.dataset.done = '1'; n.setAttribute('role', 'img'); if (!n.getAttribute('aria-label')) n.setAttribute('aria-label', 'Diagram') });
  try {
    const m = await load();
    // useMaxWidth false: draw at natural size (readable text) and let wide diagrams scroll instead of shrinking
    const nat = { useMaxWidth: false };
    m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark() ? 'dark' : 'neutral', fontFamily: 'Inter, system-ui, sans-serif',
      themeVariables: { fontSize: '16px' }, flowchart: nat, sequence: nat, state: nat, class: nat, er: nat, gantt: nat });
    await m.run({ nodes });
    nodes.forEach(addZoom);
  } catch (e) { console.error(e); nodes.forEach(n => { n.classList.add('mmfail'); n.title = 'Diagram could not be drawn; showing its source.' }) }
}
// "Enlarge": open the diagram full screen, scaled to fit the window (and scrollable if still too wide)
function addZoom(n) {
  const svg = n.querySelector('svg'); if (!svg || n.querySelector('.mmzoom')) return;
  const b = document.createElement('button'); b.className = 'btn ghost mmzoom'; b.textContent = 'Enlarge'; b.type = 'button';
  b.onclick = () => {
    const o = document.createElement('div'); o.className = 'mmover'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', n.getAttribute('aria-label') || 'Diagram');
    const c = svg.cloneNode(true), vb = (svg.getAttribute('viewBox') || '0 0 800 400').split(/\s+/).map(Number);
    const k = Math.min((innerWidth - 48) / vb[2], (innerHeight - 90) / vb[3], 3);
    c.removeAttribute('style'); const s = k >= 0.75 ? k : 1; c.setAttribute("width", Math.round(vb[2] * s)); c.setAttribute("height", Math.round(vb[3] * s));
    o.innerHTML = '<button class="btn mmclose" type="button">Close</button>'; o.appendChild(c);
    const close = () => { o.remove(); removeEventListener('keydown', esc) }, esc = e => e.key === 'Escape' && close();
    o.querySelector('.mmclose').onclick = close; o.addEventListener('click', e => { if (e.target === o) close() }); addEventListener('keydown', esc);
    document.body.appendChild(o);
  };
  n.prepend(b);
}
// draw when a diagram becomes visible: hidden parts (focus mode) have no size to lay out
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); draw(e.target.parentElement) } }));
C.hydrateHooks.push(root => root.querySelectorAll('pre.mermaid:not([data-done])').forEach(n => io.observe(n)));
C.drawDiagrams = draw;
})();
