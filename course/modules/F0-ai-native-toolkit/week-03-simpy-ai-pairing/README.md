# Week 03 — Discrete-event simulation with SimPy + AI pair-programming
> Module F0 · 10 h · Project task: Pair with Claude Code on a SimPy model of 3 drones serving 5 hospitals; write tests for every function it wrote.

## Objectives
1. Model a drone network as entities, resources, events and queues, and predict its behaviour by hand (utilisation, Little's law, the knee) before simulating.
2. Run a simulation properly: warm-up, replications, confidence intervals, common random numbers.
3. Verify a model with tests derived from theory and limiting cases, and know the boundary between verification and validation.
4. Pair with an AI coding assistant test-first, and produce evidence that every AI-written function is verified.

## Sessions
| Session | Hours | File | Deliverable |
|---|---|---|---|
| S1 Lesson A | 2.5 | [s1-lesson.md](s1-lesson.md) | concept notes + hand prediction for the 3-drone case |
| S2 Lesson B + Lab | 2.5 | [s2-lab.md](s2-lab.md) | baseline on your region, sensitivity table, one new test |
| S3 Project Studio | 3.5 | [s3-project.md](s3-project.md) | `sim/` with priorities + battery limit, tests, `docs/sim-wk03.md`, tag `v0.3-f0` |
| S4 Review | 1.5 | [s4-review.md](s4-review.md) | F0 quiz + reflection + F0 artifact score |

## Before you start
- Weeks 1–2 done; your week-1 distance matrix at hand.
- Claude Code installed and signed in (needed in S3).
- Refresh if needed: mean and standard deviation, exponential distribution (the time between random arrivals).

## Files in this week
```
lab/dronesim.py           # baseline model: 1 hub, N drones, M hospitals
lab/03-dronesim.ipynb     # hand calc -> run -> replications -> fleet sweep
lab/tests/test_dronesim.py  # 15 tests incl. queueing theory and Little's law
lab/requirements.txt
```

## Author notes
- 15 tests pass in about 1 s (SimPy 4.1.2, Python 3.13); the notebook executes. All numbers in the lesson's worked example come from this run.
- All demand and distance values in the example are **simulated**.
