---
id: SE-WK10
title: Architecture description and critique
week: 10
module: C1
subject: system-architecture
tags: [ISO-42010, viewpoints, views, concerns, arc42, design-review]
sources:
  - https://www.iso.org/standard/74393.html
  - https://arc42.org/overview
updated: 2026-12-07
---
# Week 10 · Architecture description and critique

> An architecture description answers stakeholders' concerns through views. Every concern needs a view, every view a purpose, every decision a reason.

## Summary
- **ISO/IEC/IEEE 42010** defines what an architecture description (AD) contains: stakeholders, their concerns, viewpoints (how to look), views (what you see), model kinds, correspondences and rationale.
- A **concern** is an interest a stakeholder has (cost, safety, noise). A **viewpoint** frames concerns; a **view** applies it to your system.
- **Coverage check**: every concern addressed by at least one view; no view without a concern.
- **arc42** is a practical 12-section template (context, constraints, solution strategy, building blocks, runtime, deployment, decisions, quality, risks, glossary...).
- **Critique** is a skill: separate the claim, the evidence, and the judgement; answer hostile questions with data or an explicit open issue.

## Key models
| 42010 term | Example |
|---|---|
| Stakeholder | Operator, maintainer, regulator, user |
| Concern | "Can I replace a part in 10 minutes?" |
| Viewpoint | Maintenance viewpoint: models of access, tools, spares |
| View | Our system's maintenance view |
| Correspondence | Rule linking elements across views (each part in the decomposition view appears in the deployment view) |

## Cheat sheet: AD lint
- [ ] Stakeholder × concern table with IDs.
- [ ] Each view lists the concerns it addresses.
- [ ] Every concern covered (no gaps).
- [ ] Decisions as ADRs with revisit triggers.
- [ ] Simulated or estimated numbers labelled.
- [ ] Open issues listed, with owner.

## Simple example: a shared e-scooter service
Concerns: rider safety (city), battery swap time (operations), cost per ride (finance), pavement clutter (residents). Views: context, deployment (parking zones), operations (swap process), cost. The pavement-clutter concern had no view until a "parking geometry" view was added: the lint found the gap before the council did.

## Pitfalls
- One giant diagram that answers no specific concern.
- Views without stated purpose or audience.
- Answering critique with confidence instead of evidence.

## Sources
- ISO/IEC/IEEE 42010:2022 (standard page; full text paid): https://www.iso.org/standard/74393.html
- arc42 overview: https://arc42.org/overview
