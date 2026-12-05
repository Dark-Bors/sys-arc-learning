# Systems Architecture & Engineering — Personal Program

A 52-week, 520-hour, master's-level program in systems architecture, systems engineering and R&D management, structured after MIT SDM, with AI in every module. Anchor system: **a medical-supply delivery drone network**. Mentor: **Claude**.

## Start here
1. Install: Git, Python 3.11+, Jupyter, Claude Code. (OpenModelica and a SysML v2 environment get installed in their modules.)
2. Open this folder in Claude Code. It reads `CLAUDE.md` automatically.
3. Set your start date in `progress/progress.json`.
4. Run `/build-module F0` to generate the first module.
5. Each study day run `/next` — it tells you which session is next and opens it.

## Weekly loop
```
/next              → what to do now
(study the session)
/log 2.5 S1 "notes" → log time + reflection
/quiz              → end-of-week quiz (S4)
/review <file>     → mentor review of your artifact
/build-week <NN>   → generate the following week (or /build-module ahead of time)
```

## Build strategy
Generate **one module ahead** of where you are, not the whole year at once — content stays current and you can adjust based on what you learn. First generation order: F0 → C1 → C2 …

## What's where
- `course/syllabus.json` — the whole program, machine-readable
- `anchor/ANCHOR.md` — the drone network brief
- `mentor/MENTOR.md` — how Claude mentors and grades
- `templates/` — session formats
- `reference/` — the HTML handbook & tracker designed for this program (open `reference/Systems Architecture Program v3.dc.html` in a browser)

## Modules
- **F0** AI-Native Engineering Toolkit — wk 1–3 (30 h)
- **C1** Core I — System Architecture & Managing Complexity — wk 4–10 (70 h)
- **C2** Core II — Systems Engineering — wk 11–16 (60 h)
- **C3** Core III — Project & Program Management — wk 17–20 (40 h)
- **C4** Core Studio — Team Design Sprint — wk 21–22 (20 h)
- **E1** Model-Based Engineering with SysML v2 & AI — wk 23–26 (40 h)
- **M1** Technology Roadmapping & Strategy — wk 27–29 (30 h)
- **E2** Modeling, Optimization & Design Flexibility — wk 30–33 (40 h)
- **M2** R&D Economics & Analytics — wk 34–36 (30 h)
- **E3** AI-Enabled Systems, Safety & Assurance — wk 37–40 (40 h)
- **M3** Enterprise Architecture & Leading Innovation — wk 41–43 (30 h)
- **T1** Thesis: Article, Release & Defense — wk 44–52 (90 h)
