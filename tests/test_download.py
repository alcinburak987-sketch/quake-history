"""urlopen and sleep are replaced, so these tests use no internet and do not wait."""

import io
from urllib.error import HTTPError, URLError

import pytest

from quake_history import download as module


def fake_urlopen(monkeypatch, outcomes):
    """Answer each call with the next outcome. Return the list of pauses."""
    pauses = []

    def urlopen(request, timeout):
        assert request.get_header("User-agent") == "quake-history"
        assert timeout > 0
        outcome = outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return io.BytesIO(outcome)

    monkeypatch.setattr("urllib.request.urlopen", urlopen)
    monkeypatch.setattr("time.sleep", pauses.append)
    return pauses


def status(code):
    return HTTPError("url", code, "status", {}, None)


def test_tries_again_after_temporary_failures(monkeypatch):
    pauses = fake_urlopen(monkeypatch, [URLError("offline"), status(503), status(429), b"ok"])
    assert module.download("https://example.test") == b"ok"
    assert pauses == [5, 10, 15]


def test_gives_up_after_the_last_attempt(monkeypatch):
    pauses = fake_urlopen(monkeypatch, [TimeoutError()] * module.ATTEMPTS)
    with pytest.raises(module.DownloadError):
        module.download("https://example.test")
    assert len(pauses) == module.ATTEMPTS - 1


def test_a_wrong_request_is_not_repeated(monkeypatch):
    pauses = fake_urlopen(monkeypatch, [status(400)])
    with pytest.raises(module.DownloadError):
        module.download("https://example.test")
    assert pauses == []
