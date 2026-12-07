---
id: SE-WK09
title: DSM, modularity and change propagation
week: 9
module: C1
subject: system-architecture
tags: [DSM, modularity, clustering, change-propagation, standard-interface]
sources:
  - https://dsmweb.org/introduction-to-dsm/
  - https://ocw.mit.edu/courses/16-842-fundamentals-of-systems-engineering-fall-2015/
  - https://networkx.org/documentation/stable/
updated: 2026-12-07
---
# Week 9 · DSM, modularity and change propagation

> A Design Structure Matrix shows who depends on whom. Cluster it into modules, then put standard interfaces where changes would otherwise ripple across module boundaries.

## Summary
- A **DSM** lists the same elements on rows and columns; a mark means a dependency. **Always state the convention** (here: row is affected by column, "inputs in rows").
- Kinds: component (parts), team (who talks to whom), activity (task order), parameter (design variables).
- **Clustering** reorders the DSM so dependencies sit inside blocks (modules). Compare clusterings by a coordination cost: links inside a module are cheap, links across are expensive.
- **Change propagation**: if A changes with probability P(A) and a change in A forces B with likelihood L(A,B), then P(B) = 1 − Π (1 − P(A) · L(A,B)) over all A, iterated a few steps.
- A **standard interface** cuts propagation: the change stops at the boundary.

## Key models
| Term | Meaning |
|---|---|
| Component DSM | Physical or logical parts and their interfaces |
| Module | A cluster with dense internal and sparse external links |
| Modularity benefits | Parallel work, contained change, reuse, swap-in upgrades |
| Modularity costs | Interface overhead, sub-optimal performance, up-front design effort |
| Change multiplier / absorber | Elements that spread changes vs those that absorb them |

## Cheat sheet: DSM in five steps
1. List 8 to 20 elements at one level.
2. Fill the matrix with dependencies (and a strength or likelihood if you can).
3. Cluster (by hand or with a community algorithm such as NetworkX greedy modularity).
4. Cost the clustering; compare with the org-chart split.
5. Trace one realistic change; place a standard interface where it crosses a module edge.

## Simple example: a laptop
Elements: CPU, cooling, chassis, battery, display, keyboard, firmware. CPU ↔ cooling ↔ chassis cluster tightly (thermal). A faster CPU propagates to cooling (high), chassis (medium), battery (medium). USB-C power as a standard interface stops a battery change from reaching the charger.

## Pitfalls
- Mixing conventions (row-as-input vs row-as-output) in one team.
- Clustering by the org chart and calling it modular.
- Ignoring the costs of modularity.

## Sources
- DSMweb, Introduction to DSM: https://dsmweb.org/introduction-to-dsm/
- MIT OCW 16.842 Fundamentals of Systems Engineering: https://ocw.mit.edu/courses/16-842-fundamentals-of-systems-engineering-fall-2015/
- NetworkX documentation: https://networkx.org/documentation/stable/
