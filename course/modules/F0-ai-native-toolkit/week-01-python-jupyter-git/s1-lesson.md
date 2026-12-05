# S1 · Python, Jupyter & Git for engineers — Lesson
> 2.5 h · Prerequisites: none beyond the week README setup · Deliverable: one page of concept notes + a 3-region shortlist with a scored choice

**Objectives.** By the end of this session you can:
1. Explain the difference between a script, a notebook and a package, and when each is the right tool.
2. Describe Git's model (snapshots, commits, branches, remotes) and map it to configuration management you already know from medtech.
3. List the five ways a notebook result becomes irreproducible, and the control for each.
4. Score candidate anchor regions against explicit criteria and defend the choice.

---

## 1. Hook — 5 min

A hospital lab manager asks: *"If we put a drone hub at the central lab, how many of our sites are within 15 minutes?"* You answer in an afternoon with a spreadsheet. Three months later the board asks the same question with two new clinics, a different drone, and the regulator's no-fly zones. Nobody can tell which version of the spreadsheet produced the original answer, which hospitals were in it, or why two were removed.

In medtech you would never accept that for a design input. A design history file exists so that any number in a decision can be traced to its source, its version and its author. This week sets up the same discipline for your own architecture work: every number you produce this year will come from code under version control, run on recorded data, with the assumptions written next to it.

## 2. Core concepts — 45 min

### 2.1 Script, notebook, package
| Form | Good for | Bad for |
|---|---|---|
| **Notebook** (`.ipynb`) | Exploration, telling the story of an analysis: code, result and explanation in one place | Reuse, testing, long-running jobs; hidden state |
| **Script** (`.py` run top to bottom) | Repeatable pipelines, batch runs | Explaining *why* |
| **Module / package** (`.py` imported) | Functions you reuse and test | Narrative |

The pattern you will use all year: **logic in modules, narrative in notebooks, checks in tests.** `hospitals.py` holds functions; `01-hospitals.ipynb` calls them and explains the result; `tests/` proves the functions do what they claim. This is the same split as firmware (tested library), test procedure (narrative) and test report (result).

### 2.2 Why notebooks lie — and the controls
A notebook is a REPL with memory. Cells can run in any order, and deleted cells leave their variables behind. A large study of public GitHub notebooks (Pimentel et al., MSR 2019) found that most did not re-run cleanly and only a small fraction reproduced their saved results [figure from memory, check the paper if you quote it]; Rule et al. (reading below) give ten rules to prevent this. The five failure modes and their controls:

| Failure | Control |
|---|---|
| Hidden state (cells run out of order) | *Restart kernel & run all* before every commit |
| Data changed underneath you | Keep raw downloads untouched in `data/raw/`, record the download date |
| Environment drift (library versions) | `requirements.txt` with minimum versions; record `python --version` |
| Randomness | Fix seeds (`SEED = 42`) and say so |
| Undocumented cleaning | Every cleaning rule is an assumption in a table, with its effect |

### 2.3 Git as configuration management
Git stores **snapshots** of the whole project, not diffs. A **commit** is a snapshot plus author, time, message and pointer to its parent. A **branch** is a movable pointer to a commit. A **remote** (GitHub) is another copy you push to and pull from. A **tag** is a fixed name for one commit (`v0.1-wk01`).

Map it to what you know:

| Medtech CM concept | Git equivalent |
|---|---|
| Configuration item | A file or folder under version control |
| Baseline | A tag |
| Change record (ECO/ECN) | A commit message + pull request description |
| Design review sign-off | Pull request review (later, in C4) |
| DHF index | The repo's README + `docs/` |

Commit messages matter for the same reason ECO descriptions do: the *why* is the only thing the diff can't tell you. Use the form `area: what changed — why`, e.g. `data: drop 3 OSM duplicates — campus mapped as node+way`.

What **never** goes into Git: secrets (API keys), large binary data you can re-download, and anything from your employer. Use `.gitignore` and a `.env` file that is ignored.

### 2.4 Open data and provenance
OpenStreetMap (OSM) is crowd-mapped, global and licensed under ODbL: you may use it with attribution, and derived databases must stay open. Hospitals are tagged `amenity=hospital`. Data quality varies by country: some hospitals are mapped as a point (node), some as a campus outline (way), some as a multipolygon (relation), and some twice. National datasets are often better (for example health-ministry facility registers or US HIFLD), but formats differ by country. Rule: **use OSM to start, cross-check against one authoritative list, and record both.**

Straight-line (great-circle) distance is the right first number for drones, unlike road distance for vans. It still lies: airspace restrictions, terrain, buildings and wind make real routes longer. Treat it as a lower bound until C2 and E2.

## 3. Worked example on the drone network — 30 min

**Choosing the anchor region.** You will work on this region for a year, so choose it deliberately. Criteria, with weights (edit them, but justify the edit):

| Criterion | Weight | Why it matters later |
|---|---|---|
| Open hospital data quality (OSM completeness vs. an official list) | 3 | Every model starts from site locations |
| Regulator you can read in full (FAA or EASA/national CAA) | 3 | C2 SORA/ConOps, E3 assurance case |
| Realistic distances: 5–40 km between most sites | 2 | Below 5 km a van wins; above ~40 km small multicopters struggle |
| A known real-world operator or trial to compare with | 2 | Validation in E2 |
| Mix of urban and rural | 1 | Makes the tradespace interesting (C1, E2) |
| You know the place | 1 | Faster sanity checks |

**Example scoring** (illustrative — the numbers are judgments, not data):

| Region (example) | Data | Regulator | Distances | Comparator | Mix | Known | Weighted |
|---|---|---|---|---|---|---|---|
| A: a mid-size EU metro + its rural ring | 2 | 3 | 3 | 2 | 3 | 1 | 31 |
| B: a dense capital city | 3 | 3 | 1 | 2 | 1 | 2 | 28 |
| C: a remote mountain region | 1 | 3 | 2 | 1 | 2 | 0 | 21 |

Weighted = Σ weight × score (0–3). A wins, but note the **sensitivity**: if "Distances" had weight 1, A and B tie. That is the first lesson of architecture decisions: show which weight flips the answer.

**First sizing numbers.** Suppose the lab returns 24 hospital sites, median pair distance 18 km, and 61 % of pairs within a 20 km one-way range. That already tells you a single central hub cannot reach every site direct with a small multicopter — so hub-and-spoke vs. mesh (C1 wk 7) is a real decision for this region, not a textbook one.

## 4. Watch / read — 50 min

1. **Software Carpentry — Version Control with Git**, episodes "Automated Version Control" through "Remotes in GitHub" (about 30 min reading, do the commands as you go): https://swcarpentry.github.io/git-novice/ — free, CC-BY. [verified via search 2026-12-05; the canonical site did not load from the authoring machine]
2. **Rule et al. (2019), "Ten simple rules for writing and sharing computational analyses in Jupyter Notebooks"**, *PLOS Computational Biology* — read all ten rules (15 min): https://arxiv.org/abs/1810.08055 (open access).
3. **OpenStreetMap wiki — Overpass API Language Guide**, sections on bounding boxes and `out center` (5 min skim): https://wiki.openstreetmap.org/wiki/Overpass_API/Language_Guide
4. *If Python is new:* **Python for Everybody** (py4e), chapters 1–6, free book and videos: https://www.py4e.com/ · *Optional deeper CS:* **MIT OCW 6.0001** lecture videos (Fall 2016): https://ocw.mit.edu/courses/6-0001-introduction-to-computer-science-and-programming-in-python-fall-2016/pages/lecture-videos/

## 5. Check yourself

1. You re-run a notebook and get a different hospital count than last week. Name three possible causes and the control for each.
<details><summary>Answer</summary>
(a) OSM data changed — control: cache raw download, record date, commit the cache. (b) Hidden state — a cleaning cell was edited but not re-run — control: restart & run all before committing. (c) Library behaviour changed (e.g. pandas dtype handling) — control: pinned versions in requirements.txt. Also acceptable: a changed bounding box or dedupe threshold that wasn't recorded.
</details>

2. Why is "commit early, commit often" good advice, but "commit the data" sometimes bad advice?
<details><summary>Answer</summary>
Small commits make each change reviewable and reversible, like small ECOs. Data is different: large or re-downloadable data bloats the repository forever (Git keeps every version). Commit small, hard-to-reproduce data (the cached Overpass JSON, a few hundred kB); for large data, commit the script and the download date, not the file.
</details>

3. Why is straight-line distance an acceptable first metric for drones but not for ambulances?
<details><summary>Answer</summary>
Drones fly close to the great-circle path, so it is a reasonable lower bound; corrections (airspace, wind, routing) come later. Ambulances follow roads, where network distance can be 1.3–2× straight-line and travel time depends on traffic, so straight-line distance misleads.
</details>

## 6. AI lens — AI as subject and tool

Use an AI assistant this week for two things only: explaining an error message, and drafting the Overpass query. **Verification step:** for any query or code it writes, run it on the fixture first and check the count by hand against the fixture file. In the Overpass case, a common AI mistake is to query only `node["amenity"="hospital"]`, which silently drops every hospital mapped as a campus outline. Compare the counts with and without `way` and `relation`. Log what it wrote and what you checked in `progress/ai-use-log.md`.

## Key terms
notebook, kernel, hidden state, module, unit test, commit, branch, remote, tag, baseline, `.gitignore`, provenance, ODbL, Overpass QL, node / way / relation, great-circle (haversine) distance, sensitivity of a weighted score.
