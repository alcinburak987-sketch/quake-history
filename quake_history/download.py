"""Download one URL, trying again after failures that may pass."""

import time
import urllib.request
from http.client import HTTPException
from urllib.error import HTTPError

ATTEMPTS = 4
TIMEOUT_SECONDS = 60


class DownloadError(Exception):
    """A file could not be downloaded or could not be understood."""


def download(url: str) -> bytes:
    """Return the body of a URL."""
    # Names the program only: no personal data goes to the server.
    request = urllib.request.Request(url, headers={"User-Agent": "quake-history"})
    for attempt in range(1, ATTEMPTS + 1):
        try:
            with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
                return response.read()
        except HTTPError as error:
            # 429 is "too many requests" and 5xx is a server problem. Any other
            # status means the request is wrong, so asking again cannot help.
            temporary = error.code == 429 or error.code >= 500
            problem = error
        # OSError covers network problems and timeouts, HTTPException a cut answer.
        except (OSError, HTTPException) as error:
            temporary = True
            problem = error
        if not temporary or attempt == ATTEMPTS:
            raise DownloadError(f"Could not download {url}: {problem}") from problem
        # Wait longer each time: 5, 10, 15 seconds.
        time.sleep(5 * attempt)
