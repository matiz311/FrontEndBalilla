# Avvio locale

## Avviare la PWA

Node.js 22 o superiore. Dalla radice di FrontEndBalilla:

```sh
npm ci
npm run dev
```

Il server di sviluppo risponde su `http://localhost:5173` e inoltra `/v1` al Worker su `http://localhost:8787` (variabile `BALILLA_BACKEND` per un altro indirizzo). Il client usa percorsi relativi come sul pilota. Il RP ID è l'host della pagina, oppure `VITE_RP_ID` al build, e deve coincidere con `BALILLA_RP_ID` del Worker.

## Backend sintetico

`npm run mock` avvia su `http://localhost:8787` un backend in memoria che implementa il [contratto pubblico](API.md). Basta per sviluppare tutte le schermate e per eseguire `npm run test:e2e` senza accesso a BackendBalilla. Il mock non verifica le firme WebAuthn: controlla solo che `clientDataJSON` contenga la challenge emessa. Usa un Elo semplificato e perde i dati a ogni riavvio. Non va mai esposto su un ingresso pubblico.

Le anteprime delle PR usano lo stesso mock dentro la scheda del browser (`VITE_BALILLA_PREVIEW=1 npm run build`). Il build di produzione non lo contiene e la CI lo verifica.

## Collegare la PWA al Worker locale

1. Avviare il Worker e applicare le migrazioni su D1 locale seguendo la procedura locale di BackendBalilla (`docs/LOCAL_DEVELOPMENT.md` nella repository privata), oppure usare il mock. Conservare le chiavi di prova nel file locale del backend `.dev.vars`.
2. Avviare il Worker ammettendo le origini della PWA (sviluppo `5173`, anteprima del build `4173`, `wrangler pages dev` `8788`):

   ```sh
   npx --yes wrangler@4.171.0 dev --local --ip 127.0.0.1 --port 8787 --test-scheduled --config wrangler.local.jsonc \
     --var "BALILLA_ORIGINS:http://localhost:8787,http://localhost:5173,http://localhost:4173,http://localhost:8788"
   ```

   Poi avviare la PWA con `npm run dev`.

| Impostazione | Esempio locale verificato sul Worker |
| --- | --- |
| Origine PWA | `http://localhost:5173` |
| URL base del backend | `/v1` relativo, inoltrato da Vite a `http://localhost:8787` |
| `BALILLA_ORIGINS` sul Worker | Includere `http://localhost:5173` |
| RP ID nel client e `BALILLA_RP_ID` sul Worker | `localhost` |

3. Aprire l'app dal nome `localhost`. Verificare che il browser completi il preflight e che registrazione, login e una chiamata `GET /v1/me` funzionino dalla vera origine frontend. Usare fixture sintetiche.
4. Eseguire i flussi di gioco con almeno due account distinti. Provare il doppio con quattro account. Nel browser, controllare codici di risposta, roster, stato e flag `submittedByMe` senza salvare i token nelle tracce di test. [Checklist di collaudo](USER_FLOWS.md#installazione-e-collaudo)

L'origine `localhost` è utilizzabile sullo stesso dispositivo che serve l'app. Per provare da telefoni fisici usare un'origine HTTPS raggiungibile dai due telefoni, un RP ID compatibile con il suo hostname e l'origine corrispondente in `BALILLA_ORIGINS`. La verifica locale esistente ha usato il Worker e passkey software con l'origine frontend dell'esempio. [Contesti sicuri](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts) · [WebAuthn](https://www.w3.org/TR/webauthn-3/)

## Test end-to-end

Con il Worker avviato come sopra, `npm run test:e2e` compila la PWA, avvia `vite preview` su `4173` ed esegue Playwright in Chrome. Ogni contesto del browser ha un autenticatore WebAuthn virtuale e rappresenta un telefono. I test creano account sintetici sul D1 locale.

Il Worker locale conta tutte le chiamate di identità non autenticate su un solo indirizzo, con 20 richieste al minuto. Contro il Worker impostare `E2E_IDENTITY_PAUSE_MS=61000`, così ogni test attende un minuto prima di iniziare. Contro il mock non serve. Il test del segnapunti condiviso usa il segnapunti se il backend lo offre (`live` nel dettaglio, BackendBalilla #36) e altrimenti verifica la dichiarazione manuale. Con `E2E_REQUIRE_LIVE=1` il segnapunti diventa obbligatorio: usarlo contro un backend che include la #36. Le schermate della partita si aggiornano da sole, quindi i test attendono i cambiamenti fatti su un altro telefono fino a 20 secondi (`SYNC` in `tests/e2e/helpers.ts`) e non premono «Aggiorna». Il progetto `updates` serve tre build alternative su `4174` (`tests/e2e/support/`): aggiungere `http://localhost:4174` a `BALILLA_ORIGINS`. Per provare la Pages Function, eseguire `npm run build`, poi `npx --yes wrangler@4.171.0 pages dev dist --port 8788 --service BACKEND=backend-balilla-local` e `E2E_BASE_URL=http://localhost:8788 npm run test:e2e`.

## Ingresso del pilota

Il collegamento diretto a `localhost:8787` serve allo sviluppo locale. Sul pilota il browser usa `/v1` sullo stesso host HTTPS di FrontEndBalilla. Pages Functions inoltra le chiamate al Worker interno tramite Service Binding. Usare un Worker e un D1 di prova separati con segreti e cron configurati in BackendBalilla. La configurazione Pages parte da `wrangler.pages.example.toml`, da copiare in `wrangler.toml` escluso da Git: le anteprime non hanno il binding e rispondono `503` su `/v1`. Procedura completa in [CLOUDFLARE.md](CLOUDFLARE.md). Concordare l'host di FrontEndBalilla e il RP ID prima di registrare le passkey di collaudo. [Architettura di deploy](ARCHITECTURE.md#ingresso-https) · [Coordinamento del pilota](https://github.com/matiz311/BackendBalilla/issues/18)
