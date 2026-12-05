# Week 02 — LLMs, retrieval & agents as engineering tools
> Module F0 · 10 h · Project task: Build a small retrieval assistant over FAA Part 107 / EASA SORA text; log every wrong answer it gives.

## Objectives
1. Explain how an LLM generates text and derive its main failure modes (hallucination, staleness, over-answering, lost-in-the-middle, sycophancy) from that mechanism.
2. Build a retrieval-augmented assistant whose every component (chunker, BM25 retriever, prompt, model call) you can explain and test.
3. Evaluate it against a gold question set with predefined acceptance criteria, separating retrieval errors from answer errors.
4. Write a personal AI trust policy grounded in measured error rates, not impressions.

## Sessions
| Session | Hours | File | Deliverable |
|---|---|---|---|
| S1 Lesson A | 2.5 | [s1-lesson.md](s1-lesson.md) | concept notes + `docs/ai-policy.md` |
| S2 Lesson B + Lab | 2.5 | [s2-lab.md](s2-lab.md) | corpus built, first eval run, `errors.csv` |
| S3 Project Studio | 3.5 | [s3-project.md](s3-project.md) | `tools/regassist/` in the repo + error report, tag `v0.2-wk02` |
| S4 Review | 1.5 | [s4-review.md](s4-review.md) | quiz + reflection |

## Before you start
- Week 1 repo running from a clean clone.
- Claude API access: a Claude Console account (separate from claude.ai) and `ant auth login`, or an API key in your shell environment. Budget a few US dollars at most for the week; check current pricing before big runs. **Never commit a key.** If you'd rather not pay, the lab and tests still run offline with the fake model, but you lose the point of the week.
- Download the documents listed in S2 step 2 (≈ 10 min).

## Files in this week
```
lab/regassist.py          # chunkers, BM25, prompt, Claude call, grading, eval
lab/prepare_corpus.py     # PDFs -> data/corpus.jsonl
lab/gold_questions.csv    # 20 gold questions (17 answerable, 3 unanswerable)
lab/02-regassist.ipynb    # lab notebook (offline by default)
lab/tests/                # 14 tests; synthetic mini-corpus; fake model
lab/requirements.txt
```

## Author notes
- Tests pass (14) and the notebook executes offline. The live Claude call and the PDF extraction of the real documents were **not** run from the authoring environment (no network). The request shape matches anthropic SDK 2.17 and is checked against a fake client.
- Regulatory status lines were checked on 2026-12-05 against the Federal Register (Part 108 NPRM) and secondary reports (OIRA review; EASA ED Decision 2026/010/R ending SORA 2.0 from 1 Jan 2027). The latter two are **secondary sources** — re-verify before C2.
- Gold answers marked `[VERIFY]` (Q09, Q17, Q18) are from the author's knowledge of SORA 2.5 and Part 107, not checked line-by-line against the PDFs.
