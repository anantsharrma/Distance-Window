"""Trusted main only. Never check out PR code or relay user text to GitHub."""
import json
import os
import subprocess
import sys
import tomllib
from pathlib import Path
from urllib.request import Request, urlopen


def query(sql, params=()):
    database = tomllib.loads(Path("wrangler.toml").read_text())["d1_databases"][0]["database_id"]
    account = os.environ["CLOUDFLARE_ACCOUNT_ID"]
    req = Request(f"https://api.cloudflare.com/client/v4/accounts/{account}/d1/database/{database}/query",
        method="POST", data=json.dumps({"sql":sql, "params":list(params)}).encode(),
        headers={"User-Agent":"DistanceWindow-Monitor/1.0", "Authorization":"Bearer "+os.environ["CLOUDFLARE_API_TOKEN"], "Content-Type":"application/json"})
    with urlopen(req, timeout=20) as response:
        data=json.load(response)
    if not data["success"] or not data["result"][0]["success"]:
        raise RuntimeError("Database monitor unavailable")
    return data["result"][0]["results"]


def monitor():
    # Only check for the existence of incidents, never retrieve a report or account.
    if query("""SELECT 1 AS found FROM support_queue
              WHERE created>=unixepoch()-3600 AND kind IN ('graphics','browser','startup','server','socket')
              LIMIT 1"""):
        raise RuntimeError("Runtime incident recorded in the past hour. Review private Worker diagnostics.")
    if query("SELECT 1 AS found FROM support_queue WHERE delivered IS NULL AND attempts>=3 LIMIT 1"):
        raise RuntimeError("Repeated email failure. Check private support delivery settings.")


def queue():
    run = str(int(os.environ["FAILED_RUN"]))
    url = "https://github.com/"+os.environ["GITHUB_REPOSITORY"]+"/actions/runs/"+run
    query("""INSERT OR IGNORE INTO support_queue(id,kind,detail,release)
             VALUES(?,'pipeline',?,'actions')""", ("actions-"+run,url))


def notify():
    # No branch, PR title, customer data, error text or credentials in public issues.
    repo = os.environ["GITHUB_REPOSITORY"]
    run = str(int(os.environ["FAILED_RUN"]))
    title = "Distance Window · "+("production check" if os.environ["CHECK_NAME"]=="Production monitor"
                                  else "release check")+" needs attention"
    def gh(*args, body=None):
        raw = subprocess.check_output(["gh","api",*args],input=json.dumps(body).encode() if body else None)
        return json.loads(raw)
    issues = gh(f"repos/{repo}/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100")
    existing = next((i for i in issues if i["title"]==title and i["user"]["login"]=="github-actions[bot]"),None)
    if os.environ["RESULT"]=="success":
        if existing:
            gh(f"repos/{repo}/issues/{existing['number']}","-X","PATCH","--input","-",body={"state":"closed"})
    elif not existing:
        owner = os.environ["GITHUB_REPOSITORY_OWNER"]
        gh(f"repos/{repo}/issues","-X","POST","--input","-",body={
            "title":title,"assignees":[owner],
            "body":f"@{owner} please [review the failed check](https://github.com/{repo}/actions/runs/{run})."})
    else:
        print("An alert is already open for this check.")


if __name__=="__main__":
    {"monitor":monitor,"queue":queue,"notify":notify}[sys.argv[1]]()
