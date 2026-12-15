#!/usr/bin/env bash
set -euo pipefail
source_dir=$(mktemp -d)
trap 'rm -rf "$source_dir"' EXIT
git clone --depth 1 https://github.com/enkidudev/security-writeups.git "$source_dir"
mkdir -p src/content/writeups
rsync -a --no-links --delete --exclude=.git --exclude=.github "$source_dir/" src/content/writeups/
python3 scripts/prepare-manual.py
npm run check
npm run build
python3 scripts/check-site.py
