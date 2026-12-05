# S1 · LLMs, retrieval & agents as engineering tools — Lesson
> 2.5 h · Prerequisites: week 1 repo working · Deliverable: concept notes + a written "trust policy" for AI tools (half a page)

**Objectives.** By the end of this session you can:
1. Explain, at an engineer's level, how a large language model produces text, and derive its typical failure modes from that mechanism.
2. Explain retrieval-augmented generation (RAG) and agents (tool loops) as system architectures, with their own components, interfaces and failure points.
3. Design an evaluation that measures whether an AI tool is fit for a given use *before* you trust it.
4. Summarise the current regulatory picture for BVLOS medical delivery (FAA Part 107 / proposed Part 108; EASA specific category / SORA 2.5) well enough to write test questions about it.

---

## 1. Hook — 5 min

You ask a chatbot: *"Can I fly blood samples between two hospitals beyond visual line of sight under Part 107?"* It answers fluently, says yes "under the Part 107 medical-delivery exception", and gives a section number. There is no medical-delivery exception in Part 107 (check this yourself in S2, and check whether the section it cited exists and what it really says — it's a good first test). The answer *sounds* like the regulation, because sounding like the training text is exactly what the model is optimised for.

In medtech you would never put an uncalibrated instrument on a production line. An LLM is an instrument with a large, input-dependent error that it does not report. This week you calibrate one.

## 2. Core concepts — 45 min

### 2.1 What an LLM is (and why it fails the way it does)
An LLM is a neural network trained to predict the next **token** (a word piece) given all previous tokens. Text is generated one token at a time, each sampled from a probability distribution. Chat models are then further trained (instruction tuning, reinforcement learning from feedback) to be helpful and to follow instructions.

Consequences an engineer can derive from that:

| Mechanism | Failure mode | Drone-regulation example |
|---|---|---|
| Learns statistical patterns, not a database | **Hallucination**: fluent, specific, false | Invented section numbers; a confident "pilot-to-drone ratio of 1:20 is allowed" |
| Frozen at a training cutoff | **Staleness** | Says Part 108 is final, or that SORA 2.0 is current in the EU |
| Optimised to produce an answer | **Over-answering**: rarely says "I don't know" unless told and tested | Answers a question its sources don't cover |
| Finite context window; attention is uneven | **Lost in the middle**: facts buried in long input get missed (Liu et al., 2023) | Misses the exception in paragraph 6 of a long section |
| Trained to be agreeable | **Sycophancy**: agrees with the premise in the question | "Since BVLOS is allowed under 107, what's the max range?" |

A model's **calibration** — whether its confidence matches its accuracy — is poor by default in free text. So the engineering stance is: *measure accuracy on your task, don't infer it from fluency.*

### 2.2 Retrieval-augmented generation (RAG)
RAG (Lewis et al., 2020) puts the facts in the prompt instead of relying on what the model memorised. It is a small system:

```mermaid
flowchart LR
  D[Documents<br/>Part 107, SORA 2.5] --> C[Chunker]
  C --> I[(Index<br/>BM25 or embeddings)]
  Q[Question] --> R[Retriever top-k]
  I --> R
  R --> P[Prompt: sources + rules]
  Q --> P
  P --> M[LLM]
  M --> A[Answer with citations<br/>or 'not in sources']
  A --> E[Evaluation vs gold set]
```

Each block has its own failure modes, and the end-to-end error is roughly the product of their success rates:
- **Chunker**: splits a rule from its exception; loses table structure in PDF extraction.
- **Retriever**: the *vocabulary gap* — the user says "several drones", the rule says "more than one unmanned aircraft". Lexical retrievers (BM25) miss paraphrases; embedding retrievers catch paraphrases but can miss exact identifiers like "107.31". Hybrid search uses both (Anthropic's "Contextual Retrieval" post shows the trade-off).
- **Prompt**: if you don't tell the model to abstain, it fills gaps from memory.
- **Model**: can still misread a retrieved passage (ignore "unless", "except as provided").

The key metric split: **retrieval recall@k** (was the right passage in what the model saw?) versus **answer accuracy** (was the answer right?). If recall is low, no prompt will fix it. Measure them separately.

**BM25 in one line.** A chunk scores high for a query when it contains the query's *rare* words (high inverse document frequency), several times (term frequency, with diminishing returns set by k₁), and the chunk isn't long (length normalisation set by b). You'll read every line of it in S2.

### 2.3 Agents
An **agent** is an LLM in a loop with **tools**: the model decides to call a tool (search, run code, read a file), your program executes it and returns the result, and the loop repeats until the model answers. Anthropic's "Building effective agents" distinguishes **workflows** (you fix the steps in code) from **agents** (the model chooses steps), and recommends the simplest pattern that works.

Architecturally, an agent trades **predictability for flexibility**. Failure modes add up: wrong tool choice, loops, acting on a hallucinated intermediate result, and silently exceeding its authority. For safety-relevant work this matters directly — in E3 you will do an STPA of an AI dispatcher, and the "control actions" will look a lot like tool calls. This week's assistant is deliberately a **workflow** (retrieve → answer), not an agent.

### 2.4 Evaluate before you trust
An **eval** is a test suite for a model-based system: inputs, expected outputs, a grading method and a pass threshold, decided *before* you look at results. Anthropic's guidance ("Define success criteria and build evaluations"; "Demystifying evals for AI agents") stresses specific, measurable criteria and a mix of automatic and human grading.

For this assistant, a good gold set has three kinds of item:
1. **Answerable** — the answer is in the corpus (tests retrieval + reading).
2. **Unanswerable** — plausible but not in the corpus (tests abstention).
3. **Traps** — the question contains a false premise or a stale fact (tests sycophancy and staleness).

You already know this discipline from V&V: a test without a predefined pass criterion is a demo.

### 2.5 The regulatory picture (as of 5 Dec 2026)
You need just enough to write good questions. Details come in C2.

**United States (FAA).**
- **14 CFR Part 107** governs small UAS (< 55 lb). Key limits: visual line of sight (§ 107.31), one aircraft per person (§ 107.35), no hazardous materials (§ 107.36), ≤ 400 ft AGL and ≤ 87 knots (§ 107.51). Several of these can be **waived** (§ 107.205). BVLOS today means a waiver or exemption.
- Commercial drone **delivery** at scale has been done under **Part 135** air carrier certificates (e.g. Zipline received one in June 2022).
- **Proposed Part 108** ("Normalizing Unmanned Aircraft Systems Beyond Visual Line of Sight Operations"): NPRM published 7 Aug 2025 (90 FR 38212, docket FAA-2025-1908); comment period reopened briefly in Jan–Feb 2026. **Not final** as of this writing; secondary sources report a draft final rule under OIRA review since July 2026. [Re-check before C2.]

**European Union (EASA).**
- Drones are in the **open**, **specific** or **certified** category (Regulation (EU) 2019/947). Medical BVLOS delivery is typically **specific** category, authorised on the basis of a risk assessment — usually **SORA** — or a standard scenario / PDRA.
- **SORA** combines a **Ground Risk Class (GRC)** and an **Air Risk Class (ARC, a–d)**, after mitigations, into a **SAIL (I–VI)**, which sets the robustness required for the **Operational Safety Objectives (OSOs)**.
- EASA adopted **JARUS SORA 2.5** into its AMC/GM with ED Decision 2025/018/R. A trade report (DroneXL, 23 Nov 2026) says ED Decision 2026/010/R ends acceptance of SORA 2.0 as a means of compliance from **1 Jan 2027**. [Secondary source; check the decision text before C2.]

This is exactly the kind of moving target a model's memory gets wrong, which is why it makes a good test corpus.

## 3. Worked example on the drone network — 30 min

**Task:** decide whether an LLM tool may be used to draft the "applicable regulations" section of the network's ConOps (C2 wk 11).

1. **Define the use precisely.** Input: a question about one operational constraint. Output: a short answer with section citations. A human reviews every answer before it goes into the ConOps.
2. **Define the acceptance criteria up front** (illustrative; you set your own in S3):
   - Answer accuracy ≥ 90 % on answerable items.
   - Abstention on ≥ 90 % of unanswerable items (it must say "not in sources").
   - 100 % of citations point to a passage that actually supports the claim.
   - Zero cases of a claim from outside the corpus presented as fact.
3. **Build the gold set**: 20 questions (provided in `lab/gold_questions.csv`): 17 answerable, 3 unanswerable, with notes for judgment items.
4. **Run, then classify every failure** (R retrieval miss, H hallucination, C citation, M misread, O outdated, A abstention).
5. **Decide with the numbers.** Suppose the result is 82 % accuracy, 2 of 3 abstentions, recall@5 = 0.85, and all four answer errors are R. Then the problem is the retriever, not the model — fix chunking or add query rewriting before touching the prompt. If instead the errors were H and O, the decision might be "not fit for this use, even with review", because a reviewer under time pressure won't catch fluent errors.

Note how this mirrors a measurement system analysis: you characterise the instrument against known references before using it on unknowns.

## 4. Watch / read — 50 min

1. **3Blue1Brown — "Large Language Models explained briefly"** (~8 min video): https://3blue1brown.substack.com/p/large-language-models-explained-briefly — mechanism intuition.
2. **Anthropic — "Building effective agents"** (20 min read; workflows vs. agents, the patterns section): https://www.anthropic.com/engineering/building-effective-agents
3. **Anthropic — "Introducing Contextual Retrieval"** (10 min; read the parts on BM25 + embeddings and the failure statistics): https://www.anthropic.com/news/contextual-retrieval
4. **Anthropic docs — "Define success criteria and build evaluations"** (10 min): https://platform.claude.com/docs/en/test-and-evaluate/define-success

Reference, not required this session:
- Lewis et al. (2020), *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*: https://arxiv.org/abs/2005.11401
- Liu et al. (2023), *Lost in the Middle: How Language Models Use Long Contexts*: https://arxiv.org/abs/2307.03172
- Huang et al. (2023), *A Survey on Hallucination in Large Language Models*: https://arxiv.org/abs/2311.05232
- Anthropic — "Demystifying evals for AI agents": https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
- Anthropic docs — Prompt engineering overview: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview · Tool use overview: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview

## 5. Check yourself

1. Your assistant scores 95 % retrieval recall@5 but 70 % answer accuracy. Where do you look first, and why?
<details><summary>Answer</summary>
At the model/prompt stage: the right passage was usually in front of the model, so errors are misreads (M), hallucinated additions (H), or abstention problems (A). Read the failing answers next to their retrieved passages. Likely fixes: stricter instructions to quote and cite, fewer but better chunks (lost-in-the-middle), or an explicit "check for exceptions" instruction.
</details>

2. Why is "the model cited a section number" weak evidence that the answer is correct?
<details><summary>Answer</summary>
Citations can be hallucinated or attached to the wrong claim; a real section can be cited for something it doesn't say. A citation is only evidence once you have checked that the cited passage exists and supports the specific claim — which is why the gold set records the expected source and you verify citations by hand.
</details>

3. Give one reason to prefer a fixed workflow over an agent for a regulation assistant.
<details><summary>Answer</summary>
Predictability and testability: a workflow has a fixed path you can evaluate component by component (recall, then answer accuracy), and it can't take unexpected actions. An agent's path varies per question, so its failures are harder to reproduce and its eval needs many more cases. Simplest pattern that meets the need wins.
</details>

## 6. AI lens — AI as subject and tool

This week AI is the **subject**. Write a half-page **trust policy** for your own use of AI this year, and put it in `drone-network/docs/ai-policy.md`. It should state: which uses are allowed without checks (e.g. rewording your own text), which need verification and how (code → tests; facts → primary source; regulatory claims → the official text, always), and which are off-limits (anything with employer data; any safety claim without a source). **Verification step:** pick three factual claims an AI made to you this week and check each against a primary source. Record the outcome in `progress/ai-use-log.md`, including the ones it got right.

## Key terms
token, next-token prediction, context window, hallucination, calibration, sycophancy, staleness / training cutoff, RAG, chunk, BM25, TF-IDF, embedding, hybrid search, recall@k, abstention, agent, tool use, workflow vs. agent, eval, gold set, Part 107, waiver (§ 107.205), Part 135, Part 108 NPRM, specific category, SORA, GRC, ARC, SAIL, OSO.
