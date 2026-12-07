---
id: SE-WK03
title: Discrete-event simulation and queueing basics
week: 3
module: F0
subject: engineering-toolkit
tags: [simulation, simpy, queueing, little-law, verification, validation]
sources:
  - https://simpy.readthedocs.io/en/latest/simpy_intro/
  - https://ocw.mit.edu/courses/2-854-introduction-to-manufacturing-systems-fall-2016/resources/mit2_854f16_mm1queue/
updated: 2026-12-07
---
# Week 3 · Discrete-event simulation

> A simulation answers "how many servers do we need?" only after it reproduces a result you can compute by hand, and only as a mean with a confidence interval over many runs.

## Summary
- **Discrete-event simulation (DES)** jumps from event to event (arrival, start of service, end of service) instead of ticking a clock.
- Four building blocks: **entities** (customers, jobs), **resources** (servers with capacity), **events**, **queues**.
- **Verify the model against theory first** (an M/M/1 queue), then add detail.
- **One run proves nothing**: run replications with different random seeds, discard a warm-up period, report mean ± 95 % confidence interval.
- **Verification** = the model is built right (matches its spec and theory). **Validation** = it is the right model (matches the real system's data).

## Key models
| Result | Formula | Use |
|---|---|---|
| Little's law | L = λ · W | Items in system = arrival rate × time in system. Holds for any stable system |
| Utilisation (single server) | ρ = λ / μ | Must be < 1 or the queue grows without limit |
| M/M/1 time in system | W = 1 / (μ − λ) | Check your simulation against this |
| M/M/1 mean queue length | Lq = ρ² / (1 − ρ) | Waiting explodes as ρ → 1 |
| 95 % CI of a mean | x̄ ± t · s / √n | n replications, s their standard deviation |

λ = arrival rate, μ = service rate per server.

## Cheat sheet: a simulation study
1. Question with a number in it ("p95 wait under 20 min at 2× demand?").
2. Process diagram: entities, resources, queues, decisions.
3. Baseline that matches a hand result (M/M/1).
4. Tests with hand-derived expected values.
5. Replications (≥ 10), warm-up removed, CI reported.
6. Sensitivity: which assumption changes the answer?
7. Label simulated inputs as SIMULATED.

## Simple example: a café with one barista
Customers arrive at λ = 20 per hour, the barista serves μ = 30 per hour. ρ = 0.67. W = 1 / (30 − 20) h = 6 min in the café; Lq = 0.67² / 0.33 ≈ 1.3 waiting. At λ = 27 per hour, ρ = 0.9 and W = 20 min: a 35 % increase in demand more than triples the time.

## Pitfalls
- Reporting a single run.
- Including the empty-system start-up in averages.
- Validating only against the model's own assumptions.

## Sources
- SimPy introduction: https://simpy.readthedocs.io/en/latest/simpy_intro/
- MIT OCW 2.854, M/M/1 queue notes: https://ocw.mit.edu/courses/2-854-introduction-to-manufacturing-systems-fall-2016/resources/mit2_854f16_mm1queue/
