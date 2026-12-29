from datetime import datetime, timezone

import pandas as pd
import pytest

from quake_history import check as module

NOW = datetime(2026, 12, 29, 17, 0, tzinfo=timezone.utc)


def good():
    """A small table that passes when the minimums are made small."""
    return pd.DataFrame([
        ("1904-08-11T06:06Z", 37.7, 26.9, 6.2, 15),
        ("1999-11-12T16:57Z", 40.758, 31.161, 7.2, 10),
        ("2023-02-06T01:17Z", 37.226, 37.014, 7.8, 10),
        ("2026-12-28T11:26Z", 35.469, 26.602, 5.0, None),
    ], columns=["time_utc", "lat", "lon", "mag", "depth_km"])


@pytest.fixture(autouse=True)
def small_minimums(monkeypatch):
    monkeypatch.setattr(module, "MIN_TOTAL", 4)
    monkeypatch.setattr(module, "MIN_PER_DECADE", {1900: 1, 1990: 1, 2020: 2})


def test_good_data_passes():
    module.check(good(), NOW)


def changed(row, column, value):
    quakes = good()
    quakes.loc[row, column] = value
    return quakes


@pytest.mark.parametrize("quakes, message", [
    (good().drop(index=3), "Only 3 events"),
    (changed(1, "time_utc", "2005-01-01T00:00Z"), "in the 1990s"),
    (changed(0, "mag", None), "no time, place or magnitude"),
    (changed(0, "lat", None), "no time, place or magnitude"),
    (changed(0, "time_utc", "1905-01-01T00:00Z"), "first event"),
    (changed(3, "time_utc", "2026-11-01T00:00Z"), "older than 30 days"),
    (changed(0, "lat", 43.001), "outside"),
    (changed(0, "lon", 24.9), "outside"),
    (changed(1, "mag", 7.1), "1999-11-12"),
    (changed(2, "time_utc", "2023-02-07T01:17Z"), "2023-02-06"),
])
def test_bad_data_is_refused(quakes, message):
    with pytest.raises(module.DataError, match=message):
        module.check(quakes, NOW)
