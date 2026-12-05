# S2 · Discrete-event simulation with SimPy — Lesson B + Lab
> 2.5 h · Tools: Python, SimPy 4.1, pandas, matplotlib, pytest · Deliverable: baseline model running; your own hand-calc vs. simulation comparison; one new test

## Concept block (45 min)

### Read the model as a process diagram
```mermaid
sequenceDiagram
  participant H as Hospital demand (Poisson)
  participant Q as Drone pool (Resource, capacity N)
  participant D as Drone
  H->>Q: request (t_request)
  Q-->>D: assigned when free (t_assigned)
  D->>D: load (3 min)
  D->>H: fly out (d / v)
  D->>H: drop (2 min) — t_delivered
  D->>D: fly back (d / v)
  D->>D: battery swap (4 min)
  D-->>Q: released
```
Open `lab/dronesim.py` and find each arrow in `_deliver`. Note three design decisions, each an assumption you'll revisit:
1. The drone is held for the **whole mission**, including the return and the swap (`with drones.request()` spans all of it). If you released it at drop time, the model would be wrong in a way that never crashes.
2. **One random generator** per run, processes started in sorted order → same seed, same result.
3. **Busy time counts completed missions only**; a mission still running when the clock stops is left out. Small bias, shrinks with run length. Documented in the code.

### Tests as V&V evidence
Read `tests/test_dronesim.py` from top to bottom. The tests are grouped the way you would group a verification plan:
- **Hand-checkable formulas** — flight, mission and lead time for one hospital at 60 km/h and 10 km (29 and 15 min).
- **Input validation** — nonsense configs are rejected.
- **Behaviour** — reproducibility, the no-queue limiting case, utilisation vs. offered load, M/D/1 waiting time vs. Pollaczek–Khinchine, Little's law on the queue, monotonicity (more drones are never worse).

The theory tests use long runs and 10 % tolerances. That's a deliberate trade-off between test runtime and sensitivity — the same one you make when choosing sample sizes for a verification test.

## Lab goal
Run the baseline, reproduce the worked example, then put your **own region** into it: distances from your week-1 matrix, your own demand assumption, and one new test.

## Setup (exact commands)
```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m pytest -q tests        # expect: 15 passed (about 1 s)
```

## Steps
1. **Tests.** `15 passed`.
2. **Notebook.** Run `03-dronesim.ipynb` top to bottom. Expected: ρ = 0.318; one run with ≈ 322 deliveries served; 20 replications with mean lead ≈ 12.5 min and p95 ≈ 18.5 min; a sweep table and plot where 1 drone at 1× demand gives ρ = 0.95 and a mean lead around 180 min.
3. **Predict, then check.** Before running, write in a markdown cell your prediction for 2 drones at 1× demand (ρ = 0.476): mean lead and p95. Run. How close were you? (Sweep row: ≈ 15.6 and ≈ 32.6 min.)
4. **Common random numbers.** Compare 3 vs. 4 drones at 2× demand twice: once with the same seeds for both, once with different seeds (`seed=` argument). Which comparison has the smaller spread of the *difference*? Why does that matter when you have little compute or data?
5. **Your region.** Pick one hub site and the 5 nearest hospitals from your week-1 notebook. Put their straight-line distances into a `Config`. Choose a demand per hospital and **write down where the number comes from** (a published figure, a stated guess, a scaled assumption — anything, as long as it's labelled). Run the sweep for 1–5 drones.
6. **Sensitivity.** Change one input at a time by ±25 %: cruise speed, swap time, demand. Which moves p95 lead the most at your chosen fleet size? Record a small table.
7. **Write one new test** that would catch a real bug. Suggestion: "a drone is unavailable for exactly `mission_min` per delivery" — with one drone, one hospital and two requests arriving 1 minute apart, the second must be assigned at exactly `t_request₁ + mission_min`. (Hint: write a tiny custom arrival process, or check `t_assigned` differences in a low-demand run.)

## Starter code → `lab/`
- `dronesim.py` — `Config`, `flight_min`, `mission_min`, `delivery_lead_min`, `offered_utilisation`, `run`, `replicate`, `example_config`.
- `tests/test_dronesim.py` — 15 tests: formulas, validation, reproducibility, limiting case, queueing theory, Little's law, monotonicity.
- `03-dronesim.ipynb` — hand calculation → one run → replications → fleet sweep → plot.

## Verify (how to know it worked)
- [ ] All tests pass, including yours; your test fails if you deliberately break the code (e.g. release the drone at drop time). **Do this check.** A test that can't fail isn't evidence.
- [ ] Hand prediction and simulation agree where theory applies; any gap is explained.
- [ ] Your region's config states the source or rationale for every number.
- [ ] Sensitivity table done; you can name the assumption that decides the fleet size.

## Extend (optional challenge)
- Replace the fixed swap time with a triangular distribution (min, mode, max) and see how p95 changes even when the mean is the same.
- Add a second resource: one landing pad at the hub (capacity 1) that drones must hold during load and swap. Where does the bottleneck move?
- Track time-of-day demand (more requests 08:00–18:00) with a non-homogeneous Poisson process.

## AI pair-programming rule
This lab's model was written by the course author; from S3 on, an AI writes extensions. Same rule as before, stricter: **every AI-written function gets a test whose expected value you derived yourself.** Log each in `progress/ai-use-log.md` with: function, AI tool, test name, how the expected value was derived, what you changed.
