# ADR 0003 — Aggiornamenti dall'applicazione

Stato: proposta (issue #3), da approvare con la revisione della PR #2.

## Contesto

La PWA si installa dal browser e non passa da uno store. Ogni deploy di Pages deve raggiungere le installazioni esistenti senza reinstallare e senza cancellare dati. Sessione, bozze e token restano in memoria per scelta di sicurezza, quindi un ricaricamento chiude la sessione e non deve mai interrompere un'operazione in corso.

## Decisione

1. **Metadati del build.** `tools/release-plugin.ts` genera `/version.json` con versione SemVer, `buildId` univoco, commit, versione API, intervallo backend compatibile, `minimumVersion`, motivo dell'eventuale obbligo e changelog pubblico. I valori arrivano da `package.json`, `release/release.json` e `RELEASE_NOTES.it.md` (dalla 0.2.1; prima `CHANGELOG.md`) e possono essere sovrascritti dalle variabili `BALILLA_*` del build. Il file non contiene segreti né dati utente. È servito con `Cache-Control: no-store` e il service worker non lo intercetta.
2. **Service worker per build.** `/sw.js` ha URL stabile e contenuto diverso a ogni build. L'installazione precarica shell e asset del build in `balilla-<buildId>` e non chiama `skipWaiting`. Le navigazioni ricevono la shell del build attivo, così shell e asset di release diverse non si mescolano. All'attivazione restano la cache corrente e la precedente, per i chunk delle pagine ancora aperte. Le altre cache `balilla-*` vengono rimosse, mai quelle di altre applicazioni. `/v1`, `/version.json` e `/sw.js` vanno sempre in rete.
3. **Ciclo nel client** (`src/lib/updates.ts`). Il controllo avviene all'avvio, al ritorno in primo piano (al massimo ogni 10 minuti), al ritorno della rete e su richiesta. Senza risposta lo stato è «offline» o «errore», mai «aggiornata». Se il `buildId` pubblicato è diverso, `registration.update()` scarica il nuovo worker. Il banner compare solo quando il worker in attesa conferma lo stesso `buildId`.
4. **Applicazione sicura.** «Aggiorna ora» invia `SKIP_WAITING` solo se nessuna operazione critica è attiva (`src/lib/critical.ts`): cerimonie passkey, richieste di modifica in corso, una partita in formazione o in attesa della propria dichiarazione, una dichiarazione non inviata, un invito aperto, un'associazione di dispositivo, un codice di recupero non ancora salvato. Altrimenti l'aggiornamento resta in attesa e parte al termine. La pagina si ricarica una sola volta. Se il nuovo worker resta in attesa per circa 12 secondi nonostante `SKIP_WAITING`, l'app annulla la registrazione del service worker e ricarica una volta: il build pubblicato arriva dalla rete e si registra di nuovo. È un fallback osservato con Chrome dopo una navigazione. Le altre schede si ricaricano al cambio di controller quando sono libere. «Più tardi» nasconde il banner fino al prossimo avvio. L'aggiornamento resta disponibile dal Profilo.
5. **Rollback.** Il confronto usa il `buildId`. Un deploy precedente ripubblicato è un aggiornamento come gli altri e viene presentato come «versione ripristinata».
6. **Aggiornamento obbligatorio.** Scatta solo se la versione installata è inferiore a `minimumVersion` del build pubblicato o se la versione API è diversa. Il banner non offre «Più tardi», ma rispetta le operazioni critiche. Senza rete non blocca l'app. Il build atteso è salvato in `sessionStorage` (solo l'ID, nessun dato sensibile). Se dopo il ricaricamento il build non coincide, l'app lo segnala e non ricarica di nuovo, così evita i cicli.

## Conseguenze

Dopo un aggiornamento serve un nuovo accesso con passkey. Le partite e lo stato restano sul server e la UI li rilegge. Compatibilità con il backend: ogni build dichiara `api` e `compatibleBackend`. La procedura di rilascio verifica l'intervallo prima del deploy e alza `minimumVersion` quando un cambio di contratto rende inutilizzabili i build precedenti.

[Ciclo di aggiornamento delle PWA](https://web.dev/learn/pwa/update) · [Header di Pages](https://developers.cloudflare.com/pages/configuration/headers/)
