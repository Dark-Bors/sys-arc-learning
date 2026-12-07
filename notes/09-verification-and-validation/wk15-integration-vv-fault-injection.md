---
id: SE-WK15
title: Integration strategy, V&V planning, fault injection and testing AI-written tests
week: 15
module: C2
subject: verification-and-validation
tags: [integration, verification, validation, SIL, HIL, fault-matrix, fault-injection, mutation-testing, hidden-tests]
sources:
  - https://www.nasa.gov/seh/5-2-product-integration
  - https://www.nasa.gov/seh/5-3-product-verification
  - https://principlesofchaos.org/
  - https://mutmut.readthedocs.io
  - https://docs.px4.io/main/en/simulation/
updated: 2026-12-07
---
# Week 15 · Integration and V&V strategy

> Use cheap rungs for breadth and expensive rungs for credibility. Write the expected behaviour before the test, and test your tests.

## Summary
- **Integration strategies**: big bang, bottom-up, top-down (stubs), thread/capability (one end-to-end capability at a time). For systems of systems, integrate threads ordered by **interface risk**.
- **Evidence ladder**: analysis → software-in-the-loop simulation → hardware-in-the-loop (HIL) → field test in a controlled area → operational trial. Each rung adds realism and cost; each has a blind spot.
- **Fault matrix**: faults × operating phases, with the expected behaviour in every cell. That behaviour is the test oracle.
- **Fault injection**: fault + run + oracle. Generated tests (random kinds, times, sizes, fixed seed) and held-out tests (kept by someone else) find what the author did not imagine.
- **AI-written tests**: oracles come from the spec, every test is seen failing on a seeded bug, report a **mutation score**. Line coverage measures execution; mutation score measures detection.

## Key models
| Rung | Shows well | Blind spot |
|---|---|---|
| Analysis | Limits, margins | Model assumptions |
| Simulation (SIL) | Logic, thousands of cases | Physics are models; simulator must be validated |
| HIL | Real electronics under injected faults | Environment still simulated |
| Field test | Reality | Few cases, cost, some faults unsafe |
| Operational trial | Real use | Rare events may not occur |

## Cheat sheet: V&V plan sections
1. Integration threads in order, with interfaces exercised.
2. Fault matrix: cell → behaviour → requirement → method.
3. Simulator credibility: which real tests check it, agreement criterion.
4. Field-test scope and safety measures.
5. Test-code quality: oracle source, seeded failures, mutation score, review.
6. Budget per method and the weakest evidence, named.

## Simple example: a smart thermostat
Faults: Wi-Fi loss, sensor stuck, power brownout, clock drift. Phases: idle, heating, schedule change. Oracle for "sensor stuck while heating": stop heating within 10 min and alert. Visible tests passed; a generated suite found that the stuck-sensor check only ran in "idle". Mutation testing showed the AI-written tests never tested the 10-minute boundary.

## Pitfalls
- Big-bang integration at the end.
- Expected values copied from running the code.
- Trusting a simulator nobody compared with reality.
- Injecting dangerous faults in uncontrolled real environments.

## Sources
- NASA SE Handbook 5.2, Product Integration: https://www.nasa.gov/seh/5-2-product-integration
- NASA SE Handbook 5.3, Product Verification: https://www.nasa.gov/seh/5-3-product-verification
- Principles of Chaos Engineering: https://principlesofchaos.org/
- mutmut (Python mutation testing): https://mutmut.readthedocs.io
- PX4 simulation (SIL and HIL example): https://docs.px4.io/main/en/simulation/
