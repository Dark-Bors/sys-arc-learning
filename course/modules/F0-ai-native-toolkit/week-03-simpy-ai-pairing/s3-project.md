# S3 · Project Studio — Pair with Claude Code on a SimPy model of 3 drones serving 5 hospitals; write tests for every function it wrote
> 3.5 h · Adds to artifact: *Public repo with notebook template, retrieval assistant, first SimPy model and AI-use log.* (this week: the SimPy model, its tests, and the AI-use evidence; completes the F0 artifact)

## Brief
Extend the baseline into a model a hospital network could argue with: urgent vs. routine requests, and a battery limit. You do it **paired with Claude Code**: the AI writes the code, you specify, test and review. The deliverable is both the model and the evidence that you can trust it — a test for every function the AI wrote, and an honest log of what it got wrong.

## Inputs
- S2 lab: `dronesim.py`, tests, your region config and sensitivity table.
- Week 1: distance matrix for your region. Week 2: your `docs/ai-policy.md`.
- Claude Code installed and opened in your `drone-network` folder (see the "Common workflows" reading).

## Steps
1. **Move the baseline in:** `sim/dronesim.py`, `tests/test_dronesim.py`, `notebooks/03-dronesim.ipynb`. Tests green. Commit *before* the AI touches anything (`sim: baseline from course lab`) so every AI change is a reviewable diff.
2. **Write the spec yourself** in `sim/SPEC.md` (½ page) before prompting:
   - **E1 Priorities.** Requests are *urgent* (e.g. blood for transfusion) or *routine* (lab samples, pharmacy). Urgent requests jump the queue but don't pre-empt a drone already flying. Share of urgent per hospital is a config value. Report lead time per priority.
   - **E2 Battery limit.** A drone can't take a mission whose round trip exceeds its usable range (say 2 × 20 km = 40 km, as a config value); such requests are *rejected* and counted (a van would take them).
   - **E3 Results.** `summary()` returns per-priority mean and p95 lead times, rejected count, utilisation.
   - For each: the **acceptance test** in plain words with an expected value you compute by hand.
3. **Write the tests first** (they will fail): at least one per spec item, with hand-derived expected values. Examples:
   - With 1 drone busy and a routine then an urgent request waiting, the urgent one is served first.
   - A hospital at 25 km with a 40 km round-trip limit → every request from it is rejected; utilisation unaffected.
   - With urgent share 0 the results equal the baseline for the same seed (regression test).
4. **Pair with Claude Code.** Give it `SPEC.md` and the failing tests; ask for the smallest change that makes them pass without editing the tests. Then, for **each function it adds or changes**:
   - read the diff line by line;
   - add or confirm a test you understand;
   - break the code on purpose once (e.g. swap the priority order) and confirm a test fails.
   Hint for E1: SimPy's `PriorityResource` serves lower priority numbers first; check how it orders equal priorities (FIFO?) in the docs, not from the AI's word.
5. **Log every AI contribution** in `progress/ai-use-log.md` (and the repo's public log if you keep one): function, prompt summary, what it got wrong, which test caught it, what you changed. Target: you can say for every line of `sim/` who wrote it and what verifies it.
6. **Run the study for your region**: 3 drones, your 5 hospitals, urgent share e.g. 20 %. Sweep drones 2–5 and demand ×1–×3. Answer in `docs/sim-wk03.md` (1 page): *How many drones keep urgent p95 under 20 min at 2× demand, and which assumption would change that answer?*
7. **Close F0.** Update the repo README (what's in it now), update `anchor/ANCHOR.md` artifact index for F0 (paths, status), commit, push, tag `v0.3-f0`.

## Output
`sim/dronesim.py`, `sim/SPEC.md`, `tests/test_dronesim.py` (baseline + new tests), `notebooks/03-dronesim.ipynb`, `docs/sim-wk03.md`, AI-use log entries, tag `v0.3-f0`.

## Acceptance criteria
- [ ] Spec and failing tests committed **before** the AI's implementation (visible in `git log`).
- [ ] Every function the AI wrote or changed has at least one test with a hand-derived expected value; mutation check done for each.
- [ ] Baseline regression test passes (urgent share 0 ⇒ baseline results).
- [ ] Results reported as mean ± 95 % CI over ≥ 10 replications, with warm-up stated.
- [ ] `docs/sim-wk03.md` answers the question and names the deciding assumption, with a sensitivity number.
- [ ] Every input value labelled with its source or as an assumption; demand marked SIMULATED.
- [ ] AI-use log complete for this week; at least one AI error found and described (if you found none, explain how you looked).
- [ ] F0 artifact complete: repo with notebook template, retrieval assistant, SimPy model, AI-use log; tag pushed.

## Common mistakes
- Letting the AI edit the tests to make them pass. Your tests are the spec; changes to them need a reason in the log.
- Accepting a "refactor" you didn't ask for. Ask for the smallest diff.
- Reporting one run. Or using different random seeds for designs you compare.
- Priority that pre-empts a drone mid-flight (physically meaningless here) because `PreemptiveResource` was used instead of `PriorityResource`.
- Forgetting that rejected requests still matter to the hospital: report them.

## Mentor prompt
When done, run `/review drone-network/` with focus on `sim/` and the AI-use log. F0 isn't a mandatory full-review module, but the mentor will score the F0 artifact on the 5-dimension rubric so you get a baseline before C1.
