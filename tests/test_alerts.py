"""Check the alert flow without sending real notifications."""
import json
import os
import unittest
from unittest.mock import patch
from ops import alerts


class OwnerNotifications(unittest.TestCase):
    @patch.dict(os.environ, GITHUB_REPOSITORY="owner/repo", GITHUB_REPOSITORY_OWNER="owner",
                FAILED_RUN="123", RESULT="failure", CHECK_NAME="Production monitor")
    def test_open_deduplicate_and_close(self):
        with patch.object(alerts.subprocess, "check_output", side_effect=[b"[]",b"{}"]) as gh:
            alerts.notify()
            sent = json.loads(gh.call_args.kwargs["input"])
            self.assertEqual(sent["assignees"], ["owner"])
            self.assertIn("/actions/runs/123", sent["body"])
        issues = json.dumps([{"user":{"login":"github-actions[bot]"},"title":sent["title"],"number":7}])
        with patch.object(alerts.subprocess,"check_output",return_value=issues) as gh:
            alerts.notify()
            self.assertEqual(gh.call_count,1)
            os.environ["RESULT"]="success"
            alerts.notify()
            self.assertEqual(json.loads(gh.call_args.kwargs["input"]),{"state":"closed"})

    def test_recent_incident_and_repeated_mail_error(self):
        for values in [[["found"]], [[],["found"]]]:
            with patch.object(alerts, "query",side_effect=values), self.assertRaises(RuntimeError):
                alerts.monitor()
        with patch.object(alerts, "query",return_value=[]):
            alerts.monitor()
