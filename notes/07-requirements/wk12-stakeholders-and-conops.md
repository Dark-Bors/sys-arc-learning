---
id: SE-WK12
title: Stakeholders, needs and the concept of operations
week: 12
module: C2
subject: requirements
tags: [stakeholders, needs, conops, scenarios, interviews, maximin]
sources:
  - https://nasa.gov/reference/appendix-s-concept-of-operations-annotated-outline
  - https://sebokwiki.org/wiki/Concept_of_Operations_(ConOps)_(glossary)
updated: 2026-12-07
---
# Week 12 · Stakeholders, needs and the ConOps

> Needs come from people, in their words; the ConOps shows how the system will be used, step by step, including when things go wrong. Requirements come after both.

## Summary
- **Stakeholders**: everyone who affects or is affected by the system: users, operators, maintainers, payers, regulators, neighbours. Missing one means missing their needs.
- **Need statement**: "[stakeholder] needs [capability] so that [outcome]", in the stakeholder's language, solution-free.
- Needs **conflict**; show the tension explicitly (who loses when one setting changes) rather than averaging it away.
- **ConOps** (concept of operations): the system from the user's view: purpose, users, environment, normal scenarios, contingency scenarios, support.
- Interview tips: ask about the last time something went wrong, not opinions; listen for numbers and workarounds.

## Key models
| Tool | Use |
|---|---|
| Stakeholder map (influence × interest) | Who to manage closely, keep satisfied, keep informed |
| Need statement | Captures value without fixing the solution |
| Scenario (normal and contingency) | Step-by-step use; each step implies requirements |
| Maximin choice | Pick the option whose least-satisfied stakeholder does best; check who is missing from the model |

## Cheat sheet: ConOps outline (after NASA Appendix S)
1. Purpose and scope
2. Current situation and its problems
3. Users and other stakeholders
4. Operational environment (where, when, conditions)
5. Normal operations: scenarios step by step
6. Contingency operations: failures, degraded modes
7. Support: maintenance, training, logistics
8. Impacts and open issues

## Simple example: a check-in kiosk at a clinic
Stakeholders: patients, reception staff, IT, privacy officer, cleaners. Need: "Elderly patients need to check in without help so that they are not anxious about missing their slot." Contingency scenario: kiosk offline, so check-in falls back to reception with a printed list. That scenario produces requirements nobody would write from the happy path.

## Pitfalls
- Writing requirements before talking to stakeholders.
- Interviewing only the sponsor.
- ConOps with only the happy path.

## Sources
- NASA SE Handbook Appendix S, ConOps annotated outline: https://nasa.gov/reference/appendix-s-concept-of-operations-annotated-outline
- SEBoK glossary, Concept of Operations: https://sebokwiki.org/wiki/Concept_of_Operations_(ConOps)_(glossary)
