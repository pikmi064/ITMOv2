"""Run the practice 4 API with an isolated temporary SQLite database."""

import sys
from pathlib import Path
from tempfile import TemporaryDirectory

TRACKER = Path(__file__).resolve().parents[1] / "practice_04" / "project"
sys.path.insert(0, str(TRACKER))

import server as tracker


def main():
    with TemporaryDirectory(prefix="practice08-") as directory:
        tracker.DATABASE = Path(directory) / "tasks.sqlite3"
        tracker.main()


if __name__ == "__main__":
    main()
