#!/usr/bin/env bash
set -euo pipefail
python prepare_assets.py
git diff --exit-code -- public
test -z "$(git ls-files --others --exclude-standard public)"
for file in public/{characters,keepsakes,letters,controls,sw}.js; do node --check "$file"; done
python test_api.py
python -m unittest discover -s tests -p 'test_*.py'
