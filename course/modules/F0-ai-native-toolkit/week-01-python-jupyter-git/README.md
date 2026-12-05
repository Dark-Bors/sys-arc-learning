# Week 01 — Python, Jupyter & Git for engineers
> Module F0 · 10 h · Project task: Create the public repo `drone-network` with the folder structure from CLAUDE.md; first notebook loads open hospital-location data for one region.

## Objectives
1. Explain why a notebook plus version control is the engineer's equivalent of a controlled design record, and where notebooks fail (hidden state, out-of-order execution).
2. Run a reproducible Python environment and a notebook from a clean checkout, on any machine.
3. Load, clean and sanity-check open geodata (OpenStreetMap hospitals) and state every cleaning rule as a written assumption.
4. Choose and record the anchor region for the whole year, with a reasoned justification.

## Sessions
| Session | Hours | File | Deliverable |
|---|---|---|---|
| S1 Lesson A | 2.5 | [s1-lesson.md](s1-lesson.md) | concept notes + region shortlist |
| S2 Lesson B + Lab | 2.5 | [s2-lab.md](s2-lab.md) | `01-hospitals.ipynb` running on real data, tests green |
| S3 Project Studio | 3.5 | [s3-project.md](s3-project.md) | public `drone-network` repo, first tagged commit `v0.1-wk01` |
| S4 Review | 1.5 | [s4-review.md](s4-review.md) | quiz + reflection |

## Before you start
- Install Git, Python 3.11+ (3.12 or 3.13 is fine), and a code editor (VS Code is fine). Check: `git --version`, `python --version`.
- A GitHub account (free). The repo is **public**, so nothing from your employer goes into it, ever.
- Set your start date in `progress/progress.json`.
- If you have never written Python: do py4e chapters 1–6 before S2 (about 4 h extra, outside the 10 h budget). If you have, skip it.

## Files in this week
```
lab/hospitals.py                 # functions you will reuse all year
lab/01-hospitals.ipynb           # the lab notebook (runs offline on a fixture)
lab/00-notebook-template.ipynb   # template for every notebook in drone-network/
lab/tests/                       # pytest tests + synthetic Overpass fixture
lab/requirements.txt
```

## Author notes
- Lab code and tests were run on Python 3.13 / pandas 2.x: 8 tests pass, notebook executes offline. The live Overpass call was **not** run from the authoring environment (no network to Overpass); it is a standard POST, but expect to debug it once.
- /anatomy figure for this module lives at module level (see module README), not in this week.
