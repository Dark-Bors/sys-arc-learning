# 04 · System architecture: cheat sheet

Pages: [Week 5: function, form, concept](wk05-function-form-concept.md) · [Week 6: decomposition and complexity](wk06-decomposition-complexity.md) · [Week 7: architecture decisions](wk07-architecture-decisions.md) · [Week 9: DSM and modularity](wk09-dsm-modularity.md) · [Week 10: architecture description](wk10-architecture-description.md)

| Need | Rule of thumb |
|---|---|
| Function | Process + operand, solution-neutral |
| Concept | Process + instrument form; write 3 before choosing |
| Complexity | C = C1 + C2·C3 (parts + interfaces × pattern) |
| Decision order | Most coupled and most sensitive first |
| Ambiguity | log2(feasible architectures) bits |
| ADR | Context, decision, consequences, status, revisit trigger |
| DSM | State the convention; cluster; cost; trace a change |
| Change propagation | P(B) = 1 − Π(1 − P(A)·L(A,B)) |
| Contain change | Standard interface at the module boundary |
| Architecture description | Stakeholders → concerns → viewpoints → views; check coverage |
