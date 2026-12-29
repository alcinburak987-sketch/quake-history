"""Command: python -m quake_history.update [FOLDER]

Downloads the whole catalogue and writes quakes.json (see docs/data-format.md).
"""

import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from quake_history.check import DataError, check
from quake_history.clean import COLUMNS, clean
from quake_history.download import DownloadError
from quake_history.usgs import MIN_MAGNITUDE, fetch_catalogue

DEFAULT_FOLDER = Path(__file__).resolve().parent.parent / "web" / "public" / "data"


def write(quakes: pd.DataFrame, folder: Path, now: datetime) -> Path:
    """Write quakes.json in one step: readers see the old file or the new one."""
    content = {
        "source": "U.S. Geological Survey",
        "generated_at": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "min_magnitude": MIN_MAGNITUDE,
        "columns": COLUMNS,
        # JSON has no <NA>, so an unknown depth becomes null.
        "rows": quakes[COLUMNS].astype(object).where(quakes.notna(), None).values.tolist(),
    }
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / "quakes.json"
    temporary = folder / "quakes.json.tmp"
    # allow_nan=False: "NaN" is not valid JSON and the browser could not read it.
    temporary.write_text(json.dumps(content, separators=(",", ":"), allow_nan=False),
                         encoding="utf-8")
    os.replace(temporary, target)
    return target


def main(arguments: list[str], fetch=fetch_catalogue, now: datetime | None = None) -> int:
    if len(arguments) > 1:
        print("Usage: python -m quake_history.update [FOLDER]", file=sys.stderr)
        return 2
    folder = Path(arguments[0]) if arguments else DEFAULT_FOLDER
    now = now or datetime.now(timezone.utc)
    try:
        quakes = clean(fetch(now))
        check(quakes, now)
    # ValueError and ArithmeticError: a time or number that cannot be read.
    except (DownloadError, DataError, ValueError, ArithmeticError) as error:
        print(f"{error}\nNothing was written.", file=sys.stderr)
        return 1
    target = write(quakes, folder, now)
    print(f"Wrote {len(quakes)} earthquakes to {target}.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
