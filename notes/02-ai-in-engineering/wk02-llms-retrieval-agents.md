---
id: SE-WK02
title: LLMs, retrieval and agents as engineering tools
week: 2
module: F0
subject: ai-in-engineering
tags: [llm, rag, agents, evals, precision, recall]
sources:
  - https://arxiv.org/abs/2005.11401
  - https://arxiv.org/abs/2307.03172
  - https://www.anthropic.com/engineering/building-effective-agents
  - https://www.anthropic.com/engineering/contextual-retrieval
  - https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
updated: 2026-12-07
---
# Week 2 · LLMs, retrieval and agents as engineering tools

> Treat a model-based tool like any other component: know its failure modes, give it a spec, and test it with an eval before you rely on it.

## Summary
- An LLM predicts plausible text. Fluency is not evidence: a confident answer with a section number can be invented.
- **Retrieval-augmented generation (RAG)** is a small system: chunk documents, retrieve the relevant chunks, answer only from them, cite them.
- **Agents** let the model choose tools and steps. They trade predictability for flexibility; use the simplest workflow that works.
- An **eval** is a test protocol for a model-based system: a gold set of questions with known answers, a scoring rule, and a pass threshold.
- Every prompt rule should close a named failure mode ("answer only from the sources" closes fabrication).

## Key models
| Failure mode | Mitigation |
|---|---|
| Fabrication (invented facts, citations) | Retrieval + "answer only from sources" + citation check |
| Stale knowledge | Retrieve current documents; date every answer |
| Lost in the middle (long context) | Put key material first or last; retrieve less, better |
| Overconfidence | Ask for "not in sources" as an allowed answer; score it |
| Prompt injection from documents | Treat retrieved text as data, never as instructions |

Metrics: **precision** = correct flags / all flags; **recall** = correct flags / all real items. Report both with counts.

## Cheat sheet: before you trust an AI tool
- [ ] Gold set of 20+ questions written before seeing the tool's answers.
- [ ] Includes questions whose answer is "not in the sources".
- [ ] Scoring rule fixed in advance; failures coded by type.
- [ ] Re-run the eval when the model, prompt or corpus changes.
- [ ] Log what the AI got wrong and how it was caught.

## Simple example: a policy Q&A bot for an HR handbook
Gold set: 20 questions, 4 with no answer in the handbook. The bot answers 15 of 16 answerable ones correctly but invents an answer for 3 of the 4 unanswerable ones. Accuracy looks high; the real risk is the invented answers. Fix: allow "not in the handbook", require a quoted passage, re-run.

## Pitfalls
- Judging a tool on a demo instead of an eval.
- Grading the AI against labels it suggested.
- Letting an agent act (send, delete, pay) without a human check.

## Sources
- Lewis et al., Retrieval-Augmented Generation (arXiv 2005.11401): https://arxiv.org/abs/2005.11401
- Liu et al., Lost in the Middle (arXiv 2307.03172): https://arxiv.org/abs/2307.03172
- Anthropic, Building effective agents: https://www.anthropic.com/engineering/building-effective-agents
- Anthropic, Contextual retrieval: https://www.anthropic.com/engineering/contextual-retrieval
- Anthropic, Demystifying evals for AI agents: https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
