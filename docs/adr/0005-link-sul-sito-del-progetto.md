# ADR 0005 — Link dell'app sul sito del progetto, server del pilota non pubblico

Stato: decisione del proprietario del 13 dicembre 2026 ([#25](https://github.com/matiz311/FrontEndBalilla/issues/25)). Modifica l'ADR 0004: la versione web non si pubblica più.

## Contesto

Fino alla 0.2.6 i QR di invito e i link di nuovo dispositivo e di condivisione puntavano al sito del server del pilota. Su un telefono senza l'app aprivano la vecchia versione web.

Il proprietario vuole:

- con l'app installata, che il link apra l'app;
- senza l'app, che il link porti al sito del progetto per scaricarla;
- che il sito del server non sia visibile a nessuno: serve solo per le API e per la verifica delle passkey.

## Decisione

1. **Formato dei link.** I link puntano al sito del progetto: `https://matiz311.github.io/FrontEndBalilla/invito/#<token>`, e allo stesso modo `dispositivo/` e `condiviso/`. Il token resta nel frammento, che il browser non invia a GitHub Pages; le pagine lo tolgono dalla barra degli indirizzi. Nell'app l'origine dei link è `VITE_PUBLIC_ORIGIN` (`tools/app-build.sh`). La versione web, usata solo nei test, continua a usare la propria origine.
2. **Apertura dell'app.** Le pagine `invito/` e `dispositivo/` passano il token all'app con un intent Android: `intent://invito?t=<token>#Intent;scheme=balilla;package=io.github.matiz311.balilla;S.browser_fallback_url=…;end`.
   - Al primo caricamento su Android provano ad aprire l'app; poi resta il pulsante «Apri in Balilla».
   - Senza l'app Android torna alla pagina con `?app=0`, che spiega come installarla.
   - L'app dichiara il filtro intent per `balilla://invito`, `dispositivo` e `condiviso` e porta il token dove lo avrebbe messo il frammento (`src/native/deep-link.ts`).
   - App Links (`https://` aperto direttamente dall'app) richiederebbero `/.well-known/assetlinks.json` alla radice di `matiz311.github.io`, quindi una repository del sito utente: non adottati.
3. **Condivisione.** `condiviso/` mostra in sola lettura partita, storico o classifica leggendo `GET /v1/shared` da un'altra origine. BackendBalilla rende quella rotta leggibile da qualsiasi origine con il solo token di condivisione (ADR 0021).
4. **Gateway del pilota.** Il progetto Pages del pilota non pubblica più l'app web. Il bundle si costruisce con `tools/gateway-build.mjs` da `gateway/` e contiene:
   - `functions/v1/[[path]].ts`, invariata, verso il Worker;
   - `functions/[[path]].ts`, che rimanda ogni altro indirizzo al sito del progetto con un 302: `/invito`, `/dispositivo`, `/condiviso` e `/classifica` vanno sulla pagina corrispondente e il browser conserva il frammento, così i QR delle versioni precedenti funzionano;
   - file statici: `/.well-known/assetlinks.json` (passkey), `robots.txt` che esclude tutto, `X-Robots-Tag: noindex`;
   - `sw.js`, che prende il posto del service worker della vecchia app web: cancella le cache, si disinstalla e porta le pagine aperte al sito del progetto.

   Il deploy resta nel workflow privato di BackendBalilla. Le verifiche sono in `tools/verify-gateway.sh`.

## Conseguenze

- Chi riceve un link non vede mai il sito del server. Se lo apre direttamente, finisce sul sito del progetto.
- Le pagine del sito sono escluse dall'indicizzazione e non caricano risorse di terzi, salvo l'API pubblica di GitHub per l'ultima versione e l'API di Balilla per le viste condivise.
- `src/`, la PWA e i suoi test restano: servono allo sviluppo e agli e2e, ma non si pubblicano.
