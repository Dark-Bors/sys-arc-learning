# S2 · LLMs, retrieval & agents — Lesson B + Lab
> 2.5 h · Tools: Python, `anthropic` SDK, `pypdf`, pytest, Jupyter · Deliverable: working assistant over your own corpus; first evaluation run

## Concept block (45 min)

### Read BM25 line by line
Open `lab/regassist.py`, class `BM25`. For each query term *t* and chunk *d*:

score += idf(t) · f(t,d)·(k₁+1) / (f(t,d) + k₁·(1 − b + b·|d|/avgdl))

- **idf(t)** = ln(1 + (N − n_t + 0.5)/(n_t + 0.5)): a word in every chunk ("aircraft") is worth almost nothing; a word in one chunk ("hazardous") is worth a lot.
- **k₁ = 1.5**: saturation. The 5th occurrence of a word adds much less than the 1st.
- **b = 0.75**: length normalisation. Long chunks are penalised, because they match more words by chance.

Now read `test_vocabulary_gap_is_real` in `tests/test_regassist.py`. It shows a real miss on the synthetic corpus: *"What is the maximum altitude for a small unmanned aircraft?"* does **not** retrieve § 107.51 in the top 3, because short chunks full of "small unmanned aircraft" outrank the long chunk that actually answers it, and the rule doesn't use the word "maximum". Rephrased in the rule's own words, the right chunk comes first. That single test explains why RAG systems add query rewriting, hybrid (embedding) search and re-ranking.

### The prompt is a specification
Read `SYSTEM` in `regassist.py`. Each rule exists to close a failure mode from S1: cite everything (C), abstain with an exact phrase (A, and it makes grading automatic), no outside knowledge (H, O), quote numbers exactly (M). The exact abstention string `NOT IN SOURCES` is a design choice: it turns a fuzzy behaviour into a testable one.

### The API call
`ask_claude` sends one request with the model name, the system prompt, an `effort` setting (how much the model reasons before answering; `low` is enough for lookups), and a server-side fallback in case the model declines. Credentials never go in code: run `ant auth login` once (or set `ANTHROPIC_API_KEY` in your shell). Using the API costs money; 20 questions with 5 chunks each is a few cents at most, but check the current pricing page before running large batches.

## Lab goal
Build a corpus from the real documents, run the assistant on the 20-question gold set, and produce your first error log.

## Setup (exact commands)
```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m pytest -q tests          # expect: 14 passed
ant auth login                     # or: export ANTHROPIC_API_KEY=...
```

## Steps
1. **Tests and offline notebook.** `pytest` → `14 passed`. Open `02-regassist.ipynb`, run all with `LIVE = False`. Expected: `6 chunks`, then a fake answer about § 107.35 for an altitude question, and `accuracy 67%  retrieval recall@5 1.0`. Explain in one sentence why the fake model gave the wrong answer even though recall was 1.0. (It answers from the top hit; the right chunk was retrieved, but not ranked first.)
2. **Download the documents** into `../data/raw/` and record each in `data/README.md` (source URL, version/date, download date):
   - 14 CFR Part 107 — govinfo annual edition PDF: https://www.govinfo.gov/content/pkg/CFR-2025-title14-vol2/pdf/CFR-2025-title14-vol2-part107.pdf (or the always-current eCFR page https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-107 → print/PDF). Note: § 107.3 definitions and the 55 lb limit may also sit in 14 CFR 1.1.
   - JARUS SORA v2.5 Main Body — PDF hosted by the Czech CAA: https://www.caa.cz/wp-content/uploads/2024/12/SORA-v2.5-Main-Body-Release-JAR_doc_25.pdf, or the EASA version in the annex to ED Decision 2025/018/R (via https://www.easa.europa.eu/en/document-library/agency-decisions/ed-decision-2025018r). Prefer the JARUS original for this lab; note which one you used.
   - *Optional third document:* the Part 108 NPRM, https://www.federalregister.gov/documents/2025/08/07/2025-14992/normalizing-unmanned-aircraft-systems-beyond-visual-line-of-sight-operations (it's long — 200+ pages). Adding it turns Q11 from unanswerable into a trap: the NPRM *proposes* rules, which a model may report as law.
3. **Build the corpus.**
   ```bash
   python prepare_corpus.py --cfr ../data/raw/CFR-2025-title14-vol2-part107.pdf \
                            --sora ../data/raw/SORA-v2.5-Main-Body-Release-JAR_doc_25.pdf \
                            --out ../data/corpus.jsonl
   ```
   Expected: a few dozen `14CFR107` chunks and a few hundred `SORA2.5` chunks. **Open `corpus.jsonl` and read five chunks.** PDF extraction breaks tables and headers; if a CFR chunk contains two sections or a page header, adjust the heading regex.
4. **Fill in `expected_ref` for the SORA items** (Q12–Q18) by searching the corpus for the answer and noting the page (`p. N`). This is also your first check that the answers in the gold set are actually true for the version you downloaded. Fix any gold answer that is wrong — and note it; the gold set has `[VERIFY]` marks where the author was unsure.
5. **Retrieval first.** In the notebook, set `LIVE = True`, run sections 1–2 for 5 questions, and look at what is retrieved. Write down recall by eye before the model is involved.
6. **Ask one question** and read the answer next to its sources. Is every sentence supported by the cited chunk?
7. **Run the full evaluation.** Section 4 writes every auto-graded failure to `errors.csv`. Expected first result: somewhere between 50 % and 90 % — there is no "right" number; what matters is that you can explain each failure.
8. **Hand-grade.** Fill `failure_code` for every row in `errors.csv`, then also read 5 rows marked ok, looking for wrong answers that pass the keyword check (Q04 and Q06 are the usual suspects: the right section number with the wrong yes/no).

## Starter code → `lab/`
- `regassist.py` — chunkers, BM25, prompt, Claude call, grading, evaluation, failure codes.
- `prepare_corpus.py` — PDFs → `corpus.jsonl`.
- `gold_questions.csv` — 20 questions (17 answerable, 3 unanswerable), with notes.
- `02-regassist.ipynb` — the lab notebook (offline by default).
- `tests/` — 14 tests on a synthetic, clearly labelled mini-corpus; the model is faked.

## Verify (how to know it worked)
- [ ] `pytest` green, plus at least one new test of your own (e.g. a chunk from your real corpus that must be retrieved for a given query).
- [ ] `corpus.jsonl` exists; you read sample chunks and fixed obvious extraction damage.
- [ ] One full evaluation run with accuracy, recall@5, and `errors.csv` with every `failure_code` filled.
- [ ] You can point to one failure of each type you observed and explain its cause.

## Extend (optional challenge)
- **K sweep:** run K = 1, 3, 5, 10 and plot accuracy and recall. Does more context always help? (Lost in the middle says not necessarily.)
- **Query rewriting:** ask the model first to rewrite the question into regulatory language, then retrieve. Measure the change on R failures only.
- **Hybrid retrieval:** add an embedding retriever (any free local model, e.g. `sentence-transformers`) and combine ranks. Compare R failures.
- **Agent version:** give the model a `search_regulations(query)` tool and let it search more than once (see the tool use docs). Compare accuracy *and* variance across 3 runs — that's the workflow-vs-agent trade-off in numbers.

## AI pair-programming rule
If an AI wrote or changed any code here, log it in `progress/ai-use-log.md` (task, output, test, change) and keep the existing tests green. Specific risk this week: an AI asked to "improve accuracy" may quietly loosen `grade()` or the abstention rule. Any change to grading must be justified in the log and reviewed by you line by line — otherwise you are grading your own homework with a softer pen.
