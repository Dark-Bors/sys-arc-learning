# 09 · Verification and validation: cheat sheet

Pages: [Week 15: integration, V&V, fault injection](wk15-integration-vv-fault-injection.md). Foundations in [Week 1](../01-engineering-toolkit/wk01-reproducible-engineering.md) and [Week 3](../01-engineering-toolkit/wk03-discrete-event-simulation.md).

| Need | Rule of thumb |
|---|---|
| Integration order | Threads, riskiest interfaces first |
| Ladder | Analysis → SIL → HIL → controlled field test → operational trial |
| Oracle | Expected behaviour written before the test (fault matrix) |
| Fault test | Fault + run + oracle; generated suite with fixed seed; held-out suite |
| Test quality | Mutation score, not just coverage |
| Simulator | Validate it against real tests; state an agreement criterion |
