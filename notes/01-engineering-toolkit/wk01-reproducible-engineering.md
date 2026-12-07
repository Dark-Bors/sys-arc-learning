---
id: SE-WK01
title: Reproducible engineering analysis (Python, notebooks, Git, tests)
week: 1
module: F0
subject: engineering-toolkit
tags: [reproducibility, git, configuration-management, testing, notebooks]
sources:
  - https://missing.csail.mit.edu/2026/version-control/
  - https://swcarpentry.github.io/git-novice/
  - https://docs.pytest.org/en/stable/getting-started.html
  - https://arxiv.org/abs/1810.08055
updated: 2026-12-07
---
# Week 1 · Reproducible engineering analysis

> An analysis nobody can re-run is an opinion. Put logic in modules, narrative in notebooks, checks in tests, and everything under version control.

## Summary
- **Reproducible** means another person (or you in six months) gets the same numbers from the same inputs with one command.
- **Notebooks hide state**: cells run out of order keep old variables alive. Restart and run all before you trust a result.
- **Git is configuration management**: every commit is a baseline with an author, a date and a reason. Branches are change requests; merges are approved changes.
- **A test is a requirement with its verification attached.** Write the expected value by hand first, then the code.
- **Open data drops things silently**: a query that misses a tag or a filter that removes nulls changes the answer without an error.

## Key models
| Idea | What it means |
|---|---|
| Modules / notebooks / tests | Reusable logic in `.py` files; explanation and plots in notebooks; checks in `tests/` |
| Hidden state | A notebook's memory differs from its visible code |
| Baseline | A named, frozen version (Git commit or tag) that others build on |
| Oracle | The independent source of the expected value in a test |

## Cheat sheet: everyday Git
| Goal | Command |
|---|---|
| Start tracking a folder | `git init` |
| See what changed | `git status`, `git diff` |
| Save a baseline | `git add <files>` then `git commit -m "why"` |
| Work on a change safely | `git switch -c feature/x` |
| Get the team's changes | `git pull` |
| Share yours | `git push -u origin feature/x`, then open a pull request |
| See history | `git log --oneline --graph` |

## Cheat sheet: a trustworthy analysis
- [ ] Inputs are files in the repo (or fetched by a script), never pasted by hand.
- [ ] One command re-runs everything (`python run.py` or "Restart and run all").
- [ ] Each function has at least one test with a hand-computed expected value.
- [ ] Results state their units, data date and assumptions.
- [ ] The commit message says why, not only what.

## Simple example: a home energy bill check
You compute monthly heating cost = kWh × tariff. Test first: 300 kWh × 0.20 per kWh = 60.00, written by hand. Then code `cost(kwh, tariff)`. A later change to tiered tariffs breaks the test, which is the point: the test caught a requirement change.

## Pitfalls
- Trusting a notebook that was never restarted.
- Tests whose expected value was copied from the code's own output (they confirm bugs).
- Committing secrets (API keys) or large raw data instead of a script that fetches it.

## Sources
- MIT Missing Semester, version control: https://missing.csail.mit.edu/2026/version-control/
- Software Carpentry, Git novice lesson: https://swcarpentry.github.io/git-novice/
- pytest, getting started: https://docs.pytest.org/en/stable/getting-started.html
- Rule et al. (2019), Ten simple rules for Jupyter notebooks (arXiv 1810.08055): https://arxiv.org/abs/1810.08055
