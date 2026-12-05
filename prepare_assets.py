"""Copy only the allowlisted frontend assets into the cloud's public directory."""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parent
public=root/'public';public.mkdir(exist_ok=True)
for name in ('index.html','sw.js','icon.svg','icon-192.png','icon-512.png','manifest.webmanifest'):
    shutil.copyfile(root/name,public/name)
print('V1.5 frontend assets prepared.')
