"""The download is faked: no test uses the internet."""

import json
from datetime import datetime, timezone

import pandas as pd
import pytest

from quake_history import check, update
from quake_history.download import DownloadError

NOW = datetime(2026, 12, 29, 17, 0, tzinfo=timezone.utc)
DOWNLOADED = pd.DataFrame([
    ("a", "1904-08-11T06:06:00Z", 37.7, 26.9, 15.0, "6.2", "earthquake"),
    ("b", "1999-11-12T16:57:19Z", 40.758, 31.161, 10.0, "7.2", "earthquake"),
    ("c", "2023-02-06T01:17:34Z", 37.226, 37.014, 10.0, "7.8", "earthquake"),
    ("d", "2026-12-28T11:26:32Z", 35.469, 26.602, None, "5", "earthquake"),
], columns=["id", "time", "latitude", "longitude", "depth", "mag", "type"])


@pytest.fixture(autouse=True)
def small_minimums(monkeypatch):
    monkeypatch.setattr(check, "MIN_TOTAL", 4)
    monkeypatch.setattr(check, "MIN_PER_DECADE", {})


def test_writes_the_file_of_the_data_format(tmp_path):
    assert update.main([str(tmp_path)], lambda now: DOWNLOADED, NOW) == 0
    content = json.loads((tmp_path / "quakes.json").read_text(encoding="utf-8"))
    assert content["source"] == "U.S. Geological Survey"
    assert content["generated_at"] == "2026-12-29T17:00:00Z"
    assert content["min_magnitude"] == 4.0
    assert content["columns"] == ["time_utc", "lat", "lon", "mag", "depth_km"]
    assert content["rows"][0] == ["1904-08-11T06:06Z", 37.7, 26.9, 6.2, 15]
    assert content["rows"][3] == ["2026-12-28T11:26Z", 35.469, 26.602, 5.0, None]
    assert [file.name for file in tmp_path.iterdir()] == ["quakes.json"]


def offline(now):
    raise DownloadError("offline")


@pytest.mark.parametrize("fetch", [
    pytest.param(offline, id="download fails"),
    pytest.param(lambda now: DOWNLOADED.head(2), id="data incomplete"),
    pytest.param(lambda now: DOWNLOADED.assign(time="yesterday"), id="unreadable time"),
    pytest.param(lambda now: DOWNLOADED.assign(mag="strong"), id="unreadable magnitude"),
])
def test_a_failure_keeps_the_old_file(tmp_path, capsys, fetch):
    (tmp_path / "quakes.json").write_text("old", encoding="utf-8")
    assert update.main([str(tmp_path)], fetch, NOW) == 1
    assert (tmp_path / "quakes.json").read_text(encoding="utf-8") == "old"
    assert "Nothing was written" in capsys.readouterr().err


def test_too_many_arguments():
    assert update.main(["a", "b"]) == 2
