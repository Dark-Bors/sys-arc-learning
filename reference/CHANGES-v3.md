# Handbook v3: what changed and why

New file: `Systems Architecture Program v3.dc.html` (with copies of `support.js` and `image-slot.js` beside it so it opens on its own).
The original `reference/Systems Architecture Program v2.dc.html` in the zip is untouched.

The root cause: the v2 handbook was written for an earlier version of the plan (a medtech anchor chosen in week 1, with an "At work" step per module). `syllabus.json` 2.0 and `CLAUDE.md` moved to a fixed drone-network anchor, personal time only, and no employer data. The handbook never caught up, so nearly all of its module data disagreed with the syllabus.

## 1. Employer references removed (the CLAUDE.md conflict)

| Where | v2 | v3 |
|---|---|---|
| Each module, handbook and tracker | "At work:" step (12, several naming internal workflows such as WAT, the current product, bench data, your manager) | "Stretch:" goal from `syllabus.json` (publishable, public data) |
| How it works | "Apply it the same month … At work step on PillCam / Colon Genius" | "Public work only": personal time, public or labelled simulated data, no employer data |
| Anchor section | Warning to check Medtronic's IP policy; endoscope card "without overlapping PillCam IP" | Removed with the anchor picker (see 2) |
| Week tasks | e.g. "Turn one Excel analysis from work", "your team's integration process", "DRM or test dataset", "your R&D organization" | Week tasks from `syllabus.json`, all on the drone network |
| Thesis ideas | Capsule-reading STPA, capsule-critical tech, next-gen ingestible device, "builds on your WAT work" | The six `thesis_ideas` from `syllabus.json` |
| Thesis intro | "researched with a mentor at your workplace" | "advised by Claude as mentor" |
| Roadmap / After week 52 | "promotion case built from evidence at work", "Twelve work applications" | Portfolio of twelve public artifacts, paper and defense |
| Hero image hint | "a capsule prototype, or the team at a review" | Drone, hub or your own sketch |
| Tracker note hint | "What will I apply at work?" | "What will I do differently next week?" |
| Certification card | "if an employer asks for them" | dropped that clause |

## 2. Other mismatches with the syllabus, fixed

- **Module data now generated from `syllabus.json`**: titles (C2 is "Core II — Systems Engineering", E3 is "AI-Enabled Systems, Safety & Assurance"), goals, all 52 week topics and tasks, resources, AI lens and artifact text.
- **Anchor**: v2 offered six anchors and said "choose in week 1". v3 shows the one fixed anchor and its six elements from `ANCHOR.md`, and says to choose the *region* in week 1.
- **Tracker**: the anchor dropdown is now an "Anchor region" text field (matches `anchor_region` in `progress.json`).
- **Weekly rhythm**: v2 said 4 h read / 5 h build / 1 h reflection. v3 shows the syllabus sessions S1 2.5 h, S2 2.5 h, S3 3.5 h, S4 1.5 h.
- **Readings**: v2 listed mostly paid books; v3 lists the free online resources from the syllabus (CLAUDE.md: online and free first).
- **Mentor review**: v2 asked for "an outside reader" on C1, E1, T1. v3 says a full written mentor review in `mentor/reviews/` is required, as the syllabus and CLAUDE.md say; an outside human reader is optional.
- **C4 studio**: v2 described a real team of colleagues or peers. v3 follows the syllabus: Claude plays a 4-person team and you facilitate a sprint on night-time blood delivery in winter.
- **AI as a subsystem**: v2 said "inside medical devices … FDA". v3 says "inside the drone network … EASA guidance".
- **Thesis deliverables**: v2 listed "Full MBSE model" (that is E1). v3 lists the T1 artifact: paper, open-source release, portfolio page, recorded defense (Claude as committee via /defend).
- **Tracker storage key** bumped from `sa12-tracker-v2` to `sa12-tracker-v3`, because the reading lists changed and saved reading statuses are stored by position. Any ticks saved in the old file stay with the old file.

## 3. Left as is, for you to decide

- **M.Sc. card** still mentions your JHU courses and a possible move to the Greater Toronto Area with employer-funded options. That is personal planning, not employer data, so I kept it.
- **"By age 36"** roadmap card kept; it is not in the syllabus but does not conflict.
- **Resources have no URLs**, in the syllabus or the handbook, though CLAUDE.md requires a working URL for each. Four are still marked "verify" (ESD.34, the edX roadmapping course, The Analytics Edge, ESD.38J). Best fixed when each module is built.
- `README.md` still points to the v2 file name.
