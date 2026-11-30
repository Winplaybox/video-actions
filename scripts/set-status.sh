#!/usr/bin/env bash
# set-status.sh <owner/repo> <sha> <pending|success|failure|error> <description>
set -euo pipefail
url="${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}"
curl -fsS -X POST \
  -H "Authorization: Bearer ${WINPLAYBOX_PRIVATE_TOKEN}" -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$1/statuses/$2" \
  -d "$(jq -n --arg s "$3" --arg d "$4" --arg u "$url" '{state:$s, description:$d, target_url:$u, context:"video-actions/check"}')" >/dev/null
