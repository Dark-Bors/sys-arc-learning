# S3 · Project Studio — Create the public `drone-network` repo; first notebook loads open hospital data for one region
> 3.5 h · Adds to artifact: *Public repo with notebook template, retrieval assistant, first SimPy model and AI-use log.* (this week: the repo, the template, the first notebook, the AI-use log)

## Brief
Set up the repository you will work in for the next 52 weeks. It is public: it becomes your portfolio, and in T1 it is the open-source release. Treat it like a product baseline. Anyone should be able to clone it, follow the README, and reproduce your hospital notebook on their own machine in under 15 minutes.

You also lock the **anchor region** for the year. Changing it later is possible but costs rework in every module, which is itself a lesson in upstream decisions (C1 wk 7).

## Inputs
- S1: your 3-region shortlist and scoring.
- S2: `hospitals.py`, `tests/`, `01-hospitals.ipynb`, `00-notebook-template.ipynb` (from `course/modules/F0-ai-native-toolkit/week-01-python-jupyter-git/lab/`).
- `drone-network/README.md` already in the course project (folder sketch).

## Steps
1. **Create the repo** on GitHub: name `drone-network`, public, add a README, a Python `.gitignore` and a license. Suggested: **MIT** for code; data you derive from OSM stays under **ODbL** — say so in `data/README.md`. Clone it.
2. **Create the folder structure** (empty folders need a `.gitkeep`):
   ```
   drone-network/
     README.md            # what this is, how to run, licence, data sources
     requirements.txt
     src/dronenet/        # reusable code (hospitals.py goes here as dronenet/hospitals.py)
     tests/               # pytest; fixtures/ inside
     notebooks/           # 00-notebook-template.ipynb, 01-hospitals.ipynb
     data/raw/            # untouched downloads (small ones committed)
     data/README.md       # every dataset: source, licence, download date, size
     sim/                 # week 3
     tools/               # week 2: the regulation assistant
     models/sysml/  models/modelica/
     docs/  docs/figures/
     thesis/
   ```
   Note: the course's `drone-network/README.md` lists `models/sysml/ models/modelica/ sim/ notebooks/ docs/ thesis/`. This plan adds `src/`, `tests/`, `data/` and `tools/` [AUTHOR GUESS — confirm or drop].
3. **Move the lab code in.** `hospitals.py` → `src/dronenet/hospitals.py` (add an empty `src/dronenet/__init__.py`). Update imports in the notebook and tests (`from dronenet import hospitals as h`). Make the tests find the package: simplest is a `pyproject.toml` with a `[tool.pytest.ini_options] pythonpath = ["src"]` section. Run `pytest` until green.
4. **Run the notebook on your region** with `OFFLINE = False`, then commit the cache `data/raw/hospitals_overpass.json` if it is under ~5 MB. Record source, licence (ODbL, "© OpenStreetMap contributors"), query, and download date in `data/README.md`.
5. **Write the repo README**: one-paragraph purpose, the anchor region and why (3–5 lines from your S1 scoring), quick start (the exact commands from S2), folder map, data and licence notes, and a line stating *"No employer information. Simulated data is labelled."*
6. **Start the AI-use log.** Create `docs/ai-use-log.md` in the repo (public version) — or keep it only in the course's `progress/ai-use-log.md` if you prefer it private. Columns: date · tool · task · what AI produced · how verified · what changed. At least one entry from this week.
7. **Record the region** in the course project: `anchor/ANCHOR.md` → *Region:* line, and `progress/progress.json` → `anchor_region`.
8. **Baseline it.** Commit with clear messages, push, then tag: `git tag -a v0.1-wk01 -m "F0 wk01 baseline: repo, template, hospitals notebook"` and `git push --tags`.
9. **Clean-clone test.** In a new folder: clone, create a venv, install, run `pytest`, and *Restart & run all* the notebook. Fix anything that only worked on your machine.

## Output
- Repo: `https://github.com/<you>/drone-network`, tag `v0.1-wk01`.
- Files: `README.md`, `requirements.txt`, `pyproject.toml`, `src/dronenet/hospitals.py`, `tests/test_hospitals.py` (+ fixture), `notebooks/00-notebook-template.ipynb`, `notebooks/01-hospitals.ipynb`, `data/README.md`, `data/raw/hospitals_overpass.json`, AI-use log entry.

## Acceptance criteria
- [ ] Public repo; a clean clone passes `pytest` and runs the notebook top to bottom.
- [ ] README lets a stranger run it in under 15 minutes.
- [ ] Region chosen with a written, weighted justification, including which weight would flip the choice.
- [ ] `data/README.md` has source, licence, query and date for every dataset.
- [ ] Notebook shows raw vs. cleaned counts and an assumptions table; the 10-hospital cross-check is recorded.
- [ ] No secrets, no employer data, no large binaries in history (`git log --stat` to check).
- [ ] At least one AI-use log entry with a verification method.
- [ ] Tag `v0.1-wk01` pushed.

## Common mistakes
- Committing the `.venv/` folder or `.ipynb_checkpoints/` — add both to `.gitignore` before the first commit.
- Bounding box in the wrong order (Overpass: south, west, north, east) → zero results.
- "Cleaning" the raw file by hand. Raw stays raw; cleaning lives in code.
- Choosing the region by familiarity alone. A region with no open data or a 100 km spread will hurt you in C1, C2 and E2.
- A README that says "run the notebook" without the environment steps.

## Mentor prompt
When done, run `/review drone-network/` (or paste the repo URL). The mentor will check the acceptance criteria above and the reasoning behind the region choice.
