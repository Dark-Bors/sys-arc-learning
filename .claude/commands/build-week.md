Generate week $ARGUMENTS (week number 1–52).

1. Find the week in course/syllabus.json and its module. Read templates/interactive/README.md and look at F0 (site/content/f0/) as the reference.
2. Create course/modules/<CODE>-<slug>/week-<NN>-<slug>/ with README.md, s1-lesson.md, s2-lab.md, lab/ (runnable notebook + tests where relevant), s3-project.md, s4-review.md, figures/ — following templates/. This is the source of record.
3. Build the interactive pages in site/content/<code>/ from templates/interactive/: S1 and S2 lessons (with at least one new interactive figure, runnable Python, self-checks, AI lens prompts, and a LinkedIn/article post idea after every section), S3 as an assignment with hidden hints, rubric and a JS checker, S4 as an exam (mixed item types, every item skill-tagged). Add a crisis drill where the module has an operational or safety angle.
4. Build on previous weeks' artifacts; reference them by path.
5. Include the module's AI lens in S1 and a verification step for any AI use.
6. Verify every URL and fact by web search; compute every number in code; mark anything unverifiable [UNVERIFIED].
7. Run the lab code, register the pages in site/content/pages.json (with `question`, `done` per section and `optional` for missions, see templates/interactive/README.md), run python3 tools/build_catalog.py, and smoke-test every new page in a browser (no console errors, runners run, widgets respond, checker accepts a good submission).
8. Publish the changed site files to the course artifact; commit: content(<CODE> wk<NN>): <topic>. Ask the learner before pushing.
