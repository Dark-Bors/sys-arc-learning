# S1 · Discrete-event simulation with SimPy + AI pair-programming — Lesson
> 2.5 h · Prerequisites: weeks 1–2; basic probability (mean, exponential distribution) · Deliverable: concept notes + a hand-calculated prediction for the 3-drone / 5-hospital case

**Objectives.** By the end of this session you can:
1. Describe a system as entities, resources, events and queues, and say when discrete-event simulation (DES) is the right model and when a formula is enough.
2. Use utilisation, Little's law and a basic queueing result to predict a simulation's output *before* running it.
3. Explain warm-up, replications and confidence intervals, and why one run proves nothing.
4. Apply V&V to a simulation model: verification (built right) vs. validation (right model), and how tests verify AI-written model code.

---

## 1. Hook — 5 min

A hospital network asks: *"If we buy three drones, will urgent blood reach the trauma centre within 20 minutes?"* The average flight is 9 minutes, so the obvious answer is yes. But requests don't arrive evenly. Two arrive while the drones are out, a third waits, and on a busy Tuesday the 95th-percentile delivery takes 40 minutes. Averages hide queues. Queues are where service levels — and patients — are lost.

Discrete-event simulation is the standard tool for this question in logistics, hospitals and manufacturing. It is also a model you can test like hardware: known inputs, predicted outputs, tolerances.

## 2. Core concepts — 45 min

### 2.1 The DES world view
- **Entities** move through the system: delivery requests.
- **Resources** are limited and shared: drones, landing pads, battery chargers, remote pilots.
- **Events** change the state at an instant: request arrives, drone assigned, payload dropped, drone back, battery swapped. Between events nothing changes, so the simulator jumps from event to event (that's why it's fast).
- **Queues** form when entities wait for resources.

SimPy expresses each *process* (a request's life, a hospital's demand stream) as a Python generator that `yield`s timeouts and resource requests. The environment advances a clock to the next event. Read the SimPy "SimPy in 10 minutes" pages in section 4 — the whole API you need is `Environment`, `process`, `timeout`, `Resource`, `request`.

**When DES vs. a formula?** If arrivals are random, resources are shared, and you care about waiting or tail behaviour (p95), simulate. If you only need averages under steady, uncongested conditions, a formula is enough and more transparent. In practice: **do the formula first, then simulate, and require them to agree where both apply.** That agreement is your first verification test.

### 2.2 Three results you must know
1. **Utilisation**: ρ = λ·E[S] / c — arrival rate × mean service time / number of servers. If ρ ≥ 1, the queue grows without limit; no amount of simulation fixes that.
2. **Little's law**: L = λ·W — average number in the system (or queue) = arrival rate × average time in it. It holds for almost any stable system, regardless of distributions, which makes it a powerful sanity check.
3. **Waiting grows non-linearly with utilisation.** For one server with Poisson arrivals and deterministic service (M/D/1), the mean wait is W_q = ρ·S / (2(1−ρ)). At ρ = 0.5, W_q = 0.5·S; at ρ = 0.9, W_q = 4.5·S. The "knee" around ρ ≈ 0.7–0.8 is why well-run service systems are never planned near 100 % utilisation.

### 2.3 Running a simulation properly
- **Warm-up**: a model that starts empty is unrealistically good for a while. Discard results from the first period (here: the first 24 h of a 7-day run).
- **Replications**: run with different random seeds. Report the **mean ± 95 % confidence half-width**: x̄ ± t·s/√n.
- **Common random numbers**: when comparing designs (2 vs. 3 drones), use the same seeds so differences come from the design, not the luck of the draw.
- **Seeds are configuration**: record them. Same seed, same result — that's what makes a simulation testable.

### 2.4 V&V of a model — your home turf
| | Question | How |
|---|---|---|
| **Verification** | Did we build the model right? | Hand calculations, limiting cases (no demand, infinite drones), Little's law, queueing formulas, reproducibility tests |
| **Validation** | Did we build the right model? | Compare with real data or published operator figures; face validity with domain experts; sensitivity analysis |

This week is verification only: you have no real demand data yet (validation comes in E2). Being explicit about that boundary is itself a mark of a good modeller.

### 2.5 AI pair-programming
An AI coding assistant (Claude Code) writes plausible simulation code fast. Its typical errors are subtle and *don't crash*: a drone released before its return flight ends, busy time counted twice, warm-up applied to the wrong timestamp, a shared random generator making results depend on process order. These are verification failures — exactly what tests catch.

Working rules for this week:
1. **You write the test first** (or at least the expected value), then ask the AI for the code.
2. **Every function the AI writes gets at least one test you understand** — a hand-checked value, an invariant, or a theory comparison.
3. **Read the diff.** Don't accept a change you can't explain line by line.
4. **Log it** (`progress/ai-use-log.md`): what it wrote, what test covers it, what you changed.

## 3. Worked example on the drone network — 30 min

**Setup (simulated values):** one hub; 5 hospitals at 4, 7.5, 11, 15 and 18 km; demand 0.8, 0.6, 0.5, 0.3, 0.3 requests/h; cruise 80 km/h; load 3 min, drop 2 min, battery swap 4 min; 3 drones.

**Step 1 — mission time per hospital** (drone unavailable): load + out + drop + back + swap. For H2: 3 + 5.625 + 2 + 5.625 + 4 = **20.25 min**. All five: 15.0, 20.25, 25.5, 31.5, 36.0 min.

**Step 2 — offered work per hour:** Σ λᵢ·Sᵢ = 0.8·15 + 0.6·20.25 + 0.5·25.5 + 0.3·31.5 + 0.3·36 = 12 + 12.15 + 12.75 + 9.45 + 10.8 = **57.15 drone-minutes per hour**.

**Step 3 — utilisation:** ρ = 57.15 / (60 × 3) = **0.318**. Low: waiting will be rare, so mean request-to-drop time ≈ demand-weighted lead time if free ≈ (0.8·8 + 0.6·10.625 + 0.5·13.25 + 0.3·16.25 + 0.3·18.5)/2.5 ≈ **11.9 min**, and the p95 should be close to the farthest hospital's 18.5 min.

**Step 4 — compare with the simulation** (lab model, 20 replications): utilisation 0.317 ± 0.007, mean lead 12.50 ± 0.12 min, p95 18.5 min, mean wait 0.5 min. The prediction holds; the 0.6 min gap in mean lead is the waiting (0.5 min) the formula ignored, plus noise.

**Step 5 — where it breaks:** with only 1 drone, ρ = 0.95, and the simulated mean lead jumps to ≈ 180 min with p95 ≈ 380 min. With demand ×3, 3 drones run at ρ = 0.95 (mean lead ≈ 95 min) while 4 drones at ρ = 0.71 bring it back to ≈ 17 min. The fleet-size decision is driven by the knee, not by the average flight time — and the demand assumption, which is still a guess, moves the answer most. That's the architecture lesson: **find the assumption that decides the design, then go and get data for it.**

## 4. Watch / read — 50 min

1. **SimPy documentation** (v4.1.x): "SimPy in 10 Minutes" and the topical guide "Shared Resources" (30 min, run the snippets): https://simpy.readthedocs.io/en/4.1.2/contents.html — then browse one example, e.g. "Bank Renege" or "Machine Shop" under Examples.
2. **MIT OCW 2.854 Introduction to Manufacturing Systems (Fall 2016) — M/M/1 queue notes** (15 min; queue basics, utilisation, the formulas behind the knee): https://ocw.mit.edu/courses/2-854-introduction-to-manufacturing-systems-fall-2016/927056a1af54772a587fd84ad4951e71_MIT2_854F16_Mm1Queue.pdf
3. **MIT 1.041 lecture "Queuing models"** (5–10 min skim; Little's law in a transport context): https://web.mit.edu/1.041/www/lectures/L8-queuing-models-2026sp.pdf [found via search; skim for Little's law and utilisation]
4. **Claude Code docs — "Common workflows"** (10 min; the sections on understanding a codebase, fixing bugs and working with tests): https://code.claude.com/docs/en/common-workflows · optional: Anthropic — "Claude Code best practices": https://www.anthropic.com/engineering/claude-code-best-practices

## 5. Check yourself

1. Demand doubles and you add one drone (3 → 4). Using the worked example, is ρ higher or lower than before? Is waiting likely to matter?
<details><summary>Answer</summary>
ρ = 2·57.15 / (60·4) = 0.476 — higher than 0.318 but below the knee. Waiting becomes noticeable but modest (the lab sweep shows mean lead ≈ 13 min, p95 ≈ 20 min). With 3 drones it would be 0.635 and p95 rises to ≈ 35 min.
</details>

2. Your simulation reports average queue length 0.20 requests, and 2.5 requests/h arrive. What must the mean wait be, and what do you conclude if the simulation says 1.2 min?
<details><summary>Answer</summary>
Little's law: W = L/λ = 0.20 / (2.5/60 per min) = 4.8 min. A reported 1.2 min contradicts it — a verification failure. Likely causes: wait measured from the wrong timestamp, queue sampled wrongly, or warm-up applied to one metric but not the other.
</details>

3. An AI writes a battery model where each drone's charge drops per flight and it recharges "when below 20 %". Name one test you'd write before trusting it.
<details><summary>Answer</summary>
Any hand-checkable case, e.g. with one drone, one hospital and a known per-flight energy use, the drone must recharge after exactly N flights, and the recharge time must appear in its busy time. Or an invariant: charge never goes below 0 % and never above 100 %; a drone never starts a mission it can't complete.
</details>

## 6. AI lens — AI as subject and tool

This week AI is the **tool**: you pair with Claude Code to extend the model. **Verification step:** for every AI-written function, the test comes from you, not from the AI — or, if the AI drafts a test, you check its expected value by hand before accepting it. A test the AI writes for its own code tends to test what the code does, not what it should do. Record in the AI-use log, per function: who wrote the code, who wrote the test, how the expected value was derived.

## Key terms
discrete-event simulation, entity, resource, event, queue, process (generator), Poisson arrivals, exponential inter-arrival time, deterministic service, utilisation ρ, Little's law, M/M/1, M/D/1, Pollaczek–Khinchine, knee of the curve, warm-up, replication, confidence interval, common random numbers, seed, verification vs. validation, limiting case, AI pair-programming.
