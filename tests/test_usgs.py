"""The download is faked: no test uses the internet."""

from datetime import datetime, timezone

import pytest

from quake_history import usgs
from quake_history.download import DownloadError

NOW = datetime(2026, 12, 29, 17, 0, tzinfo=timezone.utc)
HEADER = "time,latitude,longitude,depth,mag,id,type\n"
ROW = "2020-01-01T00:00:00Z,39,35,10,4.45,a,earthquake\n"


def answer_with(monkeypatch, text, count="1"):
    """Fake both addresses: count answers with a number, query with a table."""
    urls = []

    def fake_download(url):
        urls.append(url)
        return (count if "/count?" in url else text).encode()

    monkeypatch.setattr(usgs, "download", fake_download)
    return urls


def test_slices_cover_1900_to_now_without_gaps():
    slices = usgs.time_slices(NOW)
    assert slices[0][0] == "1900-01-01"
    assert slices[-1] == ("2020-01-01", "2026-12-29T17:00:00")
    assert all(end == next_start for (_, end), (next_start, _) in zip(slices, slices[1:]))


def test_counts_and_asks_every_slice_and_keeps_mag_as_text(monkeypatch):
    urls = answer_with(monkeypatch, HEADER + ROW)
    events = usgs.fetch_catalogue(NOW)
    assert len(urls) == 2 * len(usgs.time_slices(NOW))
    assert len(events) == len(usgs.time_slices(NOW))
    count_url, query_url = urls[:2]
    # The count comes first and both ask for the same events.
    assert "/count?format=text&" in count_url and "/query?format=csv&" in query_url
    assert count_url.split("&", 1)[1] == query_url.split("&", 1)[1]
    assert "minmagnitude=4.0" in query_url
    assert events["mag"].iloc[0] == "4.45"


def fetch():
    return usgs.fetch_slice("2020-01-01", "2030-01-01")


def test_missing_rows_fail(monkeypatch):
    answer_with(monkeypatch, HEADER + ROW, count="2")
    with pytest.raises(DownloadError, match="only 1 of 2"):
        fetch()


def test_an_event_added_after_the_count_is_accepted(monkeypatch):
    answer_with(monkeypatch, HEADER + ROW * 2, count="1")
    assert len(fetch()) == 2


def test_a_slice_over_the_limit_fails(monkeypatch):
    urls = answer_with(monkeypatch, HEADER, count="20001")
    with pytest.raises(DownloadError, match="limit"):
        fetch()
    assert len(urls) == 1


def test_an_unreadable_count_fails(monkeypatch):
    answer_with(monkeypatch, HEADER + ROW, count="<html>")
    with pytest.raises(DownloadError, match="Unreadable count"):
        fetch()


def test_an_unreadable_answer_fails(monkeypatch):
    answer_with(monkeypatch, "<html>Service unavailable</html>")
    with pytest.raises(DownloadError, match="Unreadable answer"):
        fetch()
