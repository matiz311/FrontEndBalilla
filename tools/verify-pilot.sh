#!/usr/bin/env bash
# Post-deploy checks of the Balilla pilot (docs/CLOUDFLARE.md, section 6). Read-only: only GET and the public login
# options request, plus an optional burst of login options to observe the rate limit. No credentials needed.
#
#   tools/verify-pilot.sh https://<progetto>.pages.dev [--build-id ID] [--worker-url URL] [--preview-url URL] [--rate-limit]
#
# Exit code 0 when every executed check passes. Works on http://localhost too (wrangler pages dev) for a dry run.
set -uo pipefail

base="${1:-}"; shift || true
[[ "$base" =~ ^https?://[^/]+$ ]] || { echo "Uso: $0 https://<progetto>.pages.dev [--build-id ID] [--worker-url URL] [--preview-url URL] [--rate-limit]" >&2; exit 2; }
build_id='' worker='' preview='' burst=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --build-id) build_id="$2"; shift 2 ;;
    --worker-url) worker="$2"; shift 2 ;;
    --preview-url) preview="$2"; shift 2 ;;
    --rate-limit) burst=1; shift ;;
    *) echo "Opzione sconosciuta: $1" >&2; exit 2 ;;
  esac
done
host="${base#*://}"
failures=0
ok() { printf '  ✅ %s\n' "$1"; }
ko() { printf '  ❌ %s\n' "$1"; failures=$((failures + 1)); }
check() { if eval "$2"; then ok "$1"; else ko "$1"; fi; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

# req NAME METHOD URL [extra curl args...] -> $tmp/NAME.h (headers), $tmp/NAME.b (body), echo status
req() {
  local name="$1" method="$2" url="$3"; shift 3
  curl -sS -o "$tmp/$name.b" -D "$tmp/$name.h" -w '%{http_code}' -X "$method" --max-time 20 "$@" "$url" 2>/dev/null || echo 000
}
header() { grep -i "^$2:" "$tmp/$1.h" | tail -1 | cut -d: -f2- | tr -d '\r' | sed 's/^ *//'; }
json() { node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{const v=JSON.parse(d);const r=($1);process.stdout.write(String(r??''))}catch{}})" < "$tmp/$2.b"; }

echo "Balilla pilot: $base"

echo "PWA e versione"
s=$(req version GET "$base/version.json")
check "version.json 200" '[[ $s == 200 ]]'
check "version.json Cache-Control: no-store" '[[ "$(header version cache-control)" == *no-store* ]]'
got_build=$(json 'v.buildId' version); echo "     buildId: ${got_build:-?}  versione: $(json 'v.version' version)  api: $(json 'v.api' version)"
[[ -n "$build_id" ]] && check "buildId atteso ($build_id)" '[[ "$got_build" == "$build_id" ]]'
s=$(req shell GET "$base/")
check "shell 200 HTML" '[[ $s == 200 && "$(header shell content-type)" == text/html* ]]'
check "Content-Security-Policy" '[[ "$(header shell content-security-policy)" == *"default-src '"'"'self'"'"'"* ]]'
check "X-Content-Type-Options: nosniff" '[[ "$(header shell x-content-type-options)" == nosniff ]]'
check "Referrer-Policy: no-referrer" '[[ "$(header shell referrer-policy)" == no-referrer ]]'
check "Permissions-Policy" '[[ -n "$(header shell permissions-policy)" ]]'
check "shell non in cache permanente" '[[ "$(header shell cache-control)" != *immutable* ]]'
s=$(req sw GET "$base/sw.js")
check "sw.js 200 e no-cache" '[[ $s == 200 && "$(header sw cache-control)" == *no-cache* ]]'
check "sw.js del build pubblicato" '[[ -z "$got_build" ]] || grep -qF "\"buildId\":\"$got_build\"" "$tmp/sw.b"'
s=$(req deep GET "$base/partita/prova")
check "percorsi SPA servono la shell" '[[ $s == 200 && "$(header deep content-type)" == text/html* ]]'
s=$(req manifest GET "$base/manifest.webmanifest")
check "manifest" '[[ $s == 200 && "$(json "v.display" manifest)" == standalone ]]'

echo "Ingresso /v1"
s=$(req login POST "$base/v1/auth/login/options" -H 'Content-Type: application/json' --data '{}')
check "login options 200" '[[ $s == 200 ]]'
check "rpId = host ($host)" '[[ "$(json "v.rpId" login)" == "${host%%:*}" ]]'
check "API Cache-Control: no-store" '[[ "$(header login cache-control)" == *no-store* ]]'
check "risposta dal servizio reale, non dal mock" '[[ -z "$(header login x-balilla-backend)" ]]'
s=$(req me GET "$base/v1/me")
check "/v1/me senza sessione: 401 unauthorized" '[[ $s == 401 && "$(json "v.error.code" me)" == unauthorized ]]'
s=$(req origin POST "$base/v1/auth/login/options" -H 'Content-Type: application/json' -H 'Origin: https://esempio.invalid' --data '{}')
check "origine estranea: 403 origin_denied" '[[ $s == 403 && "$(json "v.error.code" origin)" == origin_denied ]]'
s=$(req type POST "$base/v1/auth/login/options" -H 'Content-Type: text/plain' --data '{}')
check "JSON obbligatorio: 415" '[[ $s == 415 ]]'

if [[ -n "$preview" ]]; then
  echo "Anteprima isolata: $preview"
  s=$(req prev POST "$preview/v1/auth/login/options" -H 'Content-Type: application/json' --data '{}')
  check "anteprima senza binding: 503" '[[ $s == 503 ]]'
fi

if [[ -n "$worker" ]]; then
  echo "Worker non esposto: $worker"
  s=$(req worker GET "$worker/v1/me")
  check "il Worker non risponde direttamente" '[[ $s == 000 || ( "$(json "v.error.code" worker)" != unauthorized ) ]]'
fi

if [[ $burst == 1 ]]; then
  echo "Limite di richieste (25 login options da questo IP)"
  limited=0
  for i in $(seq 1 25); do
    s=$(req burst POST "$base/v1/auth/login/options" -H 'Content-Type: application/json' --data '{}')
    [[ $s == 429 ]] && { limited=1; break; }
  done
  check "429 rate_limited entro 25 richieste" '[[ $limited == 1 ]]'
  echo "     Ripetere da un'altra rete: le richieste devono passare (CF-Connecting-IP distinto)."
fi

echo
if [[ $failures == 0 ]]; then echo "Tutte le verifiche eseguite sono superate."; else echo "$failures verifiche non superate."; fi
exit $(( failures > 0 ))
