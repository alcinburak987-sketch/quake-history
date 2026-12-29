"""Turn the downloaded table into the columns of quakes.json."""

from decimal import ROUND_HALF_UP, Decimal

import pandas as pd

COLUMNS = ["time_utc", "lat", "lon", "mag", "depth_km"]
TIME_FORMAT = "%Y-%m-%dT%H:%MZ"


def round_half_up(text: str, step: str = "0.1") -> float:
    """Round a number written as text: "4.45" gives 4.5."""
    # round(4.45, 1) gives 4.5 or 4.4 depending on how the binary float nearest
    # to the number happens to fall. Decimal works with the written digits.
    return float(Decimal(text).quantize(Decimal(step), ROUND_HALF_UP))


def clean(events: pd.DataFrame) -> pd.DataFrame:
    """Keep real earthquakes, once each, sorted by time."""
    events = events[events["type"] == "earthquake"].drop_duplicates(subset="id")
    times = pd.to_datetime(events["time"], utc=True, format="ISO8601")
    # A negative depth means above sea level. Missing depths stay missing.
    depth = events["depth"].clip(lower=0)
    quakes = pd.DataFrame({
        "time_utc": times.dt.strftime(TIME_FORMAT),
        "lat": events["latitude"].round(3),
        "lon": events["longitude"].round(3),
        "mag": events["mag"].map(round_half_up, na_action="ignore").astype(float),
        # "Int64" (capital I) is a whole number column that may have holes.
        "depth_km": depth.map(lambda km: round_half_up(str(km), "1"), na_action="ignore")
                         .astype("Int64"),
    })
    return quakes.drop_duplicates().sort_values("time_utc", ignore_index=True)
