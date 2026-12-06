# Interactive course format (site/)

Every week is published as interactive pages in `site/`, built from the markdown sessions in `course/modules/`. The learner studies from the site. The markdown stays the source of record for labs and the mentor.

F0 is the reference implementation: copy its patterns (`site/content/f0/`, `site/assets/w02.js`, `site/assets/w03.js`).

## One week = four to six pages

| Session | Page kind | File | Template |
|---|---|---|---|
| S1 Lesson A | `lesson` | `content/<code>/wNN-s1.html` | `lesson.html` |
| S2 Lesson B + Lab | `lesson` | `content/<code>/wNN-s2.html` | `lesson.html` (lab section) |
| S3 Project Studio | `assignment` | `content/<code>/wNN-s3.json` | `assignment.json` |
| S4 Review | `exam` | `content/<code>/wNN-exam.json` | `exam.json` |
| Optional | `assignment` (mission) or `drill` | `wNN-mission.json`, `wNN-drill.json` | `assignment.json`, `drill.json` |

Register each page in `site/content/pages.json` under the module code and week, then run `python3 tools/build_catalog.py`.

Focus fields in `pages.json` (the learner finds the course hard to take in all at once, so these are required):
- `question` on every lesson: the one question the lesson answers, in plain words. It heads the lesson summary.
- `done` on every lesson: `{"<section id>": "done when …"}` for every section, a concrete finish line the learner can check ("the runner has run and you got 18.1 km"), not "you understand X".
- `optional: true` on anything outside the 10 h core (missions). Optional pages are skipped by "Do this now".

`site/assets/focus.js` uses them: "Do this now" on the home page, focus mode (one part of about 25 min at a time, post ideas and extras folded under "More"), step boxes on sections of 45 min or more, and a 5-minute check-in at the end of each lesson. Keep sections short (5–25 min) so parts stay small; a lab may be longer if its steps are a numbered list.

## Lesson pages: required parts

- Header: kicker (`Session n of 4 · … · h`), title that states the idea, lede, prerequisites, deliverable, 3–4 objectives, and one **interactive figure** (`<div class="fig" data-w="name">`).
- Sections: `<section class="band" id="s-…" data-t="Short name">` with a `<div class="time">` budget. The `data-t` feeds the sticky table of contents.
- At least one worked example on the drone network, with numbers you computed and checked.
- Runnable Python: `<div class="runner" data-runner id="py-…"><script type="text/plain">…</script></div>`. Standard library only (Pyodide has no pandas or SimPy here). Every runner must run clean and print something meaningful. End it with a `# Try:` line.
- Resource cards: `<div data-cards><script type="application/json">[{"title","note","url"}]</script></div>`. Every URL verified by web search. YouTube IDs verified on youtube.com.
- Self-checks: `<div data-check id="…"><script type="application/json">{"q","a"}</script></div>`.
- AI lens section with copyable prompts: `<div data-prompts>…[{"title","text"}]…</div>` and an explicit verification step.
- **A post idea at the end of every section** (the learner's O-1 evidence): `<div data-post><script type="application/json">{"title","format":"LinkedIn post|Article","hook","angle","show","ask","why"}</script></div>`. Hooks must describe things the learner will actually have done in this week; never invent experiences. No employer content.

## Diagrams as code

Draw structure and behaviour with Mermaid inside the lesson: `<pre class="mermaid" aria-label="what it shows">sequenceDiagram …</pre>`. The bundled library (`site/assets/vendor/`, MIT) loads only on pages with a diagram. Use block (flowchart), sequence and state diagrams for architecture views; every C1 and C2 week should have at least one. Keep the same diagram source in the learner's repo so it is versioned with the model.

## Planned for C2 (Boris approved 2026-12-06)
- Week 13: `docs/requirements.yaml` with IDs (R01…), each traced to needs and linked to test IDs, plus a trace-gap runner (built).
- Week 14: `templates/icd.md` (messages, timing, error codes, verification) with the N² diagram and interface risk ranking (built).
- Week 15: a fault matrix for the fleet simulator (link loss, brownout, clock drift, timeouts) and a hidden fault-injection test suite (built; the held-out suite is mentor-only and stays out of this repo).
- Week 16: `templates/fmea.md` next to SORA (built).

## Interactive figures (widgets)

Put new widgets for a week in `site/assets/wNN.js` (or `<code>.js`), register with `W.name = el => { … }`, and add the script to `site/index.html`. Rules:
- Self-contained, no network calls; synthetic data labelled as synthetic.
- The learner changes something and sees a consequence (a slider, a toggle, a bug to inject).
- Live AI only through `C.ai` and only when `C.ai.ready`; show a useful fallback otherwise.

## Assignments and checkers

`assignment.json` fields are shown in the template. Each studio gets a JS checker in `site/assets/assign.js` (`C.checkers.<name> = files => ({summary, checks, metrics})`) that reads the uploaded text files and checks what can be checked mechanically. Checks return `ok: true | false | null` (null = advisory).

From C1 on, most studios use the generic checker: set `"checker": "spec"` and list `checks`, each `{file, re, flags?, min?, max?, ok, bad, advisory?, csv?: {min_rows, cols}}`. A check passes when the regex matches at least `min` times (default 1), or at most `max` times when `max` is given (use `max: 0` to flag text that should not appear). The spec checker also requires every non-optional deliverable and scans for secrets.

## Exams

Item types: `board` (design review: `topic`, `stem`, `bring`, `changes` = late requirement changes, one injected after the first answer, `turns`, `rubric`; required in every S4 exam from C1 onward), `mcq` (certainty-marked), `multi`, `numeric` (`tol` or `tol_pct`), `estimate` (`factor`), `order`, `open` (rubric), `critique` (artifact + flaws), `viva` (AI examiner, `turns`). Tag every item with `skills` from `site/content/skills.json`; the spaced-review queue and skills map use them. Compute every numeric answer in code before writing it.

## Before publishing

1. Playwright smoke test: every new page loads with no console errors; every runner runs; every widget responds; the checker passes a good submission and flags a bad one.
2. Publish the changed files to the course artifact (`publish_files`, patch mode).
3. Commit `content(<CODE> wk<NN>): <topic>`; ask the learner before pushing.
