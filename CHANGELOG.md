# Changelog

Formato basato su [Keep a Changelog](https://keepachangelog.com/it/1.1.0/), versioni secondo [Semantic Versioning](https://semver.org/lang/it/). Regole in [VERSIONING_POLICY.md](VERSIONING_POLICY.md):

- **MINOR**: richiede le sezioni **Sintesi**, **Funzionalità**, **Correzioni** e **Limiti**.
- **PATCH**: richiede **Correzioni** e **Limiti e verifica**.

Il testo di ogni sezione diventa la descrizione della GitHub Release `vX.Y.Z`. Le note per i giocatori, mostrate anche nell'app, sono in [RELEASE_NOTES.it.md](RELEASE_NOTES.it.md).

## [Unreleased]
Candidata sopra la 0.3.0 non pubblicata: da integrare nella 0.3.0 o in una 0.4.0, a scelta del proprietario.

### Sintesi
Nuova interfaccia «Tavolo» ispirata alle app di scacchi, con i colori del sito, e gol contestati al tavolo ([DESIGN.md](DESIGN.md), [ADR 0007](docs/adr/0007-gol-contestati.md)).

### Funzionalità
- Collegamento automatico e riconnessione del segnapunti dopo l’ingresso in partita. QR unico facoltativo per il doppio e condivisione degli inviti singoli. Richiede il servizio dell’[ADR 0008](docs/adr/0008-collegamento-automatico.md).
- **Tema e navigazione:**
  - tema unico color panno, font del sito serviti dall'app;
  - icone in un solo set e barra in basso con icone;
  - pulsanti Indietro, Condividi e avatar da 48 px.
- **Segnapunti come un tavolo:**
  - avversari sopra e la tua squadra sotto, numeri grandi;
  - pallottoliere a 10 palline con un blocco «10» ogni dieci gol;
  - «Palla partita», «Ai vantaggi», «Vantaggio» e «Vince»: partita a 10, dal 9 pari vince chi va avanti di 2.
- **Chiudi il segnapunti** a partita vinta: il tabellone si ferma su tutti i telefoni. Firme e accordo restano obbligatori.
- **Gol contestati (P2P v3):**
  - la squadra che subisce un gol lo contesta una volta, chi l'ha segnato lo conferma o lo annulla;
  - elenco «Gol della partita» con l'esito di ogni contestazione;
  - registro sul telefono per partita e per giocatore, con i totali nel Profilo.
- **Gioca:** Singolo e Doppio con un solo tocco, partite in corso con il tempo rimasto, ultime partite con vittoria o sconfitta e variazione di Elo.
- **Classifica** con righe alterne e la tua riga evidenziata; **Profilo** con l'Elo, il grafico e i gol contestati.

### Correzioni
- Colori di squadra come testo piccolo con contrasto ≥ 4,5:1.
- «Esci» rispetta la dimensione minima del bersaglio.

### Limiti
- La regola del 10 è solo una guida: la dichiarazione accetta ogni risultato valido per il server.
- Le contestazioni restano sul telefono; il salvataggio sul server è solo una proposta dell'ADR 0007.
- Il protocollo P2P passa da v2 a v3: tutti i telefoni di prova devono usare questa candidata.
- Il nuovo collegamento richiede internet per la negoziazione e un percorso diretto per i gol. Verifiche della candidata nel README.

### Adattabilità e dichiarazione a passi (19/12/2026, segnalazioni dal telefono Huawei)
- **Schermata partita adattabile:**
  - il tavolo e i numeri si adattano all'altezza dello schermo e al testo di sistema ingrandito, «Gol» resta in vista;
  - le palline si restringono sugli schermi stretti e i nomi lunghi si accorciano;
  - in orizzontale e sui tablet il tavolo sta a sinistra e i pulsanti a destra.
- Su Android 15 una fascia color panno sotto la barra di stato impedisce al contenuto di passarci sotto scorrendo.
- **Collegamento dei telefoni** mostrato sopra i pulsanti, con nome e stato su due righe. «Gol» disattivato neutro e tratteggiato. L'etichetta «la tua» non va più a capo.
- **Annulla la partita in corso**, anche dal segnapunti: con una conferma il server la annulla per tutti (`contest` su `pending`, contratto invariato), il tabellone si ferma su tutti i telefoni e l'Elo non cambia.
- **Dichiarazione a passi** ([ADR 0009](docs/adr/0009-commenti-giocatori.md), proposta):
  - prima il risultato, poi un commento facoltativo alla volta (compagno, poi avversari), riepilogo e firma;
  - tre commenti pronti per ogni giocatore;
  - il server accetta ancora un solo commento obbligatorio su un avversario: parte il primo scritto, oppure «Nessun commento.»; gli altri restano sul telefono.

## [0.3.0] - 2026-12-13
### Sintesi
Partita in diretta senza server: un segnapunti con gol e autogol a un tocco viaggia direttamente tra i telefoni del tavolo, collegati con i QR ([#6](https://github.com/matiz311/FrontEndBalilla/issues/6), [ADR 0006](docs/adr/0006-segnapunti-peer-to-peer.md)). La schermata della partita si aggiorna da sola.

### Funzionalità
- **Collegamento diretto tra i telefoni** (`src/lib/p2p/`):
  - WebRTC con canale dati cifrato e `iceServers` vuoto: nessun server di segnalazione, STUN o TURN;
  - offerta e risposta in due QR da circa 200 caratteri (scansione reciproca), con il testo del codice per chi non può inquadrare;
  - il telefono dell'autore è il centro della stella: un collegamento nel singolo, tre nel doppio;
  - servono la stessa Wi‑Fi o l'hotspot di un telefono, non internet.
- **Segnapunti** (`src/components/LiveScore.tsx`):
  - tabellone grande con i colori delle squadre e animazione a ogni gol, anche degli altri;
  - «Gol!» per la propria squadra e «Autogol», che dà il gol agli avversari e lo conta tra i propri;
  - «Annulla il mio ultimo tocco», «Correggi il punteggio» e vibrazione al tocco.

  Ogni gol ha un identificativo ed è contato una sola volta, con ordine deciso dal telefono dell'autore. Il marcatore è il giocatore del telefono che lo registra. La prima firma blocca il tabellone su tutti i telefoni. Il telefono dell'autore funziona anche da solo.
- **Dichiarazione precompilata** con punteggio e autogol del giocatore. Resta privata e firmata. Consenso ed Elo usano solo le dichiarazioni, e il punteggio non viene mai inviato al server.
- **Stato della partita senza «Aggiorna»** (`src/lib/match-sync.ts`). Il dettaglio sul server (roster, firme, esito) si rilegge da solo:
  - ogni 5 s mentre la squadra si forma;
  - poi ogni 15 s, o 60 s con un collegamento attivo;
  - subito quando un altro telefono segnala una firma o una contestazione sul collegamento diretto (`hint`), al ritorno in primo piano o della rete.

  Una lettura alla volta, solo in primo piano e con rete, con rallentamento dopo gli errori.

### Correzioni
- Conferma del tocco dal centro, recupero alla riconnessione con lo stesso identificativo, segnalazione del rifiuto e alternativa di verifica manuale. Un nuovo tocco dello stesso ospite e la firma attendono la conferma di quello precedente. Protocollo P2P v2 della candidata 0.3.0: installare la stessa candidata su tutti i telefoni.
- Il controllo periodico della partita mostrava «Attendere…» sul pulsante «Aggiorna» ogni 5 secondi e un errore rosso a ogni lettura fallita. Ora le letture in background sono silenziose.
- Il controllo continuava offline o in secondo piano e non rallentava dopo gli errori.
- Durante il gioco il modulo non mostra più l'errore «Due numeri interi diversi» per la parità proposta dal segnapunti.
- End-to-end:
  - i test della partita non premono più «Aggiorna» e attendono l'allineamento automatico (`SYNC`);
  - nuovi test con WebRTC reale e server bloccato durante i gol, nel singolo e nel doppio a stella;
  - `linkPhones` scambia i codici dei QR come testo.

### Limiti
- Rete locale comune obbligatoria: le Wi‑Fi con isolamento dei client bloccano il collegamento (usare l'hotspot). Su reti diverse, per esempio due telefoni sui dati mobili, il collegamento non è possibile senza un server STUN o TURN, escluso per decisione.
- Due scansioni per ogni telefono da collegare. Se Android sospende l'app il collegamento può cadere e si rifà con i QR, senza perdere il punteggio.
- La risoluzione mDNS degli indirizzi locali è verificata solo tra contesti Chromium: da provare sui telefoni (prova 22 di docs/HUMAN_TESTING.md).
- Il segnapunti sul server della BackendBalilla #36 non è usato: contrasta con la decisione del proprietario.

## [0.2.7] - 2026-12-13
### Correzioni
- **#25 — Link e QR non aprono più il sito del server.** Decisione del proprietario del 13/12/2026: il sito del server del pilota non è pubblico e serve solo per `/v1` e `/.well-known`.
  - I link di invito, di nuovo dispositivo e di condivisione puntano al sito del progetto: `https://matiz311.github.io/FrontEndBalilla/invito/#token` (e `dispositivo/`, `condiviso/`). Il token resta nel frammento, che il browser non invia.
  - Le pagine del sito aprono l'app con un intent Android `balilla://invito?t=…`. Se l'app manca tornano alla pagina con `?app=0` e spiegano come installarla. La pagina di condivisione mostra la vista in sola lettura leggendo `GET /v1/shared` (BackendBalilla ADR 0021).
  - L'app riceve i link `balilla://invito`, `dispositivo` e `condiviso` (filtro intent in `AndroidManifest.xml`, `src/native/deep-link.ts`, test unitario). Lo scanner interno accetta sia i QR nuovi sia quelli delle versioni precedenti.
- Informativa privacy: alias, Elo e partite del giorno sono visibili a chiunque sul sito del progetto (classifica e partite di oggi).
- Contratto `/v1`: `GET /v1/public/board` (BackendBalilla ADR 0021), con il client `publicBoard()` e il mock. Serve al sito del progetto senza account.
- Dopo ogni release il workflow Publish avvia il workflow Site su `main`, che aggiorna il sito del progetto con le note e l'APK della nuova versione.
- Segnalazioni: i problemi segnalati nel collaudo si tracciano come issue con etichetta `segnalazione` (AGENTS.md). Le segnalazioni dalla 0.2.1 alla 0.2.6 sono registrate nelle issue #17-#24.

### Limiti e verifica
- Se il browser blocca l'apertura automatica dell'app, resta il pulsante «Apri in Balilla». Su iPhone e computer la pagina invita ad aprire il link dal telefono Android.
- Il sito del progetto non può dichiarare App Links (servirebbe `/.well-known` alla radice di `matiz311.github.io`): l'app si apre tramite l'intent e non direttamente dalla fotocamera.
- Da verificare sul telefono: QR inquadrato con la fotocamera con e senza l'app installata, scanner interno, link di nuovo dispositivo e di condivisione.

## [0.2.6] - 2026-12-13
### Correzioni
- **#6/#7 — Durata della partita** ([BackendBalilla ADR 0020](https://github.com/matiz311/BackendBalilla/pull/27)), decisione del proprietario del 13/12/2026:
  - **10 minuti** per completare la squadra;
  - nessun limite per giocare: la partita si chiude **30 minuti dopo l'ultima modifica**;
  - **15 minuti** per le altre firme dopo la prima.
- L'app segnala le modifiche con `POST /v1/matches/{id}/activity` (nuova route del contratto, con mock e test di contratto): apertura della partita e modifica del punteggio, al massimo una volta al minuto. Allo scadere sullo schermo la stessa richiesta fa chiudere subito la partita al server.
- **Storico:** le partite scadute e annullate, senza risultato, sono nascoste, con il pulsante «Mostra anche le partite scadute e annullate» (richiesta del proprietario del 13/12/2026).
- La scheda della partita spiega la scadenza della fase in corso. «Gioca» mostra le partite viste aperte e poi chiuse dal server (scadute, annullate, contestate o confermate), con «Ho capito». L'app ricorda quali partite ha visto aperte. La PWA lo tiene solo in memoria e non scrive nulla nel browser (test «nessun dato sensibile nelle cache»).

### Limiti e verifica
- L'avviso arriva quando un giocatore apre l'app, non come notifica push: servirebbe un servizio esterno (Firebase Cloud Messaging) da decidere.
- Senza punteggio in tempo reale l'attività è solo l'uso della partita nell'app. Una partita giocata senza toccare il telefono per più di 30 minuti viene chiusa.

## [0.2.5] - 2026-12-13
### Correzioni
- **#7 — Aggiornamenti e rete lenta o assente:**
  - controllo di `update.json` con timeout di 15 s;
  - download e installazione con timeout di 4 minuti e controllo che lo stato «in corso» non resti appeso;
  - errori di rete con banner «Riprova» e nuovo tentativo automatico dopo 1, 5, 15 e 30 minuti;
  - un controllo manuale riprova subito;
  - un errore non blocca più gli aggiornamenti successivi (PR #8).
- **#7 — Partita non iniziata:** «Annulla questa partita» per le partite `invited` e `paired`. Il server la chiude per tutti e revoca gli inviti ([BackendBalilla #25](https://github.com/matiz311/BackendBalilla/pull/25)).
- **#7 — QR perso:** «Mostra QR di invito» crea un nuovo invito anche se il precedente è ancora attivo, per esempio dopo un riavvio dell'app. Il messaggio di conflitto ora riguarda solo gli inviti di altri giocatori. Il mock sintetico segue le stesse regole.
- **Finestra della partita più breve:** l'app crea le partite con `ttlMs` di 30 minuti invece dei 60 predefiniti dal server (decisione del proprietario del 13/12/2026).
- Nell'app il banner di aggiornamento dice che si resta collegati, invece di chiedere di accedere di nuovo.

### Limiti e verifica
- Dal collaudo sul Samsung: l'aggiornamento alla 0.2.3 era rimasto fermo fino al riavvio dell'app, e una partita in attesa non si poteva chiudere né invitare di nuovo.
- I test end-to-end sul mock coprono nuovo QR e annullamento. Il comportamento con rete assente va verificato sul telefono.
- Una finestra di 30 minuti comprende inviti, partita e firme: va valutata con partite vere.

## [0.2.4] - 2026-12-13
### Correzioni
- **#7 — Doppio «Copia link»:** nella WebView di Android `navigator.share` non esiste, quindi `ShareButton` ripiegava su un secondo «Copia link» accanto a quello già presente nella partita e nello storico. Ora:
  - l'app usa la condivisione di Android (`@capacitor/share`, caricato solo nell'app);
  - la PWA usa Web Share dove disponibile;
  - senza condivisione resta un solo «Copia link» (PR #8).

### Limiti e verifica
- Segnalato dal collaudo sul Samsung (Android 17) con la 0.2.2. La condivisione di Android è da verificare sul telefono.

## [0.2.3] - 2026-12-13
### Correzioni
- **#3/#7 — Aggiornamento bloccato da una dichiarazione mai firmata:**
  - la bozza in memoria di una dichiarazione restava un'operazione critica anche dopo la scadenza della partita, quindi il banner mostrava «In attesa…» per sempre;
  - ora la bozza dura quanto la raccolta delle dichiarazioni (`expiresAt` della partita), scade da sola con un timer e si cancella appena la partita è firmata, scaduta, confermata o contestata;
  - lo stesso difetto valeva per la PWA;
  - ci sono test unitari su scadenza e timer (PR #8).

### Limiti e verifica
- Trovato sul Samsung (Android 17) con la 0.2.1: partita scaduta alle 04:47 con due bozze non firmate, aggiornamento alla 0.2.2 rimandato. Un'app ferma in quello stato si sblocca chiudendola del tutto e riaprendola.
- Prova del punteggio discordante in singolo ancora da eseguire con la firma corretta (0.2.2 o successive).

## [0.2.2] - 2026-12-13
### Correzioni
- **#7 — Accesso e firma con passkey nell'app:** le richieste di autenticazione al plugin nativo ora includono `mediation: 'optional'`. Senza questo campo `@capgo/capacitor-passkey` le trattava come registrazioni e falliva prima di aprire Android (`TypeError` su `rp.id`). Ne erano colpiti accesso, firma delle dichiarazioni, contestazioni e approvazione dei dispositivi. C'è un test di regressione con il costruttore di richieste del plugin (PR #8).
- **#7 — Diagnosi:** nell'app un errore imprevisto mostra nome e messaggio, per le segnalazioni dei tester.

### Limiti e verifica
- Su due telefoni reali (Samsung Android 17, Xiaomi Android 16) registrazione e creazione della partita riuscivano, mentre la firma falliva sempre. La correzione va verificata sugli stessi telefoni.
- `assetlinks.json` con `handle_all_urls` è pubblicato dal 13/12/2026: dopo la correzione la passkey si crea anche sullo Xiaomi.

## [0.2.1] - 2026-12-13
### Correzioni
- **#7 — Identità dell'app:** icona adattiva, icone classiche e schermata di avvio di Balilla al posto di quelle generiche di Capacitor (PR #8).
- **#7 — Passkey native:** gli errori del Credential Manager mostrano il codice DOM e il messaggio di Android, per esempio `UnknownError` o `NotAllowedError`, invece del generico «Operazione non riuscita». `NotFoundError` ha un messaggio dedicato (PR #8).
- **#7 — Release:** pubblicazione automatica dal ramo `release/app`, con tag `vX.Y.Z`, note tratte da questo file e verifica della chiave di firma rispetto ad `assetlinks.json` (decisione del proprietario del 13 dicembre 2026).

- **#7 — Passkey su Android:** `assetlinks.json` dichiara anche `delegate_permission/common.handle_all_urls`, come nell'esempio di Google per il Credential Manager. Su uno Xiaomi con il Gestore delle password di Google la registrazione falliva con `DataError: RP ID cannot be validated`. Il file è servito dal sito, quindi la correzione non richiede una nuova versione dell'app.

### Limiti e verifica
- La creazione di una passkey non va a buon fine su uno Xiaomi con Android 16 e Gestore delle password di Google. Con questa versione l'errore diventa leggibile, ma la causa non è ancora corretta.
- Il workflow Android compila e verifica la firma. Restano da collaudare sul telefono l'aggiornamento senza finestra da 0.2.0 a 0.2.1 e la riapertura dopo l'aggiornamento.
- APK firmato con la chiave del progetto, non distribuito tramite Google Play.

## [0.2.0] - 2026-12-13
### Sintesi
Prima versione dell'app Android. Lo stesso codice della PWA 0.1.0 è racchiuso con Capacitor in un'app firmata con la chiave del progetto. La sessione resta salvata e l'app si aggiorna da sola dalle release di FrontEndBalilla ([ADR 0004](docs/adr/0004-app-android.md)). Il contratto `/v1` non cambia. Il backend accetta l'origine delle passkey dell'app con `BALILLA_APP_ORIGINS` ([BackendBalilla #24](https://github.com/matiz311/BackendBalilla/pull/24)).

### Funzionalità
- Progetto Android `io.github.matiz311.balilla` (Capacitor 9, minSdk 26, targetSdk 37), con `versionCode` ricavato da SemVer (#7, PR #8).
- Passkey con il Credential Manager di Android (`@capgo/capacitor-passkey`) e `/.well-known/assetlinks.json` su `bou5p2d.pages.dev` (#7).
- Sessione persistente nell'archivio protetto dal Keystore. La passkey resta obbligatoria per accesso, firme e autorizzazioni (#7).
- Aggiornamento dall'app (#7):
  - legge `update.json` dell'ultima release;
  - verifica host, dimensione e SHA-256 dell'APK;
  - installa con `PackageInstaller` e `USER_ACTION_NOT_REQUIRED` fuori dalle operazioni critiche.
- Workflow Android con APK firmato come artefatto di ogni build (#7).

### Correzioni
- Un invito della propria partita, o di una partita già accettata, mostra «Sei già in questa partita» con il pulsante per aprirla, invece di «Invito scaduto, revocato o già usato». C'è un test end-to-end (#6).
- Il timeout delle chiamate API vale anche per i trasporti che ignorano `AbortSignal` (#7).

### Limiti
- Solo Android: iPhone è sospeso per mancanza di dispositivi Apple.
- Le passkey create sul sito non valgono nell'app. Bisogna registrarsi di nuovo o usare il codice di recupero.
- Collaudo reale su un Samsung con Android 17:
  - riusciti recupero, partita, invito e contestazione;
  - non verificati l'aggiornamento silenzioso e la fotocamera per i QR.

## [0.1.0] - 2026-12-12
### Sintesi
Prima versione, solo web: PWA installabile da browser, pubblicata sul pilota Cloudflare `bou5p2d.pages.dev` il 12 dicembre 2026. È l'ingresso pubblico `/v1` verso il Worker interno di BackendBalilla tramite Service Binding.

### Funzionalità
- Accesso con passkey, codice di recupero, associazione di un secondo dispositivo e profilo privato facoltativo cifrato sul server.
- Partite singole e doppie:
  - inviti QR per posto;
  - dichiarazione del risultato firmata con passkey;
  - contestazione e rilettura della propria dichiarazione dopo una risposta persa.
- Storico, variazioni Elo e classifica globale, con link in sola lettura revocabili.
- Aggiornamenti dall'app con service worker per build, `/version.json`, «Aggiorna ora» e «Più tardi», differimento durante le operazioni critiche ([ADR 0003](docs/adr/0003-aggiornamenti-in-app.md)).
- Pages Function per `/v1/*`, intestazioni di sicurezza e CSP. Contratto pubblico `contract/v1.json` e mock sintetico per la CI.

### Correzioni
- Nessuna: prima versione.

### Limiti
- Sessione solo in memoria: ricaricando la pagina si accede di nuovo.
- Privacy e condizioni d'uso sono bozze.
- Collaudo su due telefoni reali il 12 e 13 dicembre 2026: registrazione, partita e QR riusciti.
