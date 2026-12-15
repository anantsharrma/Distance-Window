"""Production probes are read-only. Never register or write to a live room."""
import argparse
import os
from shutil import which
import hashlib
import json
import re
import time
from pathlib import Path
from urllib.request import Request, urlopen

SITE = "https://distance-window.anantsharrma.workers.dev"


def check(ok, message):
    if not ok:
        raise RuntimeError(message)


def read(site, path):
    req = Request(site + path, headers={"Cache-Control": "no-cache", "User-Agent": "DistanceWindow-Health/1.0 (+https://github.com/anantsharrma/Distance-Window)"})
    with urlopen(req, timeout=15) as response:
        check(response.url == req.full_url, "Unexpected redirect")
        return response.read()


def probe(site, expected=False, browser=False):
    check(json.loads(read(site, "/api/health")).get("ok") is True, "API or database unavailable")
    page = read(site, "/")
    check(b'id="world"' in page and b'data-release="' in page, "Room HTML missing")
    if expected:
        check(page == Path("public/index.html").read_bytes(), "Unexpected release")
    bundles = re.findall(rb'(?:src|href)="(static/[^"]+)"', page)
    check(len(bundles) >= 6, "Missing bundles")
    for raw in bundles:
        path = raw.decode()
        match = re.fullmatch(r"static/[a-z-]+\.([a-f0-9]{20})\.(?:css|js)", path)
        check(match and hashlib.sha256(read(site, "/"+path)).hexdigest()[:20] == match[1],
              "Stale or incomplete static bundle")
    if browser:
        check_browser(site)
    print("Healthy", site, "assets", len(bundles), "browser", browser)


def check_browser(site):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=None if os.getenv("CI") else which("chromium"), args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        p = browser.new_page(service_workers="block", viewport={"width":390, "height":790}, has_touch=True)
        # Allow actual frames to draw. Only allow anonymous session discovery on the live API.
        p.add_init_script("const raf=requestAnimationFrame;let left=2;window.requestAnimationFrame=f=>f.name==='loop'&&--left<0?0:raf.call(window,f)")
        errors = []
        p.on("pageerror", lambda e: errors.append(type(e).__name__))
        def guard(route):
            req = route.request
            if (req.url.startswith(site+"/") and
                    (req.method == "GET" or req.method == "POST" and req.url == site+"/api/session")):
                route.continue_()
            else:
                errors.append("unexpected request")
                route.abort()
        p.route("**/*", guard)
        p.goto(site, timeout=45000)
        p.locator("#homeGuide[open]").wait_for(timeout=30000)
        p.locator("#guideClose").click()
        p.locator("#username").wait_for()
        p.locator("#moreActions").click()
        p.locator("#reportLaunch").click()
        p.locator("#reportDetail").wait_for()
        check(p.evaluate("last > 0 && !document.querySelector('#recoveryDialog').open") and not errors,
              "Browser startup failed")
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--expected", action="store_true")
    parser.add_argument("--browser", action="store_true")
    parser.add_argument("--local", action="store_true")
    args = parser.parse_args()
    for attempt in range(3):
        try:
            probe("http://localhost:18742" if args.local else SITE, args.expected, args.browser)
            break
        except Exception:
            if attempt == 2:
                raise
            print("Probe failed, retrying after propagation")
            time.sleep(12*(attempt+1))
