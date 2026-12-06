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
    m.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark() ? 'dark' : 'neutral', fontFamily: 'Inter, system-ui, sans-serif' });
    await m.run({ nodes });
  } catch (e) { console.error(e); nodes.forEach(n => { n.classList.add('mmfail'); n.title = 'Diagram could not be drawn; showing its source.' }) }
}
// draw when a diagram becomes visible: hidden parts (focus mode) have no size to lay out
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); draw(e.target.parentElement) } }));
C.hydrateHooks.push(root => root.querySelectorAll('pre.mermaid:not([data-done])').forEach(n => io.observe(n)));
C.drawDiagrams = draw;
})();
