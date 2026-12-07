"""Build the public Cloudflare assets and pin the scripts allowed by CSP."""
import base64
import hashlib
import json
import re
from pathlib import Path
from shutil import copyfile

from src.distance_window.config import BUILD

root = Path(__file__).resolve().parent
public = root / "public"
static = public / "static"
static.mkdir(parents=True, exist_ok=True)

# Keep the unversioned URLs available to older installed clients.
scripts = ("keepsakes.js", "letters.js")
stylesheet = "letter-style.css"
for name in (*scripts, stylesheet, "sw.js", "icon.svg", "icon-192.png",
             "icon-512.png", "manifest.webmanifest"):
    copyfile(root / name, public / name)


def signature(data):
    return "sha256-" + base64.b64encode(hashlib.sha256(data).digest()).decode()


html = (root / "index.html").read_text()
inline, = re.findall(r"<script>(.*?)</script>", html, re.S)
hashes = [signature(inline.encode())]
current = set()
for name in (*scripts, stylesheet):
    source = root / name
    data = source.read_bytes()
    target = static / f"{source.stem}.{hashlib.sha256(data).hexdigest()[:20]}{source.suffix}"
    target.write_bytes(data)
    current.add(target)
    url = target.relative_to(public).as_posix()
    if name in scripts:
        integrity = signature(data)
        hashes.append(integrity)
        html = html.replace(f'<script src="{name}">', f'<script src="{url}" integrity="{integrity}">')
    else:
        html = html.replace(f'href="{name}"', f'href="{url}"')
for path in static.iterdir():
    if path not in current and re.fullmatch(r'(keepsakes|letters|letter-style)\.[0-9a-f]{20}\.(js|css)', path.name):
        path.unlink()

(public / "index.html").write_text(html)
config = {"cloud": True, "build": BUILD, "backend": "FastAPI", "sync": "polling"}
(public / "runtime-config.json").write_text(json.dumps(config) + "\n")

sources = " ".join("'" + h + "'" for h in hashes)
policy = (
    f"default-src 'none'; script-src {sources}; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; "
    "frame-ancestors 'none'; form-action 'none'; base-uri 'none'"
)
(public / "_headers").write_text(
    "/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n"
    "  X-Frame-Options: DENY\n  Content-Security-Policy: " + policy +
    "\n/static/*\n  Cache-Control: public, max-age=31536000, immutable\n"
    "/runtime-config.json\n  Cache-Control: public, max-age=300\n"
)
print("Frontend assets prepared.")
