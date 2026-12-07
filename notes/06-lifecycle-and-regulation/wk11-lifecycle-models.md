---
id: SE-WK11
title: Lifecycle models, the V-model and approval evidence
week: 11
module: C2
subject: lifecycle-and-regulation
tags: [lifecycle, v-model, incremental, spiral, agile, verification, validation, certification]
sources:
  - https://www.nasa.gov/sites/default/files/atoms/files/nasa_systems_engineering_handbook_0.pdf
updated: 2026-12-07
---
# Week 11 · Lifecycle models and approval evidence

> Pick the lifecycle that matches your biggest uncertainty, pair every design stage with its verification, and plan regulator evidence from the first day, not the last.

## Summary
- **Lifecycle models**: V-model (safety-critical, approval at the end), incremental (deliver a reduced capability early), spiral (risk-driven cycles), agile (short software iterations). Real programmes mix them.
- **V-model pairing**: ConOps ↔ validation in operation; requirements ↔ system verification; architecture ↔ integration verification; detailed design ↔ unit verification.
- **Verification**: did we build it right (against requirements)? **Validation**: did we build the right thing (against needs, in real use)?
- NASA's handbook phases: Pre-Phase A (concept studies), A (concept and technology development), B (preliminary design), C (final design and fabrication), D (assembly, integration, test, launch), E (operations), F (closeout), separated by decision gates.
- In regulated domains most **approval evidence comes from the left side of the V** (concept, risk assessment, design description, procedures). Written late, it describes the system you wish you had built.

## Key models
| Model | Fits when |
|---|---|
| V-model | Requirements are stable enough; an approval is needed at the end |
| Incremental | A useful subset can operate early |
| Spiral | Technology or rules are uncertain; retire the biggest risk each cycle |
| Agile | Software that can be released and tested in short cycles (often inside a V) |

## Cheat sheet: evidence plan per V stage
| Stage | Evidence it produces | Reader |
|---|---|---|
| Concept | ConOps, operating environment | Regulator, customer |
| Requirements | Traceable, verifiable requirements | Test team, auditor |
| Architecture | Risk assessment, system description | Regulator, safety board |
| Detailed design | Design records, procedures | Auditor, maintainers |
| Verification | Test reports traced to requirements | Regulator, QA |
| Validation | Trials in real use | Customer, regulator |

Add a revisit trigger to every decision that depends on a pending rule ("revisit when the final rule is published").

## Simple example: a smart door lock
Incremental: version 1 with app unlock only; version 2 adds remote guest codes. Each increment runs its own small V. The security certification evidence (threat model, test reports) is planned at concept, because the lab will ask how each threat was verified.

## Pitfalls
- Treating verification as validation ("it passed all tests" while users cannot use it).
- Leaving regulatory evidence to the end.
- Trusting an AI model for current regulatory status (training cut-off; check primary sources and date the finding).

## Sources
- NASA Systems Engineering Handbook (SP-2016-6105 Rev 2): https://www.nasa.gov/sites/default/files/atoms/files/nasa_systems_engineering_handbook_0.pdf
