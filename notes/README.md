# Systems Engineering & Architecture Notebook

General-purpose study and reference notes that grow with the course, one page per week, filed by subject. Not tied to the drone case: examples are simple everyday systems. Use them for revision, for day-to-day work, and as a clean source for agents and MCP servers.

## Subjects (notebooks)
| # | Subject | Weeks so far | Cheat sheet |
|---|---|---|---|
| 01 | Engineering toolkit (reproducibility, simulation) | 1, 3 | [01-engineering-toolkit](01-engineering-toolkit/README.md) |
| 02 | AI in engineering (LLMs, RAG, agents, evals) | 2 | [02-ai-in-engineering](02-ai-in-engineering/README.md) |
| 03 | Systems thinking | 4 | [03-systems-thinking](03-systems-thinking/README.md) |
| 04 | System architecture | 5, 6, 7, 9, 10 | [04-system-architecture](04-system-architecture/README.md) |
| 05 | Decision analysis | 8 | [05-decision-analysis](05-decision-analysis/README.md) |
| 06 | Lifecycle and regulation | 11 | [06-lifecycle-and-regulation](06-lifecycle-and-regulation/README.md) |
| 07 | Requirements | 12, 13 | [07-requirements](07-requirements/README.md) |
| 08 | Interfaces and integration | 14 | [08-interfaces-and-integration](08-interfaces-and-integration/README.md) |
| 09 | Verification and validation | 15 | [09-verification-and-validation](09-verification-and-validation/README.md) |
| 10 | Risk and safety | 16 | [10-risk-and-safety](10-risk-and-safety/README.md) |

Later modules add subjects (for example MBSE and SysML, reliability, systems engineering management, economics) and new weeks to existing ones.

## Week index
| Week | Page |
|---|---|
| 1 | [Reproducible engineering analysis](01-engineering-toolkit/wk01-reproducible-engineering.md) |
| 2 | [LLMs, retrieval and agents](02-ai-in-engineering/wk02-llms-retrieval-agents.md) |
| 3 | [Discrete-event simulation](01-engineering-toolkit/wk03-discrete-event-simulation.md) |
| 4 | [Systems thinking](03-systems-thinking/wk04-systems-thinking.md) |
| 5 | [Function, form and concept](04-system-architecture/wk05-function-form-concept.md) |
| 6 | [Decomposition and complexity](04-system-architecture/wk06-decomposition-complexity.md) |
| 7 | [Architecture as decisions](04-system-architecture/wk07-architecture-decisions.md) |
| 8 | [Concept generation and selection](05-decision-analysis/wk08-concept-generation-and-selection.md) |
| 9 | [DSM and modularity](04-system-architecture/wk09-dsm-modularity.md) |
| 10 | [Architecture description and critique](04-system-architecture/wk10-architecture-description.md) |
| 11 | [Lifecycle models and approval evidence](06-lifecycle-and-regulation/wk11-lifecycle-models.md) |
| 12 | [Stakeholders and ConOps](07-requirements/wk12-stakeholders-and-conops.md) |
| 13 | [Requirements and traceability](07-requirements/wk13-requirements-and-traceability.md) |
| 14 | [Interfaces, N² and ICDs](08-interfaces-and-integration/wk14-interfaces-n2-icd.md) |
| 15 | [Integration and V&V](09-verification-and-validation/wk15-integration-vv-fault-injection.md) |
| 16 | [Risk: SORA, FMEA, register](10-risk-and-safety/wk16-risk-sora-fmea-register.md) |

## Page format (for people and agents)
Every week page has YAML front matter (`id`, `title`, `week`, `module`, `subject`, `tags`, `sources`, `updated`) and the same sections in the same order: one-line takeaway, Summary, Key models, Cheat sheet, Simple example, Pitfalls, Sources. See [_template.md](_template.md).

For agents and MCP servers: treat each file as one document; `id` is stable; `tags` are lowercase and hyphenated; `sources` are verified public URLs. Regulatory facts carry the date they were checked; re-check before relying on them.

## Copies
A Google Docs copy of each page lives in a Google Drive folder per subject. This repo is the master: edit here, then refresh the copy.
