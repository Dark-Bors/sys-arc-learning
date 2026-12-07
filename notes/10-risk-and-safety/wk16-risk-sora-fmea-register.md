---
id: SE-WK16
title: Risk: operational risk assessment (SORA), FMEA, risk register, interaction failures
week: 16
module: C2
subject: risk-and-safety
tags: [risk, SORA, FMEA, RPN, risk-register, STPA, safety]
sources:
  - https://www.caa.cz/wp-content/uploads/2024/12/SORA-v2.5-Main-Body-Release-JAR_doc_25.pdf
  - https://www.easa.europa.eu/en/document-library/easy-access-rules/easy-access-rules-unmanned-aircraft-systems
  - https://psas.scripts.mit.edu/home/wp-content/uploads/2020/07/JThomas-STPA-Introduction.pdf
updated: 2026-12-07
---
# Week 16 · Risk: four tools, four questions

> Use the right risk tool for the question: is the operation acceptable (operational risk assessment), how can parts fail (FMEA), what could stop the programme (register), what must the system do when a fault occurs (fault matrix). Then add a method for failures with no broken part (STPA).

## Summary
- **Operational risk assessment** judges an operation in its context (where, over whom, in what environment). Example method: JARUS SORA 2.5 for drones: intrinsic ground risk from size/speed vs population density, minus mitigations, combined with air risk to give an assurance level (SAIL I to VI) that sets how strong the evidence must be.
- **FMEA** (bottom-up): item → failure mode → effect → cause → controls → Severity, Occurrence, Detection (1–10). RPN = S × O × D is ordinal: rank **severity first** (any S ≥ 9 gets an action), then RPN.
- **Risk register**: "If [event], then [consequence]", likelihood × impact (1–5), response (avoid, reduce, transfer, accept), owner, residual risk. Covers programme, supply, regulatory and social risks, not only safety.
- **Interaction failures**: every part works as specified and the system is still unsafe (timing, conflicting commands, stale information). FMEA cannot see these; STPA (control-structure analysis) can.
- **Trace** risk items to requirements, fault-matrix cells and tests.

## Key models
| Tool | Question | Output |
|---|---|---|
| Operational risk assessment (e.g. SORA) | Is this operation acceptable, and how much evidence is owed? | Risk class, assurance level, objectives |
| FMEA | How can each part fail, and would we notice? | Ranked failure modes with actions |
| Risk register | What could stop the programme meeting its goals? | Owned risks with responses |
| Fault matrix | What must the system do when each fault occurs? | Oracles for tests |
| STPA | Which control actions are unsafe in which context? | Unsafe control actions, constraints |

SORA 2.5 reference values (Main Body, 13 May 2024): ground risk mitigations M1(A) sheltering −1/−2 (low/medium), M1(B) operational restrictions −1/−2 (medium/high), M1(C) ground observation −1 (low), M2 impact dynamics reduced −1/−2 (medium/high); final GRC above 7 is outside SORA (certified category); 17 operational safety objectives.

## Cheat sheet: FMEA row
| ID | Item | Failure mode | Effect | Cause | Controls | S | O | D | RPN | Action (changes S, O or D?) | Owner | New S/O/D |
"Monitor" is not an action. Every action closes with evidence (test, analysis, inspection).

## Simple example: an electric kettle
F1 lid opens while boiling (S8 O3 D4, RPN 96). F2 thermostat fails on, boils dry (S9 O2 D6, RPN 108). F3 limescale slows heating (S3 O8 D2, RPN 48). Severity first: F2 gets an action whatever its RPN: add an independent thermal cut-out (lowers O). Register entry: "If the heating element supplier changes, then certification tests must be repeated" (owner: procurement).

## Pitfalls
- Ranking FMEA by RPN alone.
- Risk register entries without "if … then", owner or response.
- Quoting risk-method tables from memory (or from an AI) instead of the source version you used.
- Assuming no failed part means no hazard.

## Sources
- JARUS SORA 2.5 Main Body (Edition 2.5, 13 May 2024): https://www.caa.cz/wp-content/uploads/2024/12/SORA-v2.5-Main-Body-Release-JAR_doc_25.pdf
- EASA Easy Access Rules for UAS: https://www.easa.europa.eu/en/document-library/easy-access-rules/easy-access-rules-unmanned-aircraft-systems
- STPA introduction (MIT PSAS): https://psas.scripts.mit.edu/home/wp-content/uploads/2020/07/JThomas-STPA-Introduction.pdf
- Repo template: templates/fmea.md
