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

# Serve stable, integrity-pinned bundles while keeping the authored features separate.
bundles = {
    "keepsakes.js": ["room/packages.js", "room/living-plans.js", "room/living-architecture.js", "room/living.js", "room/kitchen.js", "room/home-views.js", "room/home-layout.js", "room/stairs.js", "room/travel.js", "room/attic.js", "room/attic-sky.js", "room/attic-canvas.js", "room/attic-effects.js", "room/keepsakes.js", "room/furnishings.js", "room/workstations.js", "room/gym.js", "room/interior.js", "room/decorations.js", "room/lighting.js"],
    "characters.js": ['characters/tailoring.js', 'characters/shapes.js', 'characters/face.js', 'characters/portraits.js', 'characters/moments.js', 'characters/activities.js', 'characters/motion.js', 'characters/styling.js', 'characters/performance.js', 'characters/models.js', 'characters/editor.js'],
    "controls.js": ["interface/email.js", "interface/accounts.js", "interface/sync.js", "interface/notifications.js", "interface/light-switches.js", "interface/activity-menu.js", "interface/walking.js", "interface/controls.js",
                    "tutorial/chapters.js", "tutorial/illustrations.js", "tutorial/guide.js"],
    "letters.js": ["letters/placement.js", "letters/letters.js"],
}
(public / "icons").mkdir(exist_ok=True)
for icon in (root / "icons").glob("*.png"):
    copyfile(icon, public / "icons" / icon.name)
for name in ("favicon.ico", "sw.js", "window-180.png", "icon.svg", "icon-192.png", "icon-512.png", "manifest.webmanifest"):
    copyfile(root / name, public / name)


def signature(data):
    return "sha256-" + base64.b64encode(hashlib.sha256(data).digest()).decode()


def publish(name, data):
    source = Path(name)
    (public / name).write_bytes(data)
    target = static / f"{source.stem}.{hashlib.sha256(data).hexdigest()[:20]}{source.suffix}"
    target.write_bytes(data)
    return target.relative_to(public).as_posix()


html = (root / "index.html").read_text()
# Keep recovery usable even if an external JS bundle is missing.
recovery = (root / "frontend/interface/recovery.js").read_text()
html = html.replace('<script src="frontend/interface/recovery.js"></script>', f"<script>{recovery}</script>")
hashes = [signature(script.encode()) for script in re.findall(r"<script>(.*?)</script>", html, re.S)]
assert len(hashes) == 2
for name, paths in bundles.items():
    data = b"\n".join((root / "frontend" / path).read_bytes() for path in paths)
    url = publish(name, data)
    integrity = signature(data)
    hashes.append(integrity)
    tags = "\n".join(f'<script src="frontend/{path}"></script>' for path in paths)
    assert html.count(tags) == 1, f"Missing source tags for {name}"
    html = html.replace(tags, f'<script src="{url}" integrity="{integrity}"></script>')

for stylesheet in ("frontend/letters/letter-style.css", "frontend/interface/controls.css"):
    styles = (root / stylesheet).read_bytes()
    if stylesheet.endswith("/controls.css"):
        html = html.replace('<link rel="stylesheet" href="frontend/tutorial/guide.css">', '')
        styles += b"\n" + (root / "frontend/tutorial/guide.css").read_bytes()
    url = publish(Path(stylesheet).name, styles)
    html = html.replace(f'href="{stylesheet}"', f'href="{url}"')
# Stable across identical builds, including the separate production CI build.
# The next visit after a code update gets a fresh tour without a version request.
release = hashlib.sha256(html.encode())
for source in [root / "sw.js", root / "manifest.webmanifest", root / "schema.sql",
               *sorted((root / "database").glob("*.sql")), *sorted((root / "src").rglob("*.py"))]:
    release.update(source.read_bytes())
html = html.replace('data-release="source"', f'data-release="{release.hexdigest()[:20]}"')
# Keep previous immutable URLs available to installed apps across a deployment.
(public / "index.html").write_text(html)
config = {"cloud": True, "build": BUILD, "backend": "FastAPI", "sync": "room-events"}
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
    "/manifest.webmanifest\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n"
    "/runtime-config.json\n  Cache-Control: public, max-age=300\n"
)
print("Frontend assets prepared.")
