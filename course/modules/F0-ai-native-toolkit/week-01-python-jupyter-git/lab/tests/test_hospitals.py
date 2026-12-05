import json
import math
from pathlib import Path

import pandas as pd
import pytest

import hospitals as h

FIX = Path(__file__).parent / "fixtures" / "overpass_sample.json"


@pytest.fixture
def raw():
    return json.loads(FIX.read_text())


def test_bbox_rejects_swapped_coordinates():
    with pytest.raises(ValueError):
        h.BBox(south=51, west=10, north=50, east=11)


def test_query_asks_for_all_element_types_and_centres():
    q = h.build_overpass_query(h.BBox(49.5, 9.5, 50.5, 10.5))
    for kind in ("node", "way", "relation"):
        assert f'{kind}["amenity"="hospital"](49.5,9.5,50.5,10.5)' in q
    assert "out center" in q


def test_parse_takes_centre_for_ways_and_relations(raw):
    df = h.parse_overpass(raw)
    assert len(df) == 6
    b = df.set_index("osm_id").loc["way/3"]
    assert (b.lat, b.lon) == (50.1, 10.2)


def test_parse_turns_bad_bed_counts_into_nan(raw):
    df = h.parse_overpass(raw).set_index("osm_id")
    assert df.loc["node/1", "beds"] == 420
    assert math.isnan(df.loc["relation/4", "beds"])


def test_clean_drops_missing_geometry_and_merges_duplicate_campus(raw):
    df = h.clean_hospitals(h.parse_overpass(raw))
    assert "way/6" not in set(df.osm_id)          # no position
    assert "way/2" not in set(df.osm_id)          # duplicate of node/1, less info
    assert "node/1" in set(df.osm_id)
    assert len(df) == 4


def test_haversine_known_value():
    # One degree of latitude is ~111.2 km anywhere on a spherical Earth.
    assert h.haversine_km(0, 0, 1, 0) == pytest.approx(111.19, abs=0.05)
    assert h.haversine_km(50, 10, 50, 10) == 0


def test_distance_matrix_is_symmetric_with_zero_diagonal(raw):
    dm = h.distance_matrix(h.clean_hospitals(h.parse_overpass(raw)))
    assert (dm.values.diagonal() == 0).all()
    assert (dm.values == dm.values.T).all()


def test_network_summary_counts_pairs(raw):
    dm = h.distance_matrix(h.clean_hospitals(h.parse_overpass(raw)))
    s = h.network_summary(dm, range_km=20)
    assert s["sites"] == 4 and s["pairs"] == 6
    assert 0 <= s["share_within_range"] <= 1
    assert s["max_km"] >= s["median_km"]
