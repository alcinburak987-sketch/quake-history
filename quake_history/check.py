"""Refuse a download that must not replace a good site."""

from datetime import datetime, timedelta

import pandas as pd

from quake_history.clean import TIME_FORMAT
from quake_history.usgs import MAX_LATITUDE, MAX_LONGITUDE, MIN_LATITUDE, MIN_LONGITUDE

# About three quarters of what the catalogue held on 29 December 2026. A second
# guard: it only catches a large loss, such as an empty or mostly empty decade.
# Cut-off answers are found in usgs.py, by comparing with the count of USGS.
MIN_TOTAL = 5_600
MIN_PER_DECADE = {
    1900: 10, 1910: 29, 1920: 55, 1930: 80, 1940: 78, 1950: 70, 1960: 80,
    1970: 400, 1980: 600, 1990: 800, 2000: 800, 2010: 950, 2020: 1600,
}
FIRST_YEAR = "1904"
MAX_AGE = timedelta(days=30)
# (day, magnitude) of the 1999 Düzce and 2023 Kahramanmaraş earthquakes.
KNOWN_EVENTS = [("1999-11-12", 7.2), ("2023-02-06", 7.8)]


class DataError(Exception):
    """The downloaded data is incomplete or wrong."""


def check(quakes: pd.DataFrame, now: datetime) -> None:
    """Raise DataError with the first problem found."""
    if len(quakes) < MIN_TOTAL:
        raise DataError(f"Only {len(quakes)} events, expected at least {MIN_TOTAL}.")
    # depth_km is not listed: the data format allows an unknown depth.
    if quakes[["time_utc", "lat", "lon", "mag"]].isna().any().any():
        raise DataError("Some events have no time, place or magnitude.")
    # "1987-05-01..." -> 1980
    counts = (quakes["time_utc"].str[:3] + "0").astype(int).value_counts()
    for decade, minimum in MIN_PER_DECADE.items():
        if counts.get(decade, 0) < minimum:
            raise DataError(f"Only {counts.get(decade, 0)} events in the {decade}s, "
                            f"expected at least {minimum}.")
    # The times have one fixed form, so alphabetical order is also time order.
    first, latest = quakes["time_utc"].min(), quakes["time_utc"].max()
    if first[:4] != FIRST_YEAR:
        raise DataError(f"The first event is {first}, expected one in {FIRST_YEAR}.")
    if latest < (now - MAX_AGE).strftime(TIME_FORMAT):
        raise DataError(f"The latest event is {latest}, older than {MAX_AGE.days} days.")
    inside = (quakes["lat"].between(MIN_LATITUDE, MAX_LATITUDE)
              & quakes["lon"].between(MIN_LONGITUDE, MAX_LONGITUDE))
    if not inside.all():
        raise DataError(f"{(~inside).sum()} events are outside the area.")
    for day, magnitude in KNOWN_EVENTS:
        if not (quakes["time_utc"].str.startswith(day) & (quakes["mag"] == magnitude)).any():
            raise DataError(f"The M{magnitude} earthquake of {day} is missing.")
