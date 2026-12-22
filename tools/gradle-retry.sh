#!/usr/bin/env bash
# Runs ./gradlew in the current folder and tries again, twice at most, only when a repository refuses or drops a
# download (Maven Central answers 429 to busy GitHub runners). A compile or signing error fails at once.
set -uo pipefail
log="$(mktemp)"; trap 'rm -f "$log"' EXIT
for wait in ${GRADLE_RETRY_WAITS:-45 120} end; do
  ./gradlew "$@" 2>&1 | tee "$log"
  status=${PIPESTATUS[0]}
  [ "$status" -eq 0 ] && exit 0
  [ "$wait" = end ] && exit "$status"
  grep -qE 'Received status code (429|5[0-9][0-9])|Connection reset|Read timed out|Connect timed out' "$log" || exit "$status"
  echo "Repository Maven non disponibile: nuovo tentativo tra ${wait} s."
  sleep "$wait"
done
