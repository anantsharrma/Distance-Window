"""Copy only the allowlisted frontend assets into the cloud's public directory."""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parent
public=root/'public';public.mkdir(exist_ok=True)
for name in ('index.html','sw.js','icon.svg','icon-192.png','icon-512.png','manifest.webmanifest'):
    shutil.copyfile(root/name,public/name)
print('V1.5 frontend assets prepared.')

# Pin the shipped inline script so separately injected scripts cannot execute.
import base64
import hashlib
import re
html = (public / 'index.html').read_text()
scripts = re.findall(r'<script>(.*?)</script>', html, re.S)
assert len(scripts) == 1
digest = base64.b64encode(hashlib.sha256(scripts[0].encode()).digest()).decode()
policy = (
    f"default-src 'none'; script-src 'sha256-{digest}'; style-src 'unsafe-inline'; "
    "img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; "
    "frame-ancestors 'none'; form-action 'none'; base-uri 'none'"
)
headers = public / '_headers'
lines = [line for line in headers.read_text().splitlines() if 'Content-Security-Policy:' not in line]
headers.write_text('\n'.join([*lines, '  Content-Security-Policy: ' + policy]) + '\n')
