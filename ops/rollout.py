"""Only revert a version we just released. Never restore D1 or overwrite a newer release."""
import json
import os
import re
import subprocess
import sys
import uuid
from pathlib import Path

DEPLOY = ["uv", "run", "--locked", "pywrangler", "deploy"]
WRANGLER = ["npx", "--yes", "wrangler@4.171.0"]
RECEIPT = Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "distance-release.json"


def current():
    result = subprocess.check_output([*WRANGLER, "deployments", "status", "--json"], text=True)
    versions = json.loads(result)["versions"]
    if len(versions) != 1 or versions[0]["percentage"] != 100:
        raise RuntimeError("Split traffic requires a manual release")
    return str(uuid.UUID(versions[0]["version_id"]))


def deploy():
    old = current()
    print("Previous Worker", old, flush=True)
    result = subprocess.run(DEPLOY, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    print(result.stdout)
    text = re.sub(r"\x1b\[[0-9;]*m", "", result.stdout)
    ids = re.findall(r"Current Version ID:\s*([0-9a-f-]{36})", text, flags=re.I)
    if len(ids) != 1:
        raise RuntimeError("Could not establish deployed version. Inspect Cloudflare before rollback")
    new = str(uuid.UUID(ids[0]))
    if old == new:
        raise RuntimeError("Worker did not change")
    RECEIPT.write_text(json.dumps([old,new]))
    result.check_returncode()


def rollback():
    if not RECEIPT.exists():
        raise RuntimeError("No confirmed release to revert. Check Cloudflare deployments")
    old, new = json.loads(RECEIPT.read_text())
    if current() != new:
        raise RuntimeError("Traffic changed since deployment. Refusing to revert")
    subprocess.run([*WRANGLER, "rollback", old, "--yes", "--message",
                    "Production verification failed for " + new], check=True)
    if current() != old:
        raise RuntimeError("Rollback could not be verified")
    print("Restored Worker", old, "Database remains unchanged")


if __name__ == "__main__":
    {"deploy":deploy, "rollback":rollback}[sys.argv[1]]()
