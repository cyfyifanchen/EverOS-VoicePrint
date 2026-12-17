"""Exercise startup safeguards without installing packages or downloading models."""
from contextlib import ExitStack
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

import bootstrap


class BootstrapTests(unittest.TestCase):
    def setUp(self):
        stack = ExitStack()
        self.addCleanup(stack.close)
        self.root = Path(stack.enter_context(tempfile.TemporaryDirectory()))
        (self.root / ".venv").mkdir()
        stack.enter_context(patch.object(bootstrap, "ROOT", self.root))
        stack.enter_context(patch.object(sys, "prefix", str(self.root / ".venv")))

    @patch.object(sys, "argv", ["bootstrap.py", "--create-venv"])
    @patch("bootstrap.subprocess.run")
    def test_reject_incompatible_python_before_creating_venv(self, run):
        for version, bits in (((3, 9), 64), ((3, 14), 64), ((3, 11), 32)):
            with self.subTest(version=version, bits=bits), patch.multiple(
                sys, version_info=version, maxsize=2 ** (bits - 1) - 1
            ):
                with self.assertRaisesRegex(SystemExit, "64-bit Python 3.11"):
                    bootstrap.main()
        run.assert_not_called()

    @patch("bootstrap.subprocess.run")
    @patch("bootstrap.find_spec", return_value=True)
    def test_warm_launch_and_cache_recovery(self, module, run):
        (self.root / "requirements.txt").write_text("example")
        bootstrap.install_packages()
        run.reset_mock()
        bootstrap.install_packages()
        run.assert_not_called()
        module.side_effect = lambda name: name != "dotenv"
        bootstrap.install_packages()
        self.assertIn("check", run.call_args.args[0])
        run.reset_mock()
        module.side_effect = None
        (self.root / ".venv/.deps_installed").write_bytes(b"\xff")
        bootstrap.install_packages()
        self.assertIn("check", run.call_args.args[0])

    @patch.dict(os.environ, {}, clear=True)
    @patch("bootstrap.shutil.which", return_value=None)
    @patch("bootstrap.install_packages")
    def test_missing_git_only_matters_when_fetching(self, install, which):
        with self.assertRaisesRegex(SystemExit, "Install Git"):
            bootstrap.main()
        install.assert_not_called()
        config = self.root / ".env"
        config.write_text("SPEAKER_REPO=local-source")
        local = self.root / "local-source/speakerlab/models/campplus/DTDNN.py"
        local.parent.mkdir(parents=True)
        local.touch()
        which.reset_mock()
        bootstrap.main()
        which.assert_not_called()
        self.assertEqual(config.read_text(), "SPEAKER_REPO=local-source")
