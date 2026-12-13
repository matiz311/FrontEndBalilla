#!/usr/bin/env bash
# Checks after the deploy of the pilot gateway (FrontEndBalilla #25): only the API, assetlinks.json and the service
# worker that removes the old web app answer; everything else redirects to the project website. Read-only.
#   tools/verify-gateway.sh https://<progetto>.pages.dev [build id]
set -uo pipefail
base="${1:-}" build="${2:-}"
[[ "$base" =~ ^https?://[^/]+$ ]] || { echo "Uso: $0 https://<progetto>.pages.dev [build id]" >&2; exit 2; }
site='https://matiz311.github.io/FrontEndBalilla/'
failures=0
ok() { printf '  ✅ %s\n' "$1"; }
ko() { printf '  ❌ %s\n' "$1"; failures=$((failures + 1)); }
status() { curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$@" 2>/dev/null || echo 000; }
location() { curl -sS -o /dev/null -w '%{redirect_url}' --max-time 20 "$1" 2>/dev/null; }

echo "Gateway del pilota: $base"
for path in / /index.html /version.json /assets/x.js /profilo; do
  [ "$(location "$base$path")" = "$site" ] && ok "$path → sito del progetto" || ko "$path non rimanda al sito del progetto"
done
for page in invito dispositivo condiviso classifica; do
  [ "$(location "$base/$page")" = "$site$page/" ] && ok "/$page → $page/" || ko "/$page non rimanda alla pagina $page/"
done
[ "$(status "$base/.well-known/assetlinks.json")" = 200 ] && ok 'assetlinks.json 200' || ko 'assetlinks.json non raggiungibile'
curl -sS --max-time 20 "$base/.well-known/assetlinks.json" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{const v=JSON.parse(d);process.exit(v.some(s=>s.relation.includes('delegate_permission/common.get_login_creds'))?0:1)})" \
  && ok 'assetlinks.json con get_login_creds' || ko 'assetlinks.json senza get_login_creds'
if [ -n "$build" ]; then
  curl -sS --max-time 20 "$base/.well-known/balilla-gateway.json" | grep -q "\"$build\"" && ok "build $build" || ko "build diversa da $build"
fi
curl -sS --max-time 20 "$base/sw.js" | grep -q 'unregister' && ok 'sw.js rimuove la vecchia app web' || ko 'sw.js non è quello del gateway'
[ "$(status "$base/v1/public/board")" = 200 ] && ok '/v1/public/board 200' || ko '/v1/public/board non risponde'
[ "$(status -X POST -H 'Content-Type: application/json' --data '{}' "$base/v1/auth/login/options")" = 200 ] && ok 'API: opzioni di accesso 200' || ko 'API: opzioni di accesso non disponibili'
echo
[ "$failures" = 0 ] && echo 'Gateway verificato.' || { echo "$failures verifiche non riuscite."; exit 1; }
