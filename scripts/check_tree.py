"""Check the staged snapshot, or every commit since a pull request's base."""
import subprocess
import sys


def git(*args):
    return subprocess.check_output(["git", *args])


base = sys.argv[1] if len(sys.argv) > 1 else ""
trees = git("rev-list", f"{base}..HEAD").splitlines() if base else [git("write-tree").strip()]
paths, blocked = set(), set()
for tree in trees:
    for row in git("ls-tree", "-rlz", tree.decode()).split(b"\0"):
        if not row:
            continue
        meta, path = row.split(b"\t", 1)
        _, kind, _, size = meta.split()
        paths.add(path)
        if kind == b"blob" and int(size) > 1024 * 1024:
            blocked.add(path)

# Reuse the project's ignore rules, including for force-added and non-ASCII paths.
result = subprocess.run(
    ["git", "-c", "core.ignorecase=true", "-c", "core.excludesFile=",
     "check-ignore", "--no-index", "-z", "--stdin"],
    input=b"".join(path + b"\0" for path in paths), stdout=subprocess.PIPE,
)
if result.returncode not in (0, 1):
    result.check_returncode()
blocked.update(filter(None, result.stdout.split(b"\0")))
if blocked:
    for path in sorted(blocked):
        print(repr(path.decode(errors="replace")))
    sys.exit("Keep ignored files and files over 1 MiB out of Git. Attach demo media on GitHub.")
