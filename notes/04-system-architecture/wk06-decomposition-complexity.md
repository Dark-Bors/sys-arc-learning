---
id: SE-WK06
title: Decomposition and structural complexity
week: 6
module: C1
subject: system-architecture
tags: [decomposition, interfaces, complexity, graph-energy, hierarchy]
sources:
  - https://dspace.mit.edu/bitstream/1721.1/114612/1/V03AT03A044-DETC2013-12013.pdf
  - https://arxiv.org/abs/1608.08456
  - https://www.sebokwiki.org/wiki/Complexity
updated: 2026-12-07
---
# Week 6 · Decomposition and structural complexity

> Complexity lives in the parts, the interfaces, and the pattern of connections. Two designs with the same parts and the same number of links can differ a lot in how hard they are to integrate.

## Summary
- **Decompose** a system into elements one level at a time; keep each level small enough to reason about (a common rule of thumb is about 7 ± 2 elements).
- Good decomposition groups what changes together and minimises interfaces between groups.
- **Structural complexity** (Sinha and de Weck): C = C1 + C2 · C3.
- The **pattern term C3** grows as connections form cross-links and loops; a star (hub) is low, "everything connected" is high.
- Complexity is not bad in itself; **unneeded** complexity is. Spend it where it buys value.

## Key models
| Term | Meaning |
|---|---|
| C1 = Σ αi | Sum of component complexities |
| C2 = Σ βij Aij | Sum of interface complexities over connected pairs |
| C3 = E(A) / n | Graph energy of adjacency matrix A (sum of absolute eigenvalues) divided by number of components |
| Hub (star) | Low C3: one central element mediates |
| Point-to-point | High C3: every element talks to many others |

## Cheat sheet: review a decomposition
- [ ] Each element has one clear purpose (one sentence).
- [ ] Interfaces are listed and typed (information, energy, matter, mechanical, human).
- [ ] Elements that change together are in the same group.
- [ ] The costliest interfaces (complex × critical) are named.
- [ ] A hub or bus was considered where many elements talk to each other.

## Simple example: home network
Eight devices each paired directly with the others (point-to-point) versus all connecting through one router (star). Same devices; the star has far fewer interfaces and a lower pattern term. The cost: the router becomes a single point of failure, which you then design for.

## Pitfalls
- Counting parts and ignoring interfaces.
- Comparing complexity numbers across different scoring scales.
- Decomposing by organisation chart instead of by function and change.

## Sources
- Sinha and de Weck, structural complexity metric (DETC 2013): https://dspace.mit.edu/bitstream/1721.1/114612/1/V03AT03A044-DETC2013-12013.pdf
- Matrix energy as a measure of topological complexity (arXiv 1608.08456): https://arxiv.org/abs/1608.08456
- SEBoK, Complexity: https://www.sebokwiki.org/wiki/Complexity
