"""Build site/content/catalog.json from course/syllabus.json + site/content/pages.json.

pages.json lists the interactive pages that exist: {"<CODE>": {"<week>": [page, ...]}}.
Run from the repo root: python tools/build_catalog.py
"""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
syl = json.loads((root / "course/syllabus.json").read_text(encoding="utf-8"))
pages = json.loads((root / "site/content/pages.json").read_text(encoding="utf-8"))
prog = json.loads((root / "progress/progress.json").read_text(encoding="utf-8"))

mods = []
for m in syl["modules"]:
    weeks = []
    for w in m["weeks"]:
        ps = pages.get(m["code"], {}).get(str(w["week"]), [])
        for p in ps:
            assert (root / "site" / p["src"]).exists(), f"missing {p['src']}"
        weeks.append({"week": w["week"], "topic": w["topic"], "task": w["project_task"], "pages": ps})
    mods.append({k: m.get(k) for k in ("code", "track", "title", "goal", "hours", "ai_lens", "artifact", "week_start", "week_end")} | {"weeks": weeks})

start = prog.get("start_date") or ""
cat = {"program": syl["program"], "start_date": start if start[:2] == "20" else "", "modules": mods}
(root / "site/content/catalog.json").write_text(json.dumps(cat, ensure_ascii=False, indent=1), encoding="utf-8")
print("catalog:", sum(len(w["pages"]) for m in mods for w in m["weeks"]), "pages")
