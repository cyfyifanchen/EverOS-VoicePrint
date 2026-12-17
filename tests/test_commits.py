import unittest
from unittest.mock import patch

from scripts import check_commits


class CommitTests(unittest.TestCase):
    def test_headers_and_bodies(self):
        for message in ("docs: update setup", "feat(room)!: rename the endpoint",
                        "fix!: change the default\n\nBREAKING CHANGE: migrate settings"):
            self.assertTrue(check_commits.valid(message), message)
        for message in ("", "Initial commit", "Merge a change", "unknown: test", "feat(): test",
                        "fix:no space", "fix:  ", "fix: title\nmissing blank line"):
            self.assertFalse(check_commits.valid(message), message)

    @patch("subprocess.check_output", return_value=b"abc\0fix: resolve issue\n\0def\0oops\n\0")
    @patch.dict("os.environ", PR_TITLE="Invalid title")
    def test_reports_both_a_prior_commit_and_the_pr_title(self, log):
        with self.assertRaisesRegex(SystemExit, "def, PR title"):
            check_commits.main()
