"""Check the first line of each non-merge commit and the optional PR title."""
import os
import re
import subprocess
import sys


HEADER = re.compile(
    r"(?:feat|fix|perf|refactor|docs|test|ci|build|chore|style|revert)"
    r"(?:\([a-z0-9][a-z0-9._/-]*\))?!?: \S.*"
)


def valid(message):
    lines = message.splitlines()
    return bool(lines and HEADER.fullmatch(lines[0]) and (len(lines) == 1 or not lines[1]))


def main():
    # %B preserves line breaks. %s would fold a missing blank line into the title.
    log = subprocess.check_output([
        "git", "log", "--no-merges", "--no-show-signature", "-z", "--format=%h%x00%B", "HEAD"
    ])
    fields = log.decode("utf-8", errors="replace").split("\0")
    invalid = [sha for sha, message in zip(fields[::2], fields[1::2]) if not valid(message)]
    title = os.environ.get("PR_TITLE")
    if title and not HEADER.fullmatch(title):
        invalid.append("PR title")
    if invalid:
        sys.exit(
            f"Check {', '.join(invalid)}. Use a Conventional Commit title such as "
            "'fix(room): stop duplicate previews' and a blank line before the body. "
            "See CONTRIBUTING.md."
        )


if __name__ == "__main__":
    main()
