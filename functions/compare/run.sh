#!/usr/bin/env bash
# Runs the comparison in Google Cloud Shell: bash run.sh <firebase-project-id>
set -euo pipefail
cd "$(dirname "$0")"
export GOOGLE_PROJECT="${1:?Usage: bash run.sh <project-id>}"
[ -f photos.json ] || { echo "photos.json is missing."; exit 1; }
echo "This sends $(ls photos | wc -l) photos to Google and Anthropic. It should cost well under \$1."
read -rp "Go ahead? (y/n) " go; [ "$go" = y ] || exit 0
echo "Getting ready..."
(cd .. && npm install --no-audit --no-fund --loglevel=error)
gcloud services enable vision.googleapis.com --project "$GOOGLE_PROJECT"
# Typed in here, hidden, and forgotten when this finishes. It isn't written anywhere.
read -rsp "Paste your Anthropic API key (it stays hidden), then press Enter: " ANTHROPIC_API_KEY; echo
export ANTHROPIC_API_KEY
GOOGLE_TOKEN="$(gcloud auth print-access-token)"; export GOOGLE_TOKEN
node compare.js | tee results.txt
echo; echo "Done. Copy everything from the first photo down to here and send it to Claude."
