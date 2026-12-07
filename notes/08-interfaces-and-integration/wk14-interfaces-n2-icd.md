---
id: SE-WK14
title: Interfaces, N² charts and interface control documents
week: 14
module: C2
subject: interfaces-and-integration
tags: [interfaces, N2-chart, ICD, contract-testing, interface-risk, change-control, conway]
sources:
  - https://en.wikipedia.org/wiki/N2_chart
  - https://www.nasa.gov/reference/6-3-interface-management/
  - https://www.jpl.nasa.gov/news/mars-climate-orbiter-team-finds-likely-cause-of-loss/
  - https://en.wikipedia.org/wiki/Conway%27s_law
updated: 2026-12-07
---
# Week 14 · Interfaces, N² charts and ICDs

> Integration fails between components, often between teams. Draw every interface, rank them by risk, and write a contract (ICD) for the riskiest ones.

## Summary
- Classify an interface by **what crosses it**: information, energy, matter, mechanical, human. That decides how it fails and how to test it.
- **N² chart** (Lano, TRW, 1970s): elements on the diagonal; clockwise convention: **row sends to column**. Busy rows = integration hubs; one-sided pairs = missing replies.
- **Interface risk** (teaching heuristic): complexity × novelty × criticality × organisations, each 1 to 3. Ordinal: use it to choose where to write contracts, not to compare ratios.
- An **ICD** pins down: owners on both sides, messages with type, unit, range and **reference frame**, timing and late-message behaviour, error codes, verification, change log.
- **Contract checks** compare what the producer sends with what the consumer expects; both teams' unit tests can pass while the interface is wrong (Mars Climate Orbiter: one team used English units, the other metric).

## Key models
| Term | Meaning |
|---|---|
| Clockwise N² | Cell (row A, column B) = what A sends to B |
| Interface owner | One named person per side; nothing changes without both |
| Backward compatible change | Adding an optional field |
| Breaking change | Renaming a field, changing a unit or reference: needs a version bump and both approvals |
| Conway's law | Systems tend to mirror the communication structure of the organisations that build them |

## Cheat sheet: every ICD field needs
Type · unit · range · reference frame or meaning · required? · (for time: time base, time of measurement vs sending)
Every ICD needs: version in the message · max latency + consumer action when late · error codes (malformed, out of range, timeout, version mismatch) · a test ID per item.

## Simple example: payment terminal ↔ shop till
Till sends "amount: 1250". The terminal reads it as euros; the till meant cents. Both unit-tested; only a contract test with a shared definition ("amount: integer, minor units (cents), currency ISO 4217 code required") catches it. Add a version field so the next change is detected at run time.

## Pitfalls
- Field names without units or references ("altitude", "time").
- No behaviour defined for late or missing messages.
- Either side changing the interface alone.

## Sources
- N² chart (Wikipedia): https://en.wikipedia.org/wiki/N2_chart
- NASA SE Handbook 6.3, Interface Management: https://www.nasa.gov/reference/6-3-interface-management/
- JPL, Mars Climate Orbiter likely cause of loss (1999): https://www.jpl.nasa.gov/news/mars-climate-orbiter-team-finds-likely-cause-of-loss/
- Conway's law (Wikipedia): https://en.wikipedia.org/wiki/Conway%27s_law
- Repo template: templates/icd.md
