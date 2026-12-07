---
id: SE-WK07
title: Architecture as decisions; driving ambiguity upstream
week: 7
module: C1
subject: system-architecture
tags: [architecture-decisions, ADR, tradespace, coupling, sensitivity]
sources:
  - https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
  - https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html
  - https://adr.github.io/
  - https://adr.github.io/madr
updated: 2026-12-07
---
# Week 7 · Architecture as decisions

> An architecture is a set of coupled decisions. Make the most connected, most sensitive ones first, write each down with its reason, and say what would make you revisit it.

## Summary
- List the **architectural decisions**: choices with few options that constrain many later ones.
- The **tradespace** is every combination of options; constraints remove the infeasible ones.
- **Ambiguity** can be measured as log2(number of feasible architectures) bits. Each decision removes some.
- Decide first the decisions that are **highly coupled** (many links to others) and **highly sensitive** (they move the metrics a lot).
- Record each in an **Architecture Decision Record (ADR)**: context, decision, consequences, status, and a revisit trigger.

## Key models
| Term | Meaning |
|---|---|
| Decision | A question with a small set of discrete options |
| Coupling | How many other decisions this one constrains or depends on |
| Sensitivity | How much the outcome metrics change across its options |
| Feasible set | Combinations that pass all constraints |
| Ambiguity (bits) | log2(feasible count); halving the set removes 1 bit |

## Cheat sheet: ADR (after Nygard)
```
# ADR-NNN <short title>
Status: proposed | accepted | superseded by ADR-MMM
Context: forces, constraints, options considered
Decision: what we chose
Consequences: what becomes easier, harder, newly required
Revisit if: <observable trigger>
```

## Simple example: a mobile app
Decisions: native vs cross-platform, online-only vs offline-first, own backend vs managed service. "Offline-first" is the most coupled (it drives sync, storage, conflict handling and testing), so decide it before the UI framework. ADR revisit trigger: "if more than 20 % of sessions start offline".

## Pitfalls
- Deciding easy, low-impact things first because they feel like progress.
- ADRs without consequences or a revisit trigger.
- Treating constraints as fixed when they are themselves decisions.

## Sources
- Michael Nygard, Documenting Architecture Decisions: https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions
- Martin Fowler, Architecture Decision Record: https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html
- ADR GitHub organisation: https://adr.github.io/ and MADR: https://adr.github.io/madr
