# F0 — AI-Native Engineering Toolkit
> Track: Foundation · Weeks 1–3 · 30 h · MIT reference: prerequisite (structural reference only)

**Goal.** Set up the computational and AI toolkit used all year, and learn how LLMs, retrieval and agents fail.

## Why this module matters (for a future system architect / CTO)
Architects make decisions with numbers they can't fully check by intuition: fleet sizes, risk classes, cost per delivery. Those numbers are only as good as the chain that produced them — data, code, model, assumptions. F0 builds that chain the way you'd build a controlled test setup in medtech: versioned, reproducible, verified.

It also sets your stance on AI for the year. AI tools will write much of your code and many of your first drafts. As an architect and later as a technical leader, you will decide where your teams may trust them. That decision needs measured error rates, not impressions. In week 2 you measure an AI tool's failures yourself; in week 3 you prove AI-written code with tests. Those two habits — *evaluate before trusting* and *test what the AI wrote* — run through every later module (C1 wk 8 concept generation, E1 SysML with AI, E3 assurance of AI components, T1's thesis ideas on LLM agents in SE work).

## Learning outcomes
By the end you can:
1. Set up a reproducible Python/Jupyter/Git project that a stranger can clone and re-run in under 15 minutes.
2. Load, clean and document open geodata (OSM hospitals), stating every cleaning rule as an assumption with its effect.
3. Explain how LLMs generate text and derive their failure modes; explain RAG and agents as architectures with component-level failure points.
4. Build and evaluate a retrieval assistant against a gold set with predefined acceptance criteria, separating retrieval errors from answer errors, and make a fit-for-use decision.
5. Build a discrete-event simulation, predict its output with utilisation and Little's law, and report results with replications and confidence intervals.
6. Pair with an AI coding assistant test-first, and show for every AI-written function which test verifies it.
7. State a personal AI trust policy grounded in your own measurements.

## Weekly map
| Week | Topic | Project task | Deliverable |
|---|---|---|---|
| 1 | [Python, Jupyter & Git for engineers](week-01-python-jupyter-git/README.md) | Create the public repo `drone-network` with the folder structure from CLAUDE.md; first notebook loads open hospital-location data for one region. | Public repo, notebook template, `01-hospitals.ipynb` on your region, region choice recorded; tag `v0.1-wk01` |
| 2 | [LLMs, retrieval & agents as engineering tools](week-02-llms-retrieval-agents/README.md) | Build a small retrieval assistant over FAA Part 107 / EASA SORA text; log every wrong answer it gives. | `tools/regassist/`, ≥ 30-item gold set, `errors.csv`, `docs/regassist-eval.md`, `docs/ai-policy.md`; tag `v0.2-wk02` |
| 3 | [Discrete-event simulation with SimPy + AI pair-programming](week-03-simpy-ai-pairing/README.md) | Pair with Claude Code on a SimPy model of 3 drones serving 5 hospitals; write tests for every function it wrote. | `sim/` with priorities + battery limit, tests, `docs/sim-wk03.md`, AI-use log; tag `v0.3-f0` |

## The artifact
**Public repo with notebook template, retrieval assistant, first SimPy model and AI-use log.**

Acceptance criteria:
- [ ] Public `drone-network` repo; a clean clone installs, passes all tests offline, and runs all three notebooks top to bottom.
- [ ] Notebook template used by every notebook (header, data sources with dates, assumptions table, result + sensitivity).
- [ ] Anchor region chosen with a weighted, sensitivity-checked justification; recorded in `anchor/ANCHOR.md` and `progress/progress.json`.
- [ ] Retrieval assistant with eval report: acceptance criteria set before results, ≥ 30 gold items, 3-run spread, coded failures, one measured improvement, a fit-for-use decision.
- [ ] SimPy model with hand-calc agreement, replications + CIs, and a test for every AI-written function (with mutation checks).
- [ ] AI-use log covering all three weeks; AI trust policy in `docs/ai-policy.md`.
- [ ] No secrets, no employer information, simulated data labelled.

**Rubric emphasis** (mentor scores all five; F0 weights these most): **AI use** (disclosed, verified, defensible without AI) and **Correctness** (tests, hand checks). F0 is not a mandatory full-review module, but the mentor scores it at the end of week 3 to give you a baseline before C1.

## AI lens
**AI as subject and tool: what models can and can't do, and how to evaluate them before trusting them.**
- Week 1 — tool, lightly: AI drafts a query; you check it against a fixture (classic error: querying only `node`, dropping hospital campuses).
- Week 2 — subject: you build an AI tool and measure its failures with a gold set (hallucination, staleness, retrieval misses, abstention).
- Week 3 — tool, heavily: AI writes model code; you specify and test it, and log what it got wrong.

## Key figure
How the three weeks build one chain of evidence, and where AI sits in it:

```mermaid
flowchart LR
  subgraph W1[Week 1 · Data]
    OSM[(OSM hospitals<br/>Overpass, ODbL)] --> NB1[01-hospitals.ipynb<br/>clean + assumptions]
    NB1 --> DM[Distance matrix<br/>your region]
  end
  subgraph W2[Week 2 · Knowledge]
    REG[(Part 107<br/>SORA 2.5)] --> RAG[Retrieval assistant<br/>BM25 + Claude]
    GOLD[Gold set<br/>30+ questions] --> EVAL[Eval: accuracy,<br/>recall@k, failure codes]
    RAG --> EVAL
  end
  subgraph W3[Week 3 · Behaviour]
    DM --> SIM[SimPy model<br/>N drones, M hospitals]
    THEORY[Hand calc<br/>ρ, Little's law] --> TESTS[Tests]
    SIM --> TESTS
  end
  EVAL --> POLICY[AI trust policy]
  TESTS --> POLICY
  GIT[[Git: every step versioned,<br/>tags v0.1 / v0.2 / v0.3]] -.-> NB1 & RAG & SIM
  AI{{AI assistant}} -. drafts .-> NB1 & RAG & SIM
  POLICY -. governs .-> AI
```

The planned **/anatomy** figure (CLAUDE.md asks for one per module) is **not built yet**: proposed object — *a calibration bench*: an AI "instrument" clamped on a test stand, a rack of gold-reference weights (the gold set), a dial reading recall and accuracy, and a logbook of failures. See `figures/README.md`.

## Resources
All free and online. Checked on 2026-12-05 by web search (most links were confirmed to exist in search results; the authoring machine could not open most sites directly).

**Programming & tools**
- Python for Everybody (py4e), Charles Severance — https://www.py4e.com/
- MIT OCW 6.0001 Introduction to Computer Science and Programming in Python (Fall 2016), lecture videos — https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/pages/lecture-videos/
- Software Carpentry — Version Control with Git — https://swcarpentry.github.io/git-novice/
- Rule et al. (2019), Ten simple rules for writing and sharing computational analyses in Jupyter Notebooks — https://arxiv.org/abs/1810.08055
- OpenStreetMap wiki — Overpass API Language Guide — https://wiki.openstreetmap.org/wiki/Overpass_API/Language_Guide
- SimPy documentation (4.1.2) — https://simpy.readthedocs.io/en/4.1.2/contents.html
- MIT OCW 2.854 — M/M/1 queue notes — https://ocw.mit.edu/courses/2-854-introduction-to-manufacturing-systems-fall-2016/927056a1af54772a587fd84ad4951e71_MIT2_854F16_Mm1Queue.pdf

**LLMs, retrieval, agents, evaluation**
- Anthropic docs — Prompt engineering overview — https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview
- Anthropic docs — Tool use overview — https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- Anthropic docs — Define success criteria and build evaluations — https://platform.claude.com/docs/en/test-and-evaluate/define-success
- Anthropic — Building effective agents — https://www.anthropic.com/engineering/building-effective-agents
- Anthropic — Introducing Contextual Retrieval — https://www.anthropic.com/news/contextual-retrieval
- Anthropic — Demystifying evals for AI agents — https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- Claude Code docs — Common workflows — https://code.claude.com/docs/en/common-workflows
- 3Blue1Brown — Large Language Models explained briefly — https://3blue1brown.substack.com/p/large-language-models-explained-briefly
- Lewis et al. (2020), Retrieval-Augmented Generation — https://arxiv.org/abs/2005.11401
- Liu et al. (2023), Lost in the Middle — https://arxiv.org/abs/2307.03172
- Huang et al. (2023), A Survey on Hallucination in LLMs — https://arxiv.org/abs/2311.05232

**Regulation (corpus for week 2)**
- 14 CFR Part 107 (eCFR, current) — https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-107 · annual PDF — https://www.govinfo.gov/content/pkg/CFR-2025-title14-vol2/pdf/CFR-2025-title14-vol2-part107.pdf
- Part 108 NPRM, Federal Register, 7 Aug 2025 — https://www.federalregister.gov/documents/2025/08/07/2025-14992/normalizing-unmanned-aircraft-systems-beyond-visual-line-of-sight-operations
- JARUS SORA v2.5 Main Body (hosted by the Czech CAA) — https://www.caa.cz/wp-content/uploads/2024/12/SORA-v2.5-Main-Body-Release-JAR_doc_25.pdf
- EASA ED Decision 2025/018/R (AMC/GM update introducing SORA 2.5) — https://www.easa.europa.eu/en/document-library/agency-decisions/ed-decision-2025018r
- EASA ED Decision 2026/010/R — https://www.easa.europa.eu/document-library/agency-decisions/ed-decision-2026010r [found in search; contents known only via a trade report — verify]

Syllabus resources replaced or refined: "Anthropic documentation — prompt engineering, tool use, evaluations" → the three specific doc pages above. All others kept.

## Stretch goal
Publish a short post: *"What my retrieval assistant got wrong about drone regulation"* — built from `docs/regassist-eval.md`. Cite document versions and dates; keep it about the tool, not about any operator's compliance.
