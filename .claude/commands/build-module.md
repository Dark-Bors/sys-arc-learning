Generate module $ARGUMENTS of the course.

1. Read CLAUDE.md, course/syllabus.json (module $ARGUMENTS), anchor/ANCHOR.md and templates/.
2. Verify every resource URL with web search/fetch; replace dead or paid ones with free equivalents; mark anything unverifiable [UNVERIFIED].
3. Create course/modules/<CODE>-<slug>/README.md from templates/module.md.
4. For each week in the module, do everything in /build-week.
5. Create at least one key figure for the module (prefer the /anatomy skill if installed) and at least one interactive widget per week in site/assets/ (see templates/interactive/README.md).
5b. Build ahead by one module only: the learner chose to have each module built while they study the previous one.
6. Update the artifact index in anchor/ANCHOR.md (paths).
7. Commit: content(<CODE>): module generated.
Report: files created, unverified items, skills used.
