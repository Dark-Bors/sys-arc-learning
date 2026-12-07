# 01 · Engineering toolkit: cheat sheet

Pages: [Week 1: reproducible analysis](wk01-reproducible-engineering.md) · [Week 3: discrete-event simulation](wk03-discrete-event-simulation.md)

| Need | Rule of thumb |
|---|---|
| Trust a result | One command re-runs it; inputs in the repo; tests with hand-computed values |
| Baseline | A Git commit with a reason; branch = change request; merge = approved change |
| Notebook | Restart and run all before trusting it |
| Queue sanity check | Little's law L = λW; utilisation ρ = λ/μ < 1 |
| M/M/1 | W = 1/(μ − λ); Lq = ρ²/(1 − ρ) |
| Simulation result | Mean ± 95 % CI over ≥ 10 replications, warm-up removed |
| V vs V | Verification: built right (spec, theory). Validation: right thing (real data) |
