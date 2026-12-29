import pandas as pd
import pytest

from quake_history.clean import clean, round_half_up


def events(*rows):
    return pd.DataFrame(rows, columns=["id", "time", "latitude", "longitude",
                                       "depth", "mag", "type"])


@pytest.mark.parametrize("text, expected", [
    ("4.45", 4.5), ("4.35", 4.4), ("4.44", 4.4), ("6.05", 6.1), ("5", 5.0),
])
def test_rounds_half_up(text, expected):
    assert round_half_up(text) == expected


def test_clean():
    quakes = clean(events(
        ("b", "2001-02-03T04:05:59.999Z", 39.12345, 35.5, -1.2, "4.45", "earthquake"),
        ("a", "1904-08-11T06:06:00.000Z", 37.7, 26.9, None, "6.2", "earthquake"),
        ("b", "2001-02-03T04:05:59.999Z", 39.12345, 35.5, -1.2, "4.45", "earthquake"),
        ("c", "2002-01-01T00:00:00.000Z", 39.0, 35.0, 0.0, "4.6", "quarry blast"),
    ))
    assert list(quakes["time_utc"]) == ["1904-08-11T06:06Z", "2001-02-03T04:05Z"]
    assert list(quakes["mag"]) == [6.2, 4.5]
    assert quakes["lat"].iloc[1] == 39.123
    assert pd.isna(quakes["depth_km"].iloc[0])
    assert quakes["depth_km"].iloc[1] == 0
