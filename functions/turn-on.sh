#!/usr/bin/env bash
# Starts the server that names artworks. Run it in Google Cloud Shell: bash turn-on.sh <firebase-project-id>
# It doesn't change the app: naming stays off until NAME_ARTWORKS is switched on in src/config.ts.
set -euo pipefail
cd "$(dirname "$0")/.."
PROJECT="${1:?Usage: bash turn-on.sh <project-id>}"
[[ $PROJECT =~ ^[a-z][a-z0-9-]+$ ]] || { echo "That project name doesn't look right: $PROJECT"; exit 1; }
API="${ANTHROPIC_BASE_URL:-https://api.anthropic.com}"
firebase() { npx -y firebase-tools@latest "$@" --project "$PROJECT"; }

echo "1 of 4  Getting ready (a minute or two)..."
(cd functions && npm ci --no-audit --no-fund --loglevel=error)

echo "2 of 4  Checking your Firebase sign-in..."
if ! firebase functions:list >/dev/null 2>&1; then
  npx -y firebase-tools@latest login --no-localhost
fi

echo "3 of 4  Your Claude key"
# Typed in here, hidden. It goes to Anthropic to check it, and to Firebase to store it. It isn't written to a file.
while true; do
  read -rsp "Paste your Claude key (nothing will show), then press Enter: " KEY; echo
  if [[ $KEY != sk-ant-* ]]; then echo "No key received. Copy it again and try once more."; continue; fi
  STATUS="$(printf 'header = "x-api-key: %s"\n' "$KEY" | curl -sS -o /dev/null -w '%{http_code}' -K - -H 'anthropic-version: 2023-06-01' "$API/v1/models?limit=1")" || STATUS=none
  case "$STATUS" in
    200) echo "The key works."; break ;;
    401|403) echo "Claude didn't accept that key. Copy it again and try once more." ;;
    *) echo "Couldn't check the key (answer: $STATUS). Try again in a minute." ;;
  esac
done
printf %s "$KEY" | firebase functions:secrets:set ANTHROPIC_API_KEY --data-file -
unset KEY

echo "4 of 4  Starting the server (a few minutes)..."
echo "If it asks how many days to keep container images, press Enter. If it asks to delete anything, answer N."
firebase deploy --only functions:nameArtwork,firestore:indexes
echo; echo "Done. The server is running. Naming is still off in the app until it's switched on there."
