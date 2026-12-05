# S3 · Project Studio — Build a small retrieval assistant over FAA Part 107 / EASA SORA text; log every wrong answer it gives
> 3.5 h · Adds to artifact: *Public repo with notebook template, retrieval assistant, first SimPy model and AI-use log.* (this week: the retrieval assistant and its error report)

## Brief
Turn the lab into a small, tested tool in your repo and produce an **error report** a senior engineer could use to decide whether, and how, the tool may be used on this project. The deliverable is not a good assistant. It is an honest, quantified account of how it fails.

## Inputs
- Week 2 lab: `regassist.py`, `prepare_corpus.py`, `gold_questions.csv`, your `errors.csv` from S2.
- Week 1 repo structure (`tools/`, `data/`, `docs/`).
- S1 worked example (acceptance criteria) and your `docs/ai-policy.md`.

## Steps
1. **Move the code in.** `tools/regassist/regassist.py`, `tools/regassist/prepare_corpus.py`, tests into `tests/test_regassist.py` (+ fixtures). Keep `data/corpus.jsonl` out of Git if it's large (> 5 MB) — commit the build command instead. Add the documents to `data/README.md`.
2. **Set acceptance criteria before the final run.** Write them at the top of `docs/regassist-eval.md`. Start from the S1 example; change the numbers if you can justify it for the intended use.
3. **Extend the gold set to at least 30 items** (`tools/regassist/gold_questions.csv`): add ≥ 5 of your own answerable questions, ≥ 3 unanswerable, and ≥ 2 traps with a false premise (e.g. *"Since Part 107 allows one pilot to fly five drones, what is the minimum crew for a 20-drone fleet?"*). For every new item, record the source passage you checked it against.
4. **Run the evaluation 3 times** on the full set (same settings). LLM output varies; report the spread, not just one number.
5. **Classify every failure** (R/H/C/M/O/A) by hand in `errors.csv`. Also audit 5 auto-passed rows.
6. **One improvement, measured.** Choose the change you expect to remove the most failures (from the failure counts, not from intuition) — e.g. K, chunk size, query rewriting, prompt rule. Make *only* that change and re-run 3 times. Report before/after.
7. **Write `docs/regassist-eval.md`** (≈ 1–2 pages):
   - Purpose and intended use; corpus with versions and dates.
   - Acceptance criteria (set in step 2).
   - Results: accuracy, abstention rate, recall@K, citation correctness — mean and range over 3 runs, before and after the change.
   - Failure table: count per code, with one real example each (question, answer, retrieved refs, what went wrong).
   - Decision: is it fit for the intended use? Under what controls? What would make you change your mind?
   - AI use: what AI wrote in this project and how you verified it.
8. **Update the AI-use log**, commit, push, tag `v0.2-wk02`.

## Output
- `tools/regassist/` (code + gold set), `tests/test_regassist.py`, `data/README.md` entries, `tools/regassist/errors.csv`, `docs/regassist-eval.md`, `docs/ai-policy.md`. Tag `v0.2-wk02`.

## Acceptance criteria
- [ ] Tests green from a clean clone (offline; no key needed to run tests).
- [ ] No API key or `.env` in the repo or its history.
- [ ] Gold set ≥ 30 items with source notes; acceptance criteria written **before** results.
- [ ] 3 runs reported with spread; every failure has a code; 5 auto-passes audited.
- [ ] Exactly one change tested, with before/after numbers.
- [ ] A clear fit-for-use decision with conditions — "it's pretty good" is not a decision.
- [ ] AI-use log updated.

## Common mistakes
- Tuning the prompt on the same questions you report on, then reporting the tuned score as if it were unbiased. (Better: keep 10 items aside as a held-out set and report on both.)
- Counting the auto-grader's "ok" as truth. It's a keyword check.
- Writing gold answers from memory or from an AI. Each must be checked against the document version in your corpus.
- Changing three things at once, then not knowing which helped.
- Treating a retrieval failure as a model failure (or the reverse). Look at `retrieved` first.

## Mentor prompt
When done, run `/review drone-network/docs/regassist-eval.md`. Expect hard questions on the decision section and on how you know your gold answers are right.

## Stretch (module stretch goal)
Turn the report into a short public post: *"What my retrieval assistant got wrong about drone regulation."* Keep it factual, cite document versions, and avoid implying anything about any real operator's compliance.
