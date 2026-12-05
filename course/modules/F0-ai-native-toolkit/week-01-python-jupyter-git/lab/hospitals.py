"""Load and clean hospital locations for one region from OpenStreetMap.

F0 week 1 lab. Pure functions are tested in tests/test_hospitals.py.
Only `fetch_overpass` touches the network; everything else works offline.
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path

import pandas as pd

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
EARTH_RADIUS_KM = 6371.0088  # IUGG mean Earth radius


@dataclass(frozen=True)
class BBox:
    """Bounding box in decimal degrees (south, west, north, east) - Overpass order."""

    south: float
    west: float
    north: float
    east: float

    def __post_init__(self) -> None:
        if not (-90 <= self.south < self.north <= 90):
            raise ValueError(f"bad latitudes: south={self.south}, north={self.north}")
        if not (-180 <= self.west < self.east <= 180):
            raise ValueError(f"bad longitudes: west={self.west}, east={self.east}")

    def as_overpass(self) -> str:
        return f"{self.south},{self.west},{self.north},{self.east}"


def build_overpass_query(bbox: BBox, timeout_s: int = 60) -> str:
    """Overpass QL query for every hospital mapped as node, way or relation.

    `out center` gives ways/relations (hospital campuses drawn as areas)
    a single centre coordinate, so every row ends up as one point.
    """
    b = bbox.as_overpass()
    return (
        f"[out:json][timeout:{timeout_s}];\n"
        "(\n"
        f'  node["amenity"="hospital"]({b});\n'
        f'  way["amenity"="hospital"]({b});\n'
        f'  relation["amenity"="hospital"]({b});\n'
        ");\n"
        "out center tags;"
    )


def fetch_overpass(query: str, cache_path: Path, refresh: bool = False) -> dict:
    """Run the query once and cache the raw JSON, so the notebook is reproducible.

    Commit the cache file (it is small) and record the download date in
    data/README.md: OSM changes daily.
    """
    cache_path = Path(cache_path)
    if cache_path.exists() and not refresh:
        return json.loads(cache_path.read_text(encoding="utf-8"))
    import requests  # imported here so offline tests don't need it

    resp = requests.post(OVERPASS_URL, data={"data": query}, timeout=120,
                         headers={"User-Agent": "drone-network-coursework/0.1"})
    resp.raise_for_status()
    data = resp.json()
    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(data, indent=1), encoding="utf-8")
    return data


def parse_overpass(data: dict) -> pd.DataFrame:
    """Turn Overpass JSON into one row per element with lat/lon and key tags."""
    rows = []
    for el in data.get("elements", []):
        if el.get("type") == "node":
            lat, lon = el.get("lat"), el.get("lon")
        else:
            centre = el.get("center") or {}
            lat, lon = centre.get("lat"), centre.get("lon")
        tags = el.get("tags", {})
        rows.append(
            {
                "osm_id": f'{el.get("type")}/{el.get("id")}',
                "name": tags.get("name"),
                "lat": lat,
                "lon": lon,
                "emergency": tags.get("emergency"),
                "beds": pd.to_numeric(tags.get("beds"), errors="coerce"),
                "healthcare": tags.get("healthcare"),
            }
        )
    return pd.DataFrame(rows, columns=["osm_id", "name", "lat", "lon", "emergency", "beds", "healthcare"])


def clean_hospitals(df: pd.DataFrame, dedupe_km: float = 0.2) -> pd.DataFrame:
    """Drop rows with no position, then merge near-duplicates.

    OSM often maps one hospital twice (a node for the entrance and a way for
    the campus). Points closer than `dedupe_km` with the same name, or with no
    name, are treated as one site. The row with more information is kept.
    Every decision here is an assumption: write it down in the notebook.
    """
    df = df.dropna(subset=["lat", "lon"]).copy()
    df["info"] = df[["name", "emergency", "beds"]].notna().sum(axis=1)
    df = df.sort_values(["info", "osm_id"], ascending=[False, True]).reset_index(drop=True)
    keep: list[int] = []
    for i, row in df.iterrows():
        dup = False
        for j in keep:
            other = df.loc[j]
            same_name = row["name"] is None or other["name"] is None or row["name"] == other["name"]
            if same_name and haversine_km(row.lat, row.lon, other.lat, other.lon) < dedupe_km:
                dup = True
                break
        if not dup:
            keep.append(i)
    return df.loc[keep].drop(columns="info").sort_values("osm_id").reset_index(drop=True)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance in km. Good to ~0.5 % - fine for network sizing."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(a))


def distance_matrix(df: pd.DataFrame, label: str = "osm_id") -> pd.DataFrame:
    """Square, symmetric matrix of straight-line distances (km) between all sites."""
    ids = df[label].tolist()
    pts = list(zip(df.lat, df.lon))
    data = [[haversine_km(a[0], a[1], b[0], b[1]) for b in pts] for a in pts]
    return pd.DataFrame(data, index=ids, columns=ids)


def network_summary(dm: pd.DataFrame, range_km: float) -> dict:
    """First sizing numbers: how spread out is the region, and how many links
    could a drone with a given one-way range fly direct?"""
    n = len(dm)
    if n < 2:
        raise ValueError("need at least two sites")
    upper = [dm.iat[i, j] for i in range(n) for j in range(i + 1, n)]
    in_range = sum(d <= range_km for d in upper)
    nearest = [min(dm.iat[i, j] for j in range(n) if j != i) for i in range(n)]
    return {
        "sites": n,
        "pairs": len(upper),
        "max_km": max(upper),
        "median_km": float(pd.Series(upper).median()),
        "mean_nearest_neighbour_km": sum(nearest) / n,
        "pairs_within_range": in_range,
        "share_within_range": in_range / len(upper),
    }
