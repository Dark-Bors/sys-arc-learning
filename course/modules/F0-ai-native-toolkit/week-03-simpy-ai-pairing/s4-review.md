# S4 · Quiz, Reflection & Mentor Check-in
> 1.5 h

## Quiz — run /quiz
Questions are generated live by the mentor (8–12, one at a time, ~40 % concept, ~40 % application, ~20 % critique). This quiz also covers **all of F0**, weighted toward week 3.

**Quiz focus for this week:**
- DES world view: entities, resources, events, queues; when to simulate vs. calculate.
- Utilisation ρ = λ·E[S]/c; stability; compute ρ for a small drone network by hand.
- Little's law: use it to check a simulation output.
- The knee: why waiting explodes as ρ → 1 (M/D/1 or M/M/1 formula).
- Warm-up, replications, confidence intervals, common random numbers, seeds.
- Verification vs. validation of a simulation model; which you did this week.
- AI pair-programming: test-first, mutation check, what AI-written code typically gets wrong without crashing.
- F0 review: reproducibility controls (wk 1), RAG failure modes and eval design (wk 2).
- Critique item: a short SimPy snippet with a non-crashing bug (e.g. resource released before the return flight) — find it and write the test that catches it.

**Pass mark:** 70/100.

## Reflection prompts
1. What did I understand this week that I couldn't explain before?
2. Where did AI help, and where was it wrong? (Use the AI-use log.)
3. How does this apply to hardware integration in medtech? (Model verification ↔ test-fixture verification; mutation checks ↔ fault injection.)
4. Module-level: after F0, what is my **trust policy** for AI-written code and AI answers — has it changed since week 2? Update `docs/ai-policy.md` if so.

## Mentor check-in (end of F0)
The mentor will: score the F0 artifact on the 5-dimension rubric (Correctness, Completeness & consistency, Reasoning, Communication, AI use); record it in `progress/progress.json` under `artifacts.F0`; and name the one skill to strengthen before C1 starts (week 4: systems thinking).

The first **monthly check-in** (progress vs. plan, hours vs. plan, strongest/weakest skill, one plan adjustment) falls at the end of week 4.

## Log — run /log
