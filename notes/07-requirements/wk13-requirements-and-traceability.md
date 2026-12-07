---
id: SE-WK13
title: Requirements, AI checkers and traceability
week: 13
module: C2
subject: requirements
tags: [requirements, shall, verification-method, traceability, precision, recall, ai-checker]
sources:
  - https://www.nasa.gov/reference/appendix-c-how-to-write-a-good-requirement
updated: 2026-12-07
---
# Week 13 · Requirements and traceability

> A good requirement is one thought, a number, a condition, and a way to verify it, traced to a need above and a test below.

## Summary
- Properties: **necessary, unambiguous, singular, feasible, verifiable, traceable**.
- NASA wording rules: use "shall" for binding requirements; avoid vague terms (fast, robust, user-friendly, as appropriate); avoid "and/or"; one thought per requirement; minimise TBD (use TBR with a best estimate and owner); state what, not how.
- Types: functional, performance, interface, environmental, constraint (regulatory, standards), plus quality attributes.
- Choose the **verification method** when you write it: test, analysis, inspection or demonstration.
- **Traceability**: need → requirement → design → test. A script can find gaps (requirement without need, need without requirement, requirement without test, test without requirement); it cannot judge correctness.

## Key models
| Metric (for any checker, human or AI) | Formula |
|---|---|
| Precision | true flags / all flags |
| Recall | true flags / all real defects |
| Rule | Label the set yourself first; measure the checker against your labels |

## Cheat sheet: requirement template
```
- id: R07
  text: The <system> shall <verb> <object> <measurable criterion> <condition>.
  type: functional | performance | interface | environmental | constraint
  need: [N03]
  method: test | analysis | inspection | demonstration
  tests: [T-12]
  status: draft | agreed | verified
```
Rewrite check: number? condition? one "shall"? who performs it? how will we verify it?

## Simple example: a coffee machine
Bad: "The machine shall be fast and easy to clean." Good: R1 "The machine shall dispense 200 ml of coffee within 45 s of the start command at 20 °C ambient (test)." R2 "The drip tray shall be removable without tools (demonstration)." Two thoughts became two verifiable requirements.

## Pitfalls
- Compound requirements ("shall log and shall alert").
- Design decisions disguised as requirements ("shall use a PostgreSQL database").
- Trusting an AI checker without measured precision and recall on your own labelled set.

## Sources
- NASA SE Handbook Appendix C, How to Write a Good Requirement: https://www.nasa.gov/reference/appendix-c-how-to-write-a-good-requirement
