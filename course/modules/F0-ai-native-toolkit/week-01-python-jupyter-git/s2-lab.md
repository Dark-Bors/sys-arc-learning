# S2 · Python, Jupyter & Git for engineers — Lesson B + Lab
> 2.5 h · Tools: Python 3.11+, JupyterLab, pandas, pytest, Git · Deliverable: `01-hospitals.ipynb` running on your region, tests green

## Concept block (45 min)

### Tests are the specification
`hospitals.py` comes with tests. Read them **before** the code: `tests/test_hospitals.py` is the shortest precise statement of what each function must do. For example, `test_clean_drops_missing_geometry_and_merges_duplicate_campus` says, in executable form, "a hospital mapped as both a point and an outline counts once". That is a requirement with a verification method attached — the habit C2 will formalise.

A good unit test for engineering code checks one of:
- **A known value** (1° of latitude ≈ 111.2 km).
- **An invariant** (a distance matrix is symmetric with a zero diagonal).
- **A rule** (rows with no position are dropped).
- **An edge case** (`"beds": "n/a"` becomes missing, not a crash).

### pandas in five ideas
A `DataFrame` is a table with named columns; select columns with `df["name"]`, filter rows with `df[df.beds > 200]`, missing values are `NaN`/`None` (check with `.isna()`), `dropna(subset=[...])` removes rows missing key fields, and `.describe()` is your first sanity check on any numeric column. That's enough for this week; the pandas "10 minutes to pandas" guide (https://pandas.pydata.org/docs/user_guide/10min.html) covers the rest [URL standard, not fetched from authoring machine].

### Haversine
The great-circle distance between two points on a sphere of radius R:

a = sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2), d = 2R · asin(√a)

with φ latitude and λ longitude in radians. Error versus the true ellipsoid is under ~0.5 %, which is far below every other uncertainty in this project.

## Lab goal
Run the provided notebook on the synthetic fixture, then switch it to your own region, get real hospital locations, clean them with written assumptions, and produce a distance matrix and the first network summary.

## Setup (exact commands)
```bash
# in a working folder of your choice
python -m venv .venv
# macOS/Linux:
source .venv/bin/activate
# Windows (PowerShell):
.venv\Scripts\Activate.ps1

pip install -r requirements.txt
python -m pytest -q tests
jupyter lab
```

## Steps

1. **Run the tests.** `python -m pytest -q tests` → expected: `8 passed`.
2. **Run the notebook offline.** Open `01-hospitals.ipynb`, *Kernel → Restart Kernel and Run All Cells*. Expected: `6 elements`, then `6 raw -> 4 sites`, a 4×4 distance matrix and a scatter plot of the four synthetic sites.
3. **Explain the 6 → 4.** Open `tests/fixtures/overpass_sample.json`. Which two elements were dropped, and by which rule (A1 or A2)? Write the answer as a markdown cell. (Expected: `way/6` has no position — A1; `way/2` is the campus outline of `node/1` — A2.)
4. **Find your bounding box.** In https://overpass-turbo.eu/ (or https://www.openstreetmap.org, *Export* → *Manually select a different area*), draw a box around your candidate region. Note south, west, north, east to 3 decimals.
5. **Fetch real data.** Set `OFFLINE = False`, `REGION`, and `BBOX`. Run all. The first run downloads and caches `../data/raw/hospitals_overpass.json`; later runs read the cache. Expected: tens to a few hundred elements for a metro region. If you get `0`, your box is probably in the wrong order (Overpass wants **south, west, north, east**). If you get HTTP 429 or 504, wait a minute: the public server is shared.
6. **Sanity-check against an authoritative list.** Pick 10 hospitals you know or that appear in an official register for your country. How many does OSM have? How many OSM entries are not really acute hospitals (rehab, psychiatric, private clinics)? Record the counts in the notebook.
7. **Adjust the cleaning rules** if needed (e.g. a different dedupe distance, or filtering `healthcare=hospital`). Each change gets a row in the assumptions table *and* a new or changed test.
8. **Set the range assumption.** Keep `RANGE_KM = 20` for now, and write one sentence on why it's a placeholder (you will derive it from vehicle data in C2/E2).
9. **Restart & run all** one more time. Save.

## Starter code → `lab/`
- `hospitals.py` — `BBox`, `build_overpass_query`, `fetch_overpass` (with cache), `parse_overpass`, `clean_hospitals`, `haversine_km`, `distance_matrix`, `network_summary`.
- `tests/test_hospitals.py` — 8 tests on a synthetic fixture (offline).
- `01-hospitals.ipynb` — the lab notebook.
- `00-notebook-template.ipynb` — the header and section structure every notebook in `drone-network/` should use.

## Verify (how to know it worked)
- [ ] `pytest` passes, including any test you added.
- [ ] *Restart & run all* completes with no errors on real data.
- [ ] The notebook states: region, bounding box, download date, raw count, cleaned count, and every cleaning assumption.
- [ ] Your 10-hospital cross-check is recorded with numbers.
- [ ] The distance matrix diagonal is 0 and the largest distance is plausible for your region (check one pair on a map).

## Extend (optional challenge)
- Add `healthcare=laboratory` and blood-bank sites (`healthcare=blood_donation` — check the OSM wiki for the right tag in your country) as a second site type. Labs and blood banks are the real origins of most medical drone flights.
- Plot on a real basemap with `folium` or `geopandas` + `contextily`.
- Write a test that fails if `clean_hospitals` ever returns two sites closer than the dedupe distance.

## AI pair-programming rule
If an AI assistant wrote or changed any code here, log it in `progress/ai-use-log.md`: what you asked, what it produced, how you tested it, and what you changed. Code an AI wrote gets a test **before** you trust its output. One specific check this week: if it changes `build_overpass_query`, the test `test_query_asks_for_all_element_types_and_centres` must still pass.
