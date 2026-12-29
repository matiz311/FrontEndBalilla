#!/usr/bin/env bash
# Automatic publication (VERSIONING_POLICY.md), run by .github/workflows/publish.yml on the release/app branch.
# 1. Publishes once each historical version of release/history.json from its commit, never as the latest release.
# 2. Publishes the version of package.json from this commit as the latest release, unless it already exists.
# A published version is never overwritten. Needs GH_TOKEN, BALILLA_KEYSTORE and BALILLA_KEYSTORE_PASSWORD.
set -euo pipefail
repo="$GITHUB_REPOSITORY"
root="$GITHUB_WORKSPACE"
run_url="${GITHUB_SERVER_URL}/${repo}/actions/runs/${GITHUB_RUN_ID}"
expected_key="$(node -p "require('$root/public/.well-known/assetlinks.json')[0].target.sha256_cert_fingerprints[0].replace(/:/g,'').toLowerCase()")"
apksigner="$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)apksigner"
export JAVA_HOME="$JAVA_HOME_21_X64"

exists() { gh release view "v$1" --repo "$repo" >/dev/null 2>&1; }

publish() {
  local v="$1" kind="$2" commit="$3" latest="$4"
  local work="$RUNNER_TEMP/src-$v" out="$RUNNER_TEMP/out-$v"
  echo "::group::v$v ($kind) da ${commit::12}"
  rm -rf "$work" "$out"; mkdir -p "$out"
  git -C "$root" worktree add --detach "$work" "$commit"
  (
    cd "$work"
    [ "$(node -p "require('./package.json').version")" = "$v" ] || { echo "package.json di ${commit::12} non è $v"; exit 1; }
    npm ci --no-audit --no-fund
    npm run typecheck
    npm test
    if [ "$kind" = web ]; then
      BALILLA_BUILD_ID="$v+release.${GITHUB_RUN_NUMBER}.${commit::12}" npm run build
      tar -czf "$out/frontend-balilla-$v.tar.gz" dist functions
      cp dist/version.json "$out/BUILD_INFO.json"
      (cd "$out" && sha256sum "frontend-balilla-$v.tar.gz" BUILD_INFO.json > SHA256SUMS.txt)
    else
      BALILLA_BUILD_ID="$v+app.${GITHUB_RUN_NUMBER}.${commit::12}" tools/app-build.sh
      if [ -n "${GOOGLE_SERVICES_JSON:-}" ]; then printf '%s' "$GOOGLE_SERVICES_JSON" > android/app/google-services.json; fi
      (cd android && "$root/tools/gradle-retry.sh" --no-daemon assembleRelease)
      local apk=android/app/build/outputs/apk/release/app-release.apk
      "$apksigner" verify --print-certs "$apk" | tee "$out/certs.txt"
      grep -qi "SHA-256 digest: $expected_key" "$out/certs.txt" || { echo 'APK firmato con una chiave diversa da assetlinks.json'; exit 1; }
      rm "$out/certs.txt"
      cp "$apk" "$out/balilla-$v.apk"
      cp dist/version.json "$out/BUILD_INFO.json"
      node "$root/tools/app-update-json.mjs" "$out/balilla-$v.apk" \
        "https://github.com/$repo/releases/download/v$v/balilla-$v.apk" dist/version.json > "$out/update.json"
      (cd "$out" && sha256sum "balilla-$v.apk" update.json BUILD_INFO.json > SHA256SUMS.txt)
    fi
  )
  node "$root/tools/release-notes.mjs" "$v" "$kind" "$commit" "$run_url" "$out/SHA256SUMS.txt" > "$RUNNER_TEMP/notes-$v.md"
  cat "$RUNNER_TEMP/notes-$v.md"
  gh release create "v$v" --repo "$repo" --target "$commit" --title "Balilla v$v" \
    --notes-file "$RUNNER_TEMP/notes-$v.md" --latest="$latest" "$out"/*
  git -C "$root" worktree remove --force "$work"
  echo "::endgroup::"
}

while read -r v kind commit; do
  if exists "$v"; then echo "v$v già pubblicata"; else publish "$v" "$kind" "$commit" false; fi
done < <(node -e "for (const r of require('$root/release/history.json').releases) console.log(r.version, r.kind, r.commit)")

current="$(node -p "require('$root/package.json').version")"
if exists "$current"; then
  echo "v$current già pubblicata: solo build, nessuna nuova release. Aumentare la versione per pubblicare."
  exit 0
fi
publish "$current" app "$GITHUB_SHA" true
