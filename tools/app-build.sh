#!/usr/bin/env bash
# Builds the web part of the Android app and copies it into the Capacitor project (android/).
# The values are public: API host of the pilot, passkey RP ID and update manifest of the latest release.
set -euo pipefail
export VITE_NATIVE=1
export VITE_API_BASE="${BALILLA_API_BASE:-https://bou5p2d.pages.dev/v1}"
export VITE_RP_ID="${BALILLA_RP_ID:-bou5p2d.pages.dev}"
export VITE_PUBLIC_ORIGIN="${BALILLA_PUBLIC_ORIGIN:-https://matiz311.github.io/FrontEndBalilla}"
export VITE_UPDATE_URL="${BALILLA_UPDATE_URL:-https://github.com/matiz311/FrontEndBalilla/releases/latest/download/update.json}"
if [ -z "${BALILLA_BUILD_ID:-}" ]; then
  version="$(node -p "require('./package.json').version")"
  export BALILLA_BUILD_ID="${version}+app.${GITHUB_RUN_NUMBER:-0}.${GITHUB_RUN_ATTEMPT:-0}.$(git rev-parse --short=12 HEAD)"
fi
# Packs are published on their own (ADR 0022), not inside the APK.
export VITE_PACKS_URL="${BALILLA_PACKS_URL:-https://raw.githubusercontent.com/matiz311/FrontEndBalilla/packs}"
npm run build
rm -rf dist/packs
if grep -rl 'balilla-synthetic-mock' dist; then echo 'Mock nel build'; exit 1; fi
npx cap sync android
