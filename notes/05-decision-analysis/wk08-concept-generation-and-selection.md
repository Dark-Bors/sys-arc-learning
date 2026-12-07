---
id: SE-WK08
title: Concept generation and selection (morphological matrix, Pugh, weighted scoring)
week: 8
module: C1
subject: decision-analysis
tags: [concept-generation, morphological-matrix, pugh, weighted-scoring, sensitivity, ai-ideation]
sources:
  - https://en.wikipedia.org/wiki/Morphological_analysis_(problem-solving)
  - https://ia600207.us.archive.org/27/items/ritchey_swemorph_Gma/gma.pdf
  - https://uark.pressbooks.pub/mechanicaldesign/chapter/decision-and-selection/
updated: 2026-12-07
---
# Week 8 · Concept generation and selection

> Generate wide, then screen, then score, and check whether the winner survives a change of weights. Pugh's real value is improving concepts, not crowning one.

## Summary
- **Morphological matrix**: one row per function or decision, options in columns; a concept is one option per row. It makes the space explicit and exposes combinations nobody proposed.
- **AI generation** is good for breadth; it is biased towards familiar answers. Count how many of its concepts are new to you, and remove infeasible ones with explicit rules.
- **Pugh screening**: compare each concept with a datum on each criterion: + better, 0 same, − worse. Use the minuses to improve concepts.
- **Weighted scoring**: weights sum to 1, scores 1 to 5 are judgements; total = Σ weight × score.
- **Sensitivity**: move weight between criteria. If the ranking flips, the decision depends on that weight; say so.

## Key models
| Tool | Input | Output | Use it for |
|---|---|---|---|
| Morphological matrix | Functions × options | Combinations | Generating and counting concepts |
| Compatibility rules | Pairs that cannot coexist | Feasible set | Removing nonsense early |
| Pugh matrix | Concepts × criteria vs a datum | +/0/− counts | Screening and improving |
| Weighted decision matrix | Weights and 1–5 scores | Ranked totals | Choosing among survivors |

## Cheat sheet: a selection you can defend
1. Criteria from stakeholder concerns, each measurable or clearly judged.
2. Datum = current or most obvious concept.
3. Pugh round; for every minus ask "what change makes this 0?"
4. Weighted scoring of 3 to 5 survivors, weights agreed before scoring.
5. Sensitivity on the top two weights; report flips.
6. Record the choice as an ADR with the revisit trigger.

## Simple example: commuting 12 km
| Concept | Time | Cost | Reliability | Comfort | Total (0.3/0.3/0.2/0.2) | Total (0.3/0.2/0.2/0.3) |
|---|---|---|---|---|---|---|
| Car | 4 | 1 | 3 | 4 | 2.9 | 3.2 |
| E-bike | 3 | 5 | 4 | 2 | **3.6** | 3.3 |
| Train + walk | 3 | 3 | 4 | 4 | 3.4 | **3.5** |
| Carpool | 3 | 3 | 2 | 4 | 3.0 | 3.1 |

The e-bike wins with the first weights. Move 0.1 from cost to comfort and the train overtakes it. The choice depends on how much comfort matters, which is now an explicit question rather than a hidden one.

## Pitfalls
- Treating weighted totals as measurements (they are structured judgement).
- Choosing weights after seeing the scores.
- Using Pugh totals to pick a winner instead of to improve concepts.

## Sources
- Morphological analysis (Wikipedia): https://en.wikipedia.org/wiki/Morphological_analysis_(problem-solving)
- Tom Ritchey, General Morphological Analysis: https://ia600207.us.archive.org/27/items/ritchey_swemorph_Gma/gma.pdf
- Decision and Selection (open textbook): https://uark.pressbooks.pub/mechanicaldesign/chapter/decision-and-selection/
