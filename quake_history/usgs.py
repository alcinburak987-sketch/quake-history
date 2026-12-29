"""Download the earthquake catalogue of the U.S. Geological Survey."""

import io
from datetime import datetime
from urllib.parse import urlencode

import pandas as pd

from quake_history.download import DownloadError, download

API_URL = "https://earthquake.usgs.gov/fdsnws/event/1"
# The service never returns more events than this in one answer.
LIMIT = 20_000
FIRST_YEAR = 1900
MIN_MAGNITUDE = 4.0
MIN_LATITUDE, MAX_LATITUDE = 35, 43
MIN_LONGITUDE, MAX_LONGITUDE = 25, 46
COLUMNS = ["id", "time", "latitude", "longitude", "depth", "mag", "type"]


def time_slices(now: datetime) -> list[tuple[str, str]]:
    """Return (start, end) pairs of ten years each, from 1900 up to now."""
    starts = [f"{year}-01-01" for year in range(FIRST_YEAR, now.year + 1, 10)]
    # Each slice ends where the next one starts, so there is no gap. An event
    # exactly on the border would come twice; cleaning removes it.
    ends = starts[1:] + [now.strftime("%Y-%m-%dT%H:%M:%S")]
    return list(zip(starts, ends))


def fetch_slice(start: str, end: str) -> pd.DataFrame:
    """Return the events of one time slice, none missing."""
    query = urlencode({
        "starttime": start, "endtime": end, "minmagnitude": MIN_MAGNITUDE,
        "minlatitude": MIN_LATITUDE, "maxlatitude": MAX_LATITUDE,
        "minlongitude": MIN_LONGITUDE, "maxlongitude": MAX_LONGITUDE,
    })
    # Asked before the events: one that USGS adds in between then only makes the
    # answer longer than the count, which is fine.
    counted = download(f"{API_URL}/count?format=text&{query}")
    try:
        count = int(counted)
    except ValueError as error:
        raise DownloadError(f"Unreadable count for {start} to {end}: {error}") from error
    if count > LIMIT:
        raise DownloadError(f"{start} to {end} has {count} events, over the limit of {LIMIT}.")
    body = download(f"{API_URL}/query?format=csv&{query}")
    try:
        # mag stays text so that it can be rounded as a decimal number.
        events = pd.read_csv(io.BytesIO(body), dtype={"mag": str, "id": str})[COLUMNS]
    except (ValueError, KeyError) as error:
        raise DownloadError(f"Unreadable answer for {start} to {end}: {error}") from error
    # A shorter answer was cut off, and events would be lost silently.
    if len(events) < count:
        raise DownloadError(f"{start} to {end}: only {len(events)} of {count} events arrived.")
    return events


def fetch_catalogue(now: datetime) -> pd.DataFrame:
    """Return all events from 1900 to now, as downloaded."""
    return pd.concat([fetch_slice(*times) for times in time_slices(now)], ignore_index=True)
