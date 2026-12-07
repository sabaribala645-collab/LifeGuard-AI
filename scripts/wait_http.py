"""Wait for a locally started service before invoking browser acceptance."""
import sys
import time
from urllib.error import URLError
from urllib.request import urlopen


def wait(url: str, seconds: int) -> None:
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        try:
            with urlopen(url, timeout=3) as response:
                if response.status == 200:
                    return
        except (URLError, TimeoutError):
            pass
        time.sleep(1)
    raise SystemExit(f"Service did not become ready within {seconds} seconds.")


if __name__ == "__main__":
    wait(sys.argv[1], int(sys.argv[2]))
