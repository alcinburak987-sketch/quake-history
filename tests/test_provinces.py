"""Checks the committed province file. It needs no internet and no geopandas."""

import json

import pytest

from quake_history.provinces import NAMES, TARGET, read_capitals

FEATURES = json.loads(TARGET.read_text(encoding="utf-8"))["features"]


def in_ring(lon, lat, ring):
    """Ray casting: a point is inside if a line to the east crosses an odd number of sides."""
    inside = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
        if (y1 > lat) != (y2 > lat) and lon < x1 + (lat - y1) * (x2 - x1) / (y2 - y1):
            inside = not inside
    return inside


def test_81_provinces_with_unique_turkish_names():
    names = [f["properties"]["name"] for f in FEATURES]
    assert len(names) == len(set(names)) == 81
    assert set(NAMES.values()) <= set(names)
    assert not set(NAMES) & set(names)


@pytest.mark.parametrize("feature", FEATURES, ids=lambda f: f["properties"]["name"])
def test_centre_is_inside_its_province(feature):
    geometry = feature["geometry"]
    polygons = geometry["coordinates"]
    if geometry["type"] == "Polygon":
        polygons = [polygons]
    lon, lat = feature["properties"]["lon"], feature["properties"]["lat"]
    # The first ring of a polygon is its outline; any others are holes.
    assert any(in_ring(lon, lat, rings[0]) and not any(in_ring(lon, lat, hole) for hole in rings[1:])
               for rings in polygons)


def test_reads_only_province_capitals():
    def line(name, code):
        return f"1\t{name}\t{name}\t\t36.2\t36.1\tP\t{code}\tTR"

    text = "\n".join([line("Antakya", "PPLA"), line("Ankara", "PPLC"), line("Town", "PPLA2")])
    assert read_capitals(text) == [("Antakya", 36.2, 36.1), ("Ankara", 36.2, 36.1)]
