"""Gate the recovered backend and reconciliation harness in existing CI."""
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class RecoveredBackendTest(unittest.TestCase):
    def test_harness_and_wsgi_contracts(self):
        subprocess.run(
            [sys.executable, str(ROOT / "tools/canonical_reconcile.py"),
             "--self-test", "--backend-check"],
            cwd=ROOT, check=True, timeout=60,
        )


if __name__ == "__main__":
    unittest.main()
