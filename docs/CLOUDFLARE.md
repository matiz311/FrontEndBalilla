# Pilota Cloudflare — guida operativa

Procedura per il proprietario. Nessun passo va eseguito senza la sua autorizzazione esplicita. Il budget resta 0 EUR: solo piani Free, nessun dominio acquistato, nessun componente a pagamento.

Ruoli: **FrontEndBalilla** possiede il progetto Pages (PWA, `/v1` pubblico, header, aggiornamenti). **BackendBalilla** possiede il Worker interno, D1, segreti, cron e backup. La procedura del backend è in `docs/PILOT_D1.md` della repository privata: questa guida ne richiama solo i punti di contatto.

## 1. Ambienti

| Ambiente | Dove | Backend | Dati | Passkey (RP ID) |
| --- | --- | --- | --- | --- |
| Sviluppo | `localhost:5173` (Vite) | Mock (`npm run mock`) o Worker locale | Sintetici, in memoria o D1 locale | `localhost` |
| CI pubblica | GitHub Actions | Mock | Sintetici | `localhost` |
| Integrazione privata | Actions di BackendBalilla | Worker su D1 locale | Sintetici | `localhost` |
| Anteprima PR | `pr-<n>.<progetto>.pages.dev` | Mock nella scheda (`VITE_BALILLA_PREVIEW=1`), nessun binding | Sintetici, si azzerano ricaricando | host dell'anteprima |
| Pilota | `<progetto>.pages.dev`, deploy principale | Worker `SOSTITUIRE` con D1 di prova | Tester reali, dati del pilota | `<progetto>.pages.dev` |
| Produzione | Da definire | Da definire | Reali | Da definire prima delle prime registrazioni |

Il pilota e la produzione devono avere Worker, D1 e segreti distinti. Le anteprime non devono mai avere il Service Binding: la configurazione lo definisce solo per il deploy principale.

## 2. Decisioni prima di iniziare

1. **Nome del progetto Pages.** Determina l'host `https://<progetto>.pages.dev`. L'host gratuito evita l'acquisto di un dominio.
2. **RP ID.** Coincide con l'host della PWA (`<progetto>.pages.dev`). `pages.dev` è un suffisso pubblico, quindi l'RP ID deve essere l'host completo. Le passkey restano legate a questo valore: un cambio di dominio dopo le prime registrazioni rende inutilizzabili le passkey esistenti. Scegliere ora l'host definitivo del pilota.
3. **Origine.** `https://<progetto>.pages.dev`, senza barra finale. È il valore di `BALILLA_ORIGINS` del Worker, senza altre origini sul pilota.
4. **Accesso al pilota.** Facoltativo: Cloudflare Access sul progetto per limitare il pilota ai tester. Verificare prima che resti nel piano gratuito.

## 3. Worker interno (BackendBalilla)

Seguire la configurazione iniziale del pilota in BackendBalilla (`docs/PILOT_D1.md`): D1 di prova, migrazioni, segreti `BALILLA_CURSOR_KEYS` e `BALILLA_PROFILE_KEYS`, rate limit, cron. Valori da impostare per l'ingresso:

| Variabile del Worker | Valore |
| --- | --- |
| `BALILLA_RP_ID` | `<progetto>.pages.dev` |
| `BALILLA_ORIGINS` | `https://<progetto>.pages.dev` |
| `workers_dev`, `preview_urls`, `routes` | `false`, `false`, `[]`: nessun indirizzo pubblico del Worker |

Annotare il nome del Worker: serve al Service Binding.

## 4. Progetto Pages (FrontEndBalilla)

> **Dal 13/12/2026 il progetto Pages del pilota non pubblica l'app web** ([ADR 0005](adr/0005-link-sul-sito-del-progetto.md), #25). Il deploy usa il bundle del gateway: `node tools/gateway-build.mjs <dir>`, poi `wrangler pages deploy public` dentro `<dir>`, con `wrangler.toml` ricavato da `<dir>/wrangler.pages.example.toml`. Il bundle contiene solo `/v1`, `/.well-known/assetlinks.json`, `robots.txt` e il service worker che rimuove la vecchia app; ogni altro indirizzo rimanda al sito del progetto. Verifiche: `tools/verify-gateway.sh https://<progetto>.pages.dev <build id>`. Le istruzioni sotto restano per lo sviluppo locale dell'app web.

Il progetto usa **Direct Upload** con Wrangler. Il deploy parte da un artefatto verificato dalla CI e non da un push su Git, così ogni pubblicazione resta un'azione del proprietario. Un progetto Direct Upload non può passare in seguito all'integrazione Git.

```sh
# Una sola volta, con l'account Cloudflare del proprietario
npx --yes wrangler@4.171.0 login
npx --yes wrangler@4.171.0 pages project create <progetto> --production-branch main
cp wrangler.pages.example.toml wrangler.toml      # escluso da Git
# In wrangler.toml: name = "<progetto>", service = "<nome del Worker interno>"
```

`wrangler.toml` dichiara il binding `BACKEND` al livello principale (deploy principale e `wrangler pages dev`) e una sezione `[env.preview]` vuota, che lascia le anteprime senza binding. In alternativa si può usare la dashboard: **Workers & Pages → progetto → Settings → Bindings → Add → Service binding**, nome `BACKEND`, servizio = Worker interno, solo per **Production**, poi un nuovo deploy. Non configurare il binding per **Preview**.

Nelle impostazioni del progetto:

- **Functions → Usage model / limite giornaliero:** se la dashboard offre la scelta, impostare il comportamento a limite raggiunto in modo che `/v1` restituisca un errore e non la pagina HTML dell'app. Il client gestisce entrambi i casi come servizio non disponibile.
- **Variabili d'ambiente:** nessuna è richiesta in esecuzione. Al build valgono `BALILLA_BUILD_ID` (dalla CI), `VITE_RP_ID` solo se l'RP ID differisce dall'host e `VITE_BALILLA_PREVIEW` solo per le anteprime.
- **Anteprime:** se non servono, disattivare i deploy di anteprima. Altrimenti seguire il punto 8.

## 5. Primo deploy del pilota

1. Integrare in `main` le PR approvate e verificare la [CI](../.github/workflows/ci.yml) sul commit.
2. **Actions → Frontend release**: eseguire su `main` senza SHA (prova), poi con lo SHA completo approvato. Il workflow crea una bozza di prerelease con `frontend-balilla-<versione>.tar.gz`, `SHA256SUMS.txt` e `BUILD_INFO.json`.
3. Scaricare l'archivio, verificare i checksum e pubblicare:

   ```sh
   tar -xzf frontend-balilla-<versione>.tar.gz && sha256sum -c SHA256SUMS.txt
   npx --yes wrangler@4.171.0 pages deploy dist --project-name <progetto> --branch main --commit-hash <sha>
   ```

   Eseguire il comando dalla radice di una copia della repository allo stesso commit, perché Wrangler raccoglie la cartella `functions/` e `wrangler.toml`.
4. Pubblicare la release GitHub dalla bozza solo dopo le verifiche del punto 6.

## 6. Verifiche dopo ogni deploy

Lo script esegue in sola lettura i controlli della tabella e termina con codice diverso da 0 se uno fallisce. È stato provato in locale con `wrangler pages dev`, binding verso il Worker e un'anteprima senza binding.

```sh
tools/verify-pilot.sh https://<progetto>.pages.dev --build-id <buildId dell'artefatto> \
  --worker-url https://<worker>.<account>.workers.dev --preview-url https://pr-<n>.<progetto>.pages.dev --rate-limit
```

`--rate-limit` invia 25 richieste di login options e consuma il limite di identità di quell'IP per un minuto. Il controllo da un secondo IP e le prove sui telefoni restano manuali.

| Verifica | Comando o azione | Atteso |
| --- | --- | --- |
| Versione | `curl -s https://<progetto>.pages.dev/version.json` | `buildId` dell'artefatto, `Cache-Control: no-store` |
| Ingresso API | `curl -si -X POST -H 'Content-Type: application/json' -d '{}' https://<progetto>.pages.dev/v1/auth/login/options` | `200`, `rpId` = host, `Cache-Control: no-store` |
| Sessione richiesta | `curl -si https://<progetto>.pages.dev/v1/me` | `401 unauthorized` |
| Header della PWA | `curl -sI https://<progetto>.pages.dev/` | CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-cache` |
| Service worker | `curl -sI https://<progetto>.pages.dev/sw.js` | `Cache-Control: no-cache` |
| Worker non esposto | `curl -si https://<worker>.<account>.workers.dev/v1/me` | Nessuna risposta del Worker (host inesistente o errore Cloudflare) |
| Anteprima isolata | `curl -si -X POST -H 'Content-Type: application/json' -d '{}' https://pr-<n>.<progetto>.pages.dev/v1/auth/login/options` | `503 service_unavailable` dalla Function senza binding |
| Rate limit con IP reale | Oltre 20 `POST /v1/auth/login/options` in un minuto dallo stesso IP | `429 rate_limited`. Da un altro IP le richieste continuano a passare. Conferma che `CF-Connecting-IP` arriva al Worker |
| Origine rifiutata | `curl -si -X POST -H 'Origin: https://esempio.invalid' -H 'Content-Type: application/json' -d '{}' https://<progetto>.pages.dev/v1/auth/login/options` | `403 origin_denied` |
| Flussi | Checklist dei telefoni ([HUMAN_TESTING.md](HUMAN_TESTING.md)) | Tutte le righe superate |

## 7. Aggiornamento e rollback

**Aggiornamento.** Ripetere i passi 5 e 6 con la nuova versione. Le PWA installate rilevano il nuovo `buildId` all'avvio, al ritorno in primo piano o con «Controlla aggiornamenti», e propongono «Aggiorna ora» o «Più tardi» ([ADR 0003](adr/0003-aggiornamenti-in-app.md)). Se una modifica del backend rende inutilizzabili i client precedenti, alzare `minimumVersion` in `release/release.json` e impostare `mandatoryReason` nella stessa versione. Pubblicare prima il backend compatibile con entrambi i client, poi il frontend.

**Ordine con il backend.** Prima del deploy controllare che `compatibleBackend` in `version.json` includa la versione del Worker pubblicato. Un cambiamento incompatibile del contratto richiede una nuova versione dell'API o una finestra coordinata.

**Rollback del frontend.** Dashboard → progetto → **Deployments** → deploy precedente → **Rollback**, oppure `wrangler pages deploy` dell'artefatto precedente. Il `buildId` cambia, quindi le PWA installate propongono il ritorno («Versione ripristinata disponibile») senza reinstallazione. Il rollback del Worker e il ripristino di D1 sono operazioni separate del backend (`docs/PILOT_D1.md`).

**Emergenza.** Per bloccare `/v1`, rimuovere il Service Binding e rifare il deploy: la Function risponde `503`, la PWA resta consultabile e mostra il servizio non disponibile.

## 8. Anteprime delle PR (facoltative)

1. Creare un token API Cloudflare con il solo permesso **Account → Cloudflare Pages → Edit**.
2. In GitHub, **Settings → Environments → preview**: aggiungere i segreti `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`. Se il piano lo consente, limitare l'ambiente ai rami interni.
3. In **Settings → Variables**: `PAGES_PROJECT=<progetto>` e `PREVIEWS_ENABLED=true`.

Il workflow [Frontend preview](../.github/workflows/preview.yml) pubblica `pr-<n>` solo per PR del repository stesso, mai da fork, con il mock nel browser e senza binding. Le anteprime contano nei 500 build mensili solo se costruite da Pages. Con Direct Upload il build avviene in Actions.

## 9. Quote del piano Free e costi

| Risorsa | Limite Free | Uso previsto nel pilota |
| --- | --- | --- |
| Richieste a Pages Functions e Workers | 100.000 al giorno, condivise tra Functions e Workers, azzerate a mezzanotte UTC | Una chiamata API passa dalla Function al Worker. Contare fino a 2 richieste per chiamata, salvo conferma in dashboard. Le partite e le liste generano poche decine di chiamate per giocatore al giorno. |
| CPU | 10 ms per invocazione | La Function inoltra senza elaborare. Il Worker è misurato in BackendBalilla. |
| Asset statici | Gratuiti e illimitati (`_routes.json` limita la Function a `/v1/*`) | Shell, asset, `version.json`, `sw.js` |
| Build Pages | 500 al mese, una alla volta | Nessuno con Direct Upload |
| File per sito / dimensione | 20.000 file, 25 MiB per file | Circa 15 file, il più grande sotto 150 KB |
| Deploy conservati | Gli ultimi 100 e quello di produzione. Le anteprime più vecchie vengono eliminate dopo 30 giorni | Sufficiente per il rollback |
| `_headers` | 100 regole | 6 |
| GitHub Actions (repository privata) | Minuti inclusi nel piano Free | CI per PR, settimanali di sicurezza e integrazione |

Controlli periodici: **Workers & Pages → Overview** per le richieste giornaliere, i log `balilla.maintenance` del Worker e l'uso di D1 in BackendBalilla. Al primo segnale di superamento non attivare piani a pagamento. Ridurre il polling (aggiornamenti ogni 10 minuti, associazione ogni 8 secondi) o limitare i tester, poi informare il proprietario.

Riferimenti: [Limiti di Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Prezzi delle Functions](https://developers.cloudflare.com/pages/functions/pricing/) · [Binding delle Functions](https://developers.cloudflare.com/pages/functions/bindings/) · [Limiti di Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Header di Pages](https://developers.cloudflare.com/pages/configuration/headers/)
