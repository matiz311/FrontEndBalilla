# FrontEndBalilla

[Scarica Balilla](https://matiz311.github.io/FrontEndBalilla/) · [Release Android](https://github.com/matiz311/FrontEndBalilla/releases/latest) · [Avvio locale](docs/LOCAL_DEVELOPMENT.md) · [Contratto API](contract/v1.json)

## Come orientarsi

- `src/`, `android/` e `contract/` contengono l'app e il contratto pubblico. Il telefono del creatore distribuisce i gol ai partecipanti. Il servizio verifica le firme e calcola l'Elo. Nel doppio tutti e quattro dichiarano il risultato e almeno tre punteggi devono coincidere.
- `site/` e `tools/site-build.mjs` generano la vetrina su GitHub Pages. Il download segue la release pubblicata.
- `release/app` pubblica gli APK. Il ramo `packs` distribuisce il catalogo dei temi indipendentemente dall'APK.
- `npm run icons` (`tools/icons.py`, richiede Pillow) genera il logo: icone Android e PWA, schermata di avvio, `favicon.ico` e testata del sito. Regole in [DESIGN.md](DESIGN.md).
- La versione installabile è quella di [GitHub Releases](https://github.com/matiz311/FrontEndBalilla/releases/latest). Le modifiche di ogni versione sono nel [CHANGELOG](CHANGELOG.md).

## Cronologia tecnica

**Versione 0.5.5 · 29 dicembre 2026.** Avviso immediato: Firebase sveglia il telefono, che esegue il controllo delle notifiche già esistente ([ADR 0027](docs/adr/0027-avviso-immediato.md)). Configurazione nel segreto GitHub `BALILLA_GOOGLE_SERVICES_JSON`, con la chiave limitata a questa app. Il servizio ha già la migrazione 0021; l'invio parte quando il proprietario attiva la chiave. Da provare su telefoni fisici.

**Versione 0.5.4 · 28 dicembre 2026.** Riunisce le PR #65 e #68 e il nuovo logo di `main` (PR #69). Storico con Partite ed Elo in una sola scheda e lo stesso riepilogo delle amichevoli, senza partite scadute o annullate. Notifica del telefono per gli inviti e avviso a chi ha invitato quando l'amico rifiuta, con il servizio già aggiornato. Vitest 436. Da provare su telefoni fisici.

**Versione 0.5.3 · 22 dicembre 2026.** Riunisce le PR #55, #57, #58, #59 e #61 e il contratto allineato di `main`. Aggiornamenti Android discreti ([ADR 0024](docs/adr/0024-aggiornamenti-discreti.md)); scudetto come sfondo e sul «Gol», nell'app solo Tavoli e Atmosfere, ricerca automatica dei pacchetti ([ADR 0022](docs/adr/0022-shop-tavolozze-e-pacchetti-scaricabili.md), ADR 0023); pacchetto Coro sintetico ([ADR 0025](docs/adr/0025-coro-sintetico.md)); amichevoli legate all'account e revoca delle notifiche all'uscita. Vitest 414. Da provare su telefoni fisici.

**Release 0.5.2 · 22 dicembre 2026.** Temi delle città con il nome della città e cinquanta scudetti originali ([ADR 0023](docs/adr/0023-nomi-e-scudetti-delle-citta.md)); quadri d'arte come sfondo tenue dell'app; Bauhaus ridisegnato. Vitest 321.

**Release 0.5.1 · 22 dicembre 2026.** Shop dei temi con tavolozze per parte e pacchetti scaricabili separati dalla versione dell'app ([ADR 0022](docs/adr/0022-shop-tavolozze-e-pacchetti-scaricabili.md)); quindici temi per corrente artistica con disegni originali ([ADR 0021](docs/adr/0021-temi-d-arte.md)) e trenta nei colori delle altre città viste in prima divisione dal 2000 (ADR 0020). L'app Android scarica i pacchetti dal ramo `packs`, pubblicato il 22/12/2026. Vitest 303.

**Release 0.5.0 · 22 dicembre 2026.** Riunisce i rami delle PR #48, #49, #50 e #51. Servizio del pilota aggiornato lo stesso giorno (migrazione 0020).

**Ramo feat/pacchetti-temi · 22 dicembre 2026.** Temi raccolti in quattro pacchetti, venti nuovi nei colori delle città del calcio, senza marchi ([ADR 0020](docs/adr/0020-pacchetti-di-temi-e-colori-delle-citta.md)). Vitest 203.

**Ramo feat/squadre-segnapunti · 22 dicembre 2026.** Segnapunti a due lati, amico avvisato che segna dal suo telefono senza QR, avvisi nell'app, squadre e ruoli, storico e andamento delle amichevoli, stile da imparare, colori della scheda ricavati dal tema ([ADR 0019](docs/adr/0019-segnapunti-a-due-lati-squadre-allenamento.md)). Richiede BackendBalilla con la migrazione 0020. Vitest 141; Playwright sul mock e, per i flussi nuovi, sul Worker locale con D1. Da provare su telefoni fisici.

**Ramo feat/temi-profilo · 22 dicembre 2026.** Tredici temi dell'app più Automatico, sei ispirati ai calcio balilla in vendita, e scheda con motto, titolo, cornice, copertina disegnata ed emblemi ([ADR 0018](docs/adr/0018-temi-e-scheda-personalizzabile.md)). Solo app, nessuna modifica al servizio. Vitest 115, Playwright 21 + 1 saltato sul mock.

**Ramo feat/redesign · 21 dicembre 2026.** Sopra `feat/amici-amichevole`: interfaccia essenziale senza testi esplicativi, Gioca a riquadri con icone, inviti prima della formazione, tutorial di sei schede al primo avvio dell'app ([ADR 0017](docs/adr/0017-redesign-essenziale.md)). Nessuna modifica al contratto API. Verificato su mock (Playwright e Vitest); da provare su telefono.

**Ramo feat/amici-amichevole · 21 dicembre 2026.** Sopra `feat/profilo`: «Gol» a tutta larghezza e fisso in basso, amichevoli senza Elo e senza firme degli altri, partite tra amici con posto diretto, punteggio tenuto dal creatore e conferma degli amici dall'app entro 24 ore ([ADR 0016](docs/adr/0016-amici-e-amichevoli.md)). Notifica ad app chiusa con un controllo Android ogni 15 minuti, senza Firebase. Richiede BackendBalilla con le migrazioni 0017 e 0018. Verificato su mock (Playwright 21 superati, 1 saltato; Vitest 102); da provare su telefoni fisici e sul Worker.

**Ramo feat/profilo · 20 dicembre 2026.** Sopra la 0.3.1: amicizie e inviti nominativi della PR #39, alias con numero di quattro cifre e profilo personalizzato. L'aspetto del profilo resta sui telefoni e si scambia al tavolo ([ADR 0013](docs/adr/0013-social.md), [ADR 0014](docs/adr/0014-profilo-personalizzato.md), [ADR 0015](docs/adr/0015-schede-sui-telefoni.md)). Richiede BackendBalilla con le migrazioni 0015 e 0016. Da verificare su telefoni fisici.

**Android 0.3.1 · 20 dicembre 2026 · design adattabile, dichiarazione a passi e annullamento della partita in corso ([CHANGELOG](CHANGELOG.md)).** La 0.3.1 (codice 301) aggiorna anche i telefoni con la candidata 0.3.0 (codice 300).

**Android 0.3.0 · 20 dicembre 2026 · [Meno richieste al server](docs/adr/0012-traffico-partita.md).** Con il tavolo collegato i telefoni gestiscono il punteggio senza letture periodiche. Restano le richieste per ingresso, connessione, scadenze, firme e risultato. Compatibile con la demo 82 e il servizio esistente.

**Demo in collaudo, 20 dicembre 2026.** [Accesso rapido Android](docs/adr/0011-accesso-rapido.md) con attivazione una tantum tramite passkey per gli account esistenti. Nuovi account con chiave del telefono e codice di recupero. Compatibilità web mantenuta. Richiede il verificatore aggiornato sul servizio. La candidata 0.4.0 della demo non è mai stata distribuita: il numero 0.4.0 è della release del 21/12/2026.

Applicazione per il calcio balilla. Dalla 0.2.0 è un'**app Android** costruita con Capacitor dallo stesso codice della PWA ([#7](https://github.com/matiz311/FrontEndBalilla/issues/7)). APK e file di aggiornamento sono pubblicati nelle release di questa repository. L'ingresso per le chiamate API e i file di fiducia delle passkey fanno capo al progetto Cloudflare Pages collegato a FrontEndBalilla.

## Sito vetrina

[matiz311.github.io/FrontEndBalilla](https://matiz311.github.io/FrontEndBalilla/) presenta l'app, il suo funzionamento, le partite di oggi, la classifica, l'installazione e la novità dell'ultima versione, e offre il download dell'APK più recente, con un aiuto dopo il tocco su Android. Dal 24 dicembre 2026 è disegnato sugli omini del calcio balilla: chi lo visita sceglie tra sei tavoli dell'app e i colori cambiano in tutte le pagine. Regole in [DESIGN.md](DESIGN.md#sito-vetrina). Il sito vive sul ramo `main` (`site/`, `tools/site-build.mjs`, workflow Site) ed è pubblicato con GitHub Actions; dopo ogni release il workflow Publish lo ricostruisce con le note e l'APK della nuova versione.

## App Android — 0.3.1 al 20 dicembre 2026

| Area | Stato |
| --- | --- |
| Build | Workflow [Android](.github/workflows/android.yml) a ogni push e PR: APK firmato con la chiave del progetto (segreti `BALILLA_KEYSTORE_BASE64` e `BALILLA_KEYSTORE_PASSWORD`), APK di debug senza segreti. `tools/app-build.sh` compila la parte web per l'app e la copia in `android/`. |
| Passkey | Credential Manager di Android tramite `@capgo/capacitor-passkey`. RP ID `bou5p2d.pages.dev`, che pubblica `/.well-known/assetlinks.json` con l'impronta della chiave. Il Worker accetta l'origine `android:apk-key-hash:` con `BALILLA_APP_ORIGINS` ([BackendBalilla #24](https://github.com/matiz311/BackendBalilla/pull/24)). |
| Sessione | Salvata nell'archivio protetto dal Keystore (`capacitor-secure-storage-plugin`): si resta collegati. La passkey serve all'accesso e alle firme. |
| Chiamate API | HTTP nativo di Capacitor verso `https://bou5p2d.pages.dev/v1`, senza `Origin` e con token di sessione. |
| Aggiornamenti | All'avvio, al ritorno in primo piano e ogni 10 minuti l'app legge `update.json` dell'ultima release. Se trova una versione più recente la installa da sola, fuori dalle operazioni critiche. Il plugin nativo `BalillaUpdater` scarica solo da `github.com/matiz311/FrontEndBalilla/releases`, verifica dimensione e SHA-256 e usa `PackageInstaller` con `USER_ACTION_NOT_REQUIRED` (Android 12+). La prima volta l'utente consente l'installazione di app. Sulle versioni precedenti o se Android lo richiede compare la conferma standard. Android rifiuta un APK firmato con un'altra chiave. |
| Release | Pubblicazione automatica dal ramo `release/app` con il workflow [Publish](.github/workflows/publish.yml): tag `vX.Y.Z`, release `Balilla vX.Y.Z` con APK firmato e verificato rispetto ad `assetlinks.json`, `update.json`, `SHA256SUMS.txt`, `BUILD_INFO.json` e note dal [CHANGELOG](CHANGELOG.md). Versioni storiche da `release/history.json`. [Politica delle versioni](VERSIONING_POLICY.md) · [Note per i giocatori](RELEASE_NOTES.it.md) |
| Link e QR | Dalla 0.2.7 i link di invito, nuovo dispositivo e condivisione puntano al [sito del progetto](https://matiz311.github.io/FrontEndBalilla/) (`invito/#token`…). Il sito apre l'app con `balilla://` oppure spiega come installarla; la condivisione si legge sul sito. Il sito del server del pilota serve solo `/v1` e `/.well-known` e rimanda tutto il resto al sito del progetto (`gateway/`, `tools/gateway-build.mjs`, `tools/verify-gateway.sh`). |
| Partita in diretta | Demo #33 su #32. Il creatore avvia Bluetooth LE diretto su Android 10+, con Nearby e WebRTC come alternative automatiche. [ADR 0010](docs/adr/0010-bluetooth-diretto.md). Il creatore vede le conferme dell’ultimo tabellone. [ADR 0009](docs/adr/0009-dispositivi-vicini.md). Dopo l’ultimo ingresso i telefoni si collegano automaticamente al creatore. Segnalazione cifrata via HTTPS, STUN solo per WebRTC, gol e contestazioni sul canale diretto. Nel doppio si può usare un unico QR in Gioca o incollare il codice tavolo. [ADR 0008](docs/adr/0008-collegamento-automatico.md) |
| Interfaccia «Tavolo» | Dal 19/12/2026 (candidata, PR su #29): tema unico color panno con font Big Shoulders Display e Atkinson Hyperlegible serviti dall'app, icone in un solo set (`src/components/icons.tsx`), barra di navigazione con icone e target da 48 px. Il segnapunti è un tavolo con giocatori sopra e sotto e pallottoliere a 10 palline, con un blocco «10» ogni dieci gol. Indica «Palla partita», «Ai vantaggi» e «Vince» (partita a 10, vantaggi a +2, `src/lib/game.ts`). Gioca mostra Elo, partite in corso e ultime partite; la Classifica evidenzia la tua riga; il Profilo ha l'Elo con il grafico. Regole in [DESIGN.md](DESIGN.md). |
| Adattabilità e dichiarazione | Schermata partita adattabile all'altezza dello schermo, al testo di sistema ingrandito e all'orientamento orizzontale; fascia sotto la barra di stato per Android 15. Dichiarazione a passi: risultato, un commento facoltativo per ogni giocatore con tre commenti pronti, riepilogo e firma. Finché il contratto non cambia ([ADR 0009](docs/adr/0009-commenti-giocatori.md), proposta) il server riceve un commento su un avversario, o «Nessun commento.», e gli altri restano sul telefono (`src/lib/comments-log.ts`). |
| Gol contestati e chiusura | Protocollo P2P v3 ([ADR 0007](docs/adr/0007-gol-contestati.md), proposta). La squadra che subisce un gol può contestarlo una volta, e decide solo chi l'ha segnato: lo conferma o lo annulla. Con una contestazione aperta non si chiude e non si firma. «Chiudi il segnapunti» a partita vinta ferma il tabellone su tutti i telefoni, ma firme e accordo restano obbligatori. Le contestazioni restano sul telefono, per partita e per giocatore (`src/lib/p2p/dispute-log.ts`, totali nel Profilo). Il salvataggio sul server è solo proposto nell'ADR e richiede una modifica coordinata del contratto. |
| Decisioni | [ADR 0004](docs/adr/0004-app-android.md): Capacitor, chiave di firma unica, passkey native, sessione persistente solo nell'app, aggiornamenti e release. [ADR 0005](docs/adr/0005-link-sul-sito-del-progetto.md): link sul sito del progetto, server del pilota non pubblico. [ADR 0007](docs/adr/0007-gol-contestati.md): chiusura del segnapunti e gol contestati. |
| Da verificare sul telefono | Passkey con il Credential Manager, aggiornamento senza finestra e riapertura dopo l'aggiornamento, fotocamera per i QR nella WebView. iPhone sospeso: nessun dispositivo Apple disponibile. |

## Stato tecnico della PWA all'8 dicembre 2026

La PWA `0.1.0` copre i flussi della candidata backend 0.1.0 al commit `e8b981c`. Non è pubblicata: deploy Cloudflare, origine HTTPS e RP ID del pilota attendono l'autorizzazione del proprietario. [Contratto /v1](docs/API.md) · [Guida Cloudflare](docs/CLOUDFLARE.md) · [Collaudo su smartphone](docs/HUMAN_TESTING.md)

| Area | Stato |
| --- | --- |
| Accesso | Registrazione con alias e profilo privato facoltativo, accesso con passkey, recupero con rotazione del codice, logout. Sessione solo in memoria. |
| Partite | Singolo e doppio con creazione idempotente, QR per posto, invito incollato o scansionato, anteprima e accettazione, revoca. Dichiarazione con riepilogo e firma passkey, rilettura di `submittedByMe` dopo una risposta persa, contestazione. |
| Storico e classifica | Partite, variazioni Elo e classifica paginate. Link in sola lettura per partita, storico e classifica, elenco e revoca dal profilo. |
| Dispositivi | Associazione assistita di un secondo dispositivo con confronto dell'impronta e prova della nuova passkey. |
| PWA e ingresso | Manifest con icone, schermata offline, pagine informative con bozze di privacy e condizioni d'uso. Pages Function per `/v1/*` con Service Binding, intestazioni di sicurezza e CSP. |
| Aggiornamenti | `/version.json` con versione, build ID e changelog. Service worker con cache per build. Controllo automatico e manuale, banner «Aggiorna ora» e «Più tardi». Differimento durante le operazioni critiche, rollback e aggiornamenti obbligatori. [ADR 0003](docs/adr/0003-aggiornamenti-in-app.md) |

### Verifiche eseguite

- 19 dicembre 2026, #33 dopo la demo 72. Ripresa automatica, dettagli diagnostici facoltativi e canale Bluetooth LE. Typecheck, build web e 75 test unitari superati. Verificata anche la sovrapposizione delle finestre di ricerca se il Bluetooth diretto fallisce subito su un solo telefono. Resta il collaudo fisico del canale.
- 19 dicembre 2026, #33. Build web e bundle nativo, 71 test unitari superati, inclusi recupero di un gol perso e confronto delle prove radio simulate. Da collaudare su telefoni fisici.
- 19 dicembre 2026, #31. Build e 66 test unitari superati. Tre scenari Playwright superati sul Worker in Miniflare con D1, Durable Object e WebRTC tramite adattatore Werift su loopback. Singolo con API interrotta durante i gol e successivo riallineamento, doppio con codice unico, contestazioni e chiusura. Restano da verificare WebRTC nativo, fotocamera e reti fisiche.

- 18/12/2026, candidata incrementale 0.3.0: un telefono ospite mantiene in memoria il tocco in attesa di conferma; al ricollegamento lo stesso identificativo impedisce duplicati. Disconnessione esplicita, rifiuto visibile e verifica manuale alternativa. Revisione del protocollo locale (v2, incompatibile con le precedenti sole anteprime P2P); nessuna modifica API. Typecheck, build Vite e 52/52 test Vitest superati in locale, inclusi sette nuovi casi di riconnessione. Esteso il test Playwright singolo al distacco del canale con API bloccata; la prova locale non si è conclusa perché Chromium in questo ambiente non raccoglie candidati ICE neppure in una prova WebRTC indipendente. CI e prova sui telefoni da concludere. Non è una release: l'ultima pubblicata è v0.2.7.

- 17/12/2026, E2E contro il **Worker reale** (BackendBalilla `main` 1785edb, D1 locale nuovo, chiavi effimere) con le impostazioni della CI privata *Frontend integration*: pausa identità di 61 s, un worker, nessun retry. Superati **22/22** test Chromium in 16 minuti, compresi i due del segnapunti peer-to-peer (singolo e doppio a stella) con `/v1` bloccato durante i gol. Il controllo `tools/frontend-e2e.mjs after` del backend è superato: copertura Playwright, riscontri D1 e bacheca pubblica. Restano da fare APK e prova 22 su telefoni fisici.
- 13/12/2026, segnapunti tra i telefoni (0.3.0): 45 test unitari, tra cui codifica dei QR, tabellone e sessione a stella. Superati 22 test Playwright contro il mock, tra cui due con WebRTC reale tra contesti Chromium e il server bloccato durante i gol: singolo (gol, autogol, annullamento, proposta della dichiarazione, blocco alla prima firma, rilettura immediata via `hint`) e doppio a stella con quattro telefoni. Nessun test della partita preme «Aggiorna». Da eseguire: prova 22 della [checklist](docs/HUMAN_TESTING.md) su due Android, compresa la risoluzione mDNS sulla Wi‑Fi del collaudo.

- `npm run build` (controllo TypeScript e bundle) e 34 test unitari Vitest, compreso il confronto tra client e contratto e la validazione di `update.json` dell'app.
- 18 test Playwright superati contro il mock sintetico, con le risposte `/v1` verificate rispetto al contratto:
  - accessibilità con axe-core (WCAG 2.1 A e AA) su tutte le schermate, in tema chiaro e scuro: nessuna violazione;
  - emulazione Pixel 7: niente scorrimento orizzontale, bersagli tattili di almeno 44 px, barra di navigazione che non copre i comandi, PWA installabile secondo Chrome, avvio offline della shell.
- iPhone 14 su WebKit, solo in CI (`E2E_WEBKIT=1`): layout e bersagli tattili delle schermate pubbliche, registrazione del service worker e cache. L'avvio offline non è verificabile con il WebKit di Playwright e resta alle prove 11 e 21 sui telefoni. Le schermate con passkey non sono coperte, perché WebKit non ha un autenticatore virtuale.
- Anteprima con mock nel browser provata senza richieste `/v1` in rete.
- `npm audit`: 0 vulnerabilità. Ricerca dei token Balilla e di chiavi note nella cronologia Git con espressioni regolari: nessun risultato. Gitleaks non è stato eseguito in locale e lo esegue la CI.
- 6 test Playwright di aggiornamento su tre build servite come deploy alternativi:
  - da A a B con «Più tardi», un solo ricaricamento e cache per versione;
  - rollback da B ad A;
  - aggiornamento obbligatorio;
  - controllo offline e app avviata dalla cache;
  - due schede aperte;
  - differimento durante una partita in formazione, con verifica che Cache Storage, localStorage, sessionStorage e IndexedDB non contengano dati sensibili.
- 5 test Playwright in Chrome headless con autenticatore virtuale, contro il Worker di BackendBalilla su D1 locale: singolo completo con Elo, condivisione e revoca; doppio con tre inviti, un dissenso su quattro e annullamento del risultato; risposta persa dopo la firma; recupero; associazione di un secondo dispositivo.
- Il singolo è passato anche attraverso `wrangler pages dev` con la Pages Function e il Service Binding verso il Worker locale. Verificati `200` sulle opzioni di login, `401` su `/v1/me` senza sessione, fallback SPA, CSP e cache del service worker limitata agli asset.

### Da completare

- Collaudo su telefoni fisici secondo la [checklist](docs/HUMAN_TESTING.md): fotocamera, passkey della piattaforma, installazione e app dalla Home, aggiornamenti, VoiceOver e TalkBack. Matrice di compatibilità e versioni minime.
- Configurazione Cloudflare del pilota secondo la [guida](docs/CLOUDFLARE.md): progetto Pages, Service Binding, rate limit con `CF-Connecting-IP` reale, assenza di accesso diretto al Worker. Le verifiche dopo il deploy sono automatizzate da `tools/verify-pilot.sh`, provato in locale con `wrangler pages dev` e il Worker.
- Protezioni del ramo `main`, approvazione delle bozze legali e [audit per l'apertura pubblica](docs/PUBLIC_RELEASE.md).

## Sviluppo

Node.js 22 o superiore. Repository, font, librerie e strumenti esterni usati sono elencati in [docs/RISORSE_ESTERNE.md](docs/RISORSE_ESTERNE.md).

```sh
npm ci
npm run mock       # backend sintetico del contratto pubblico su :8787 (oppure il Worker di BackendBalilla)
npm run dev        # http://localhost:5173, /v1 inoltrato a :8787
npm test           # test unitari, incluso il confronto tra client e contratto
npm run build      # controllo dei tipi e bundle in dist/
npm run test:e2e   # end-to-end contro il backend su :8787
```

Il build e i test non richiedono il codice di BackendBalilla. Il contratto pubblico è in [`contract/v1.json`](contract/v1.json) e [docs/API.md](docs/API.md). Il mock sintetico in `mock/` lo implementa senza dati reali e senza verifica delle firme.

### CI

| Workflow | Contenuto |
| --- | --- |
| [Frontend CI](.github/workflows/ci.yml) | PR e `main`: `npm ci`, type check di app e Pages Function, test unitari, build con build ID di CI, controlli sul bundle, artefatto con `SHA256SUMS`, end-to-end contro il mock, `npm audit` e ricerca di segreti con gitleaks in tutta la cronologia. Nessun segreto. |
| [Frontend security](.github/workflows/security.yml) | Ogni lunedì: audit npm e ricerca di segreti. |
| [Frontend release](.github/workflows/release.yml) | Manuale su `main`: prova senza pubblicazione oppure bozza di prerelease GitHub con artefatti e checksum, solo con lo SHA approvato dal proprietario. Nessun deploy. |
| [Frontend preview](.github/workflows/preview.yml) | Anteprime delle PR su Pages con mock nel browser, disattivate finché il proprietario non imposta `PREVIEWS_ENABLED` e le credenziali. |

I test contro il Worker reale fanno parte della CI privata di BackendBalilla. Clonano FrontEndBalilla e ne eseguono gli end-to-end, quindi questa repository non contiene credenziali né artefatti del backend.

[Guida di sviluppo UI](docs/USER_FLOWS.md) · [Avvio locale](docs/LOCAL_DEVELOPMENT.md) · [Architettura](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Decisione PWA](docs/adr/0001-pwa.md) · [Framework](docs/adr/0002-framework-pwa.md)

## Requisiti condivisi

- Identità giocatore permanente, alias pubblico e profilo privato facoltativo. Accesso tramite passkey o chiave del dispositivo su Android. Recupero con codice e associazione assistita dei dispositivi.
- Partite 1v1 e 2v2 con inviti QR temporanei per squadra e posto. Ogni giocatore firma la propria dichiarazione. Il backend determina consenso, registrazione del risultato ed Elo globale.
- Riconoscimento obbligatorio di una buona giocata dell'avversario, propri autogol e segnalazione facoltativa del campo. Le metriche accessorie restano distinte dal rating.
- Storico, classifica e condivisioni revocabili in sola lettura. Chi riceve un link può consultarlo senza account.
- Budget infrastruttura 0 EUR. Le richieste API passano dal dominio di FrontEndBalilla al Worker interno, con D1 e segreti gestiti da BackendBalilla. Acquisti e pubblicazione richiedono l'autorizzazione del proprietario.

Le modifiche seguono la [governance InitRepo](https://github.com/matiz311/InitRepo) e le [regole del repository](AGENTS.md).
