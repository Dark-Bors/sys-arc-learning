---
id: SE-WK05
title: Function, form and concept
week: 5
module: C1
subject: system-architecture
tags: [function, form, concept, operand, instrument, OPM, value]
sources:
  - https://sebokwiki.org/wiki/Functional_Architecture
  - https://sebokwiki.org/wiki/Logical_Architecture
  - https://ocw.mit.edu/courses/esd-34-system-architecture-january-iap-2007/
updated: 2026-12-07
---
# Week 5 · Function, form and concept

> Function is what the system does (a process acting on an operand); form is what it is (objects). A concept is the mapping between them, and it fixes most of the architecture.

## Summary
- **Function = process + operand**: "transport (process) a sample (operand)". Write it solution-neutral first.
- **Form** = the objects that exist: physical parts, software, information, people.
- **Instrument** = form that enables a process without being changed by it. **Operand** = what the process creates, changes or consumes.
- **Value-related function**: the one the beneficiary pays for. Everything else is internal function that supports it.
- **Concept** = a specific process plus the instrument form that performs it ("heat water with an induction coil"). Choosing the concept decides most later options.

## Key models
| Term | Test question |
|---|---|
| Operand | Does its state change because of the process? |
| Instrument | Is it needed, but unchanged? |
| Value path | Chain of operand states the beneficiary pays for |
| Object Process Methodology (OPM, ISO 19450) | Two blocks only: objects and processes, linked as operand or instrument |
| Solution-neutral function | Says what changes, not how ("move person between floors", not "lift with a cable") |

## Cheat sheet: build a function–form map
1. Name the beneficiary and the operand they care about.
2. Write the value-related function: process + operand + attribute (e.g. "in under 2 min").
3. List the operand's states along the value path.
4. For each state change, name the process and its instruments.
5. Write 3 concepts by swapping the instrument form; list what each concept *creates* (new needs, new interfaces).

## Simple example: a kettle
Beneficiary: tea drinker. Operand: water. Value-related function: heat water to 100 °C in under 3 minutes. Process: heating. Instrument: heating element (unchanged). Concepts: resistive element, induction base, gas flame. The induction concept creates a new need: a compatible metal vessel.

## Pitfalls
- Writing form as function ("the system shall have a motor").
- Missing the operand, so value cannot be stated.
- Locking the concept before writing alternatives.

## Sources
- SEBoK, Functional Architecture: https://sebokwiki.org/wiki/Functional_Architecture
- SEBoK, Logical Architecture: https://sebokwiki.org/wiki/Logical_Architecture
- MIT OCW ESD.34 System Architecture: https://ocw.mit.edu/courses/esd-34-system-architecture-january-iap-2007/
- Crawley, Cameron and Selva, System Architecture (optional, paid)
