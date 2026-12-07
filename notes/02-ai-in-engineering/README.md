# 02 · AI in engineering: cheat sheet

Pages: [Week 2: LLMs, retrieval and agents](wk02-llms-retrieval-agents.md). AI-evaluation practice also appears in weeks 13 (checker precision/recall) and 15 (mutation testing of AI-written tests).

| Need | Rule of thumb |
|---|---|
| Trust an AI tool | Eval first: gold set written before seeing outputs, scoring fixed in advance |
| Reduce fabrication | Retrieve sources, answer only from them, allow "not in sources", check citations |
| Measure a checker | Precision = true flags / flags; recall = true flags / real defects; report counts |
| AI-written tests | Oracles from the spec; seeded bug must fail each test; mutation score |
| Regulatory status | Never from model memory; primary source, dated |
| Agents | Simplest workflow that works; human approval for irreversible actions |
