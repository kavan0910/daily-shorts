#!/bin/bash
# Sets the video maker up on a new Mac with Apple silicon. Safe to run again.
set -e
cd "$(dirname "$0")"
[ "$(uname -sm)" = "Darwin arm64" ] || { echo "This needs a Mac with an Apple chip."; exit 1; }
command -v brew >/dev/null || { echo "First install Homebrew from https://brew.sh, then run this again."; exit 1; }
for p in uv ffmpeg; do command -v $p >/dev/null || brew install $p; done
command -v claude >/dev/null || brew install --cask claude-code
[ -d .venv ] || uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/playwright install chromium
mkdir -p episodes state logs reports
echo
echo "Ready. Run 'claude' once and sign in, then './shorts make' to make the next video (NEXT.md says which)."
echo "It is sent to GitHub by itself. Posting stays on the main Mac."
