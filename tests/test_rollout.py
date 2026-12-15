import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4
from ops import rollout


class SafeRollback(unittest.TestCase):
    def test_deployment_guard(self):
        old, new, other = (str(uuid4()) for _ in range(3))
        with tempfile.TemporaryDirectory() as d, patch.object(rollout, "RECEIPT", Path(d)/"deployment"), \
                patch.object(rollout,"current",side_effect=[old,other,new,old]), \
                patch.object(rollout.subprocess,"run") as run:
            with self.assertRaises(RuntimeError):
                rollout.rollback()
            run.return_value.stdout = f"Current Version ID: {new}"
            rollout.deploy()
            with self.assertRaises(RuntimeError):
                rollout.rollback()
            self.assertEqual(run.call_count,1)
            rollout.rollback()
            self.assertIn(old,run.call_args.args[0])
            self.assertEqual(run.call_count,2)

    def test_split_traffic(self):
        data = json.dumps({"versions":[{"percentage":50},{"percentage":50}]})
        with patch.object(rollout.subprocess,"check_output",return_value=data),self.assertRaises(RuntimeError):
            rollout.current()
