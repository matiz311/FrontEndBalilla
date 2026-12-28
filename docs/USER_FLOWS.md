# Guida di sviluppo UI per Android e iPhone

Il primo rilascio di Balilla è una PWA mobile-first in TypeScript. La UI deve permettere di entrare con passkey, giocare una partita singola o doppia, firmare il proprio risultato e consultare lo storico e la classifica Elo globale. Il Worker è la fonte per identità, stato partita, consenso e rating. Questa guida si basa sulla candidata backend 0.1.0 al commit `9ee0c03`. [Contratto HTTP /v1][api]

Nel pilota, usare percorsi relativi `/v1` sullo stesso host HTTPS della PWA. Il progetto Pages di FrontEndBalilla inoltra le richieste al Worker interno. [Architettura di deploy](ARCHITECTURE.md#ingresso-https)

## Schermate e navigazione

Dopo l'accesso, usare quattro destinazioni principali come base del design. Inviti, partite e condivisioni devono avere una schermata di ingresso raggiungibile anche da un link esterno.

| Destinazione | Contenuto e azione principale | Dati da mostrare |
| --- | --- | --- |
| Accesso | Accedi con passkey, crea account, recupera account o associa dispositivo | Alias pubblico e campi del profilo privato facoltativi durante la registrazione |
| Gioca | Nuova partita, scansiona o incolla invito, riprendi una partita aperta | Formato, posti per squadra, alias dei partecipanti, scadenza, azione successiva |
| Dettaglio partita | Invita, accetta, dichiara il risultato, verifica l'esito o contesta quando disponibile | Squadre A e B, risultato ufficiale quando presente, stato della propria firma |
| Storico | Consulta le partite e le variazioni Elo, apri un dettaglio, condividi | Data, formato, risultato/stato e variazioni fornite dal server |
| Classifica | Consulta e condividi la classifica globale | Alias e Elo con paginazione |
| Profilo | Visualizza profilo, trasferisci passkey, gestisci i link condivisi ed esci | Alias, dati privati del titolare e scadenza dei link attivi |
| Link condiviso | Consulta la proiezione ricevuta senza accesso | Partita, storico o classifica in sola lettura |

Mostrare titolo, stato in testo e azione principale sulla stessa schermata. Tenere le azioni raggiungibili con una mano e visibili sopra tastiera e area di sistema. Usare etichette esplicite per i campi, focus visibile, messaggi annunciabili dagli screen reader e testo anche quando lo stato ha un colore. Conservare il contenuto del modulo in memoria durante un errore recuperabile. [WCAG 2.2][wcag] · [Aree sicure dello schermo][safearea]

## Identità, accesso e recupero

Inviare `Content-Type: application/json` per ogni `POST`, incluso `{}` per i body vuoti. Il limite per body è 32 KiB. I timestamp del server sono in millisecondi Unix. Le viste autenticate e le relative azioni usano `Authorization: Bearer session.…`. Per il primo incremento, conservare il token e la sua scadenza in memoria. Riportare l'utente all'accesso su sessione scaduta, logout o riapertura a freddo.

| Flusso | Chiamate API e passaggio UI |
| --- | --- |
| Registrazione | `POST /v1/auth/signup/options` con `{alias}`, creazione passkey con `navigator.credentials.create()`, poi `POST /v1/auth/signup/verify` con `{response, profile?}`. `firstName` e `lastName` sono facoltativi e privati. |
| Accesso | `POST /v1/auth/login/options` con `{}`, richiesta passkey con `navigator.credentials.get()`, poi `POST /v1/auth/login/verify` con `{response}`. |
| Recupero | `POST /v1/auth/recovery/options` con `{recoveryCode}`, creazione nuova passkey, poi `POST /v1/auth/recovery/verify` con `{recoveryCode, response}`. Il recupero revoca credenziali e sessioni precedenti e genera un nuovo codice. |
| Profilo e uscita | `GET /v1/me` restituisce `playerId`. `GET /v1/me/profile` restituisce alias e profilo privato del titolare, oppure `profile: null`. `POST /v1/auth/logout` con `{}` revoca la sessione corrente. Svuotare lo stato locale all'uscita. |

Registrazione e recupero mostrano il codice una volta e offrono un'azione per copiarlo e conservarlo in un luogo sicuro. L'alias è visibile agli altri giocatori. Le chiavi private restano gestite dall'autenticatore.

Usare un adattatore WebAuthn condiviso tra i flussi. Per le opzioni complete, convertire gli oggetti JSON con `PublicKeyCredential.parseCreationOptionsFromJSON()` o `parseRequestOptionsFromJSON()` e serializzare la credenziale con `toJSON()`, dove disponibili. Dove i metodi JSON non sono disponibili, usare un adattatore collaudato sui browser supportati. Far partire la richiesta di passkey da un'azione esplicita, mantenere il contesto della schermata in caso di annullamento e ottenere nuove opzioni prima del nuovo tentativo. [WebAuthn][webauthn]

### Associazione di un secondo dispositivo

1. Sul dispositivo autorizzato, chiamare `POST /v1/auth/transfer/start` con la sessione. Mostrare il link o QR con il token e la scadenza di cinque minuti.
2. Sul nuovo dispositivo, chiamare `/candidate/options` con `{transferToken}`. Creare la passkey e inviare `{transferToken, response}` a `/candidate/verify`. Mostrare l'impronta `candidateKeySha256`.
3. Sul dispositivo autorizzato, chiamare `/approve/options` con token e sessione. Confrontare l'impronta ricevuta con quella sull'altro schermo. Dopo conferma esplicita, richiedere la passkey con le opzioni `publicKey` e inviare `{transferToken, candidateKeySha256, response}` a `/approve/verify` con sessione.
4. Sul nuovo dispositivo, chiamare `/proof/options` con il token e usare la nuova passkey per inviare `{transferToken, response}` a `/proof/verify`. Completato il flusso, accedere normalmente con la nuova passkey. Anche la credenziale precedente resta utilizzabile.

I percorsi abbreviati sono tutti `POST` sotto `/v1/auth/transfer`. Per aggiornare la vista o recuperare da un timeout, usare `/status` con il token e rappresentare `awaiting_candidate`, `awaiting_approval`, `awaiting_proof` e `completed`. Sul dispositivo autorizzato, `/revoke` chiude una richiesta ancora aperta. [Trasferimento passkey][transfer]

## Creazione partita e inviti QR

1. In **Gioca**, scegliere `1v1` o `2v2`. Chiamare `POST /v1/matches` con `{format, requestId}`. Generare un ID per azione, per esempio con `crypto.randomUUID()`, e riusarlo con gli stessi parametri dopo un esito di rete incerto.
2. Mostrare il roster da `GET /v1/matches/{matchId}` raggruppato per squadra. L'autore occupa `A/0`. Il singolo ha un invito per `B/0`. Il doppio prevede un invito per il compagno `A/1` e due per gli avversari `B/0` e `B/1`.
3. Per ogni posto libero, l'autore chiama `POST /v1/pairings` con `{matchId, team, slot}`. Mostrare un QR temporaneo con link e token opaco nel fragment. Mostrare la scadenza ricevuta dal server e offrire **Copia invito** e la revoca.
4. Chi riceve l'invito accede, se necessario, e chiama `POST /v1/pairings/inspect` con `{pairingToken}`. Mostrare alias di chi ha invitato, formato, squadra, posto e scadenza. Su **Accetta invito**, chiamare `POST /v1/pairings/accept` con lo stesso body. Ogni token ammette una sola accettazione. Se la risposta di accettazione si perde, rileggere il dettaglio con il `matchId` ottenuto nell'anteprima dell'invito. `POST /v1/pairings/revoke` consente all'autore di revocare un invito.
5. Rileggere il dettaglio dopo accettazione, ritorno in primo piano e ripristino della rete. `invited` identifica la partita appena creata e `paired` il roster parziale. Il server passa a `pending` quando tutti hanno accettato. La scadenza della partita parte dalla creazione. Offrire **Aggiorna** nelle schermate in attesa.

Aprire la fotocamera da **Scansiona QR** e chiudere lo stream all'uscita. Offrire **Incolla invito** anche con permesso negato o fotocamera indisponibile. Collaudare la decodifica QR sui due sistemi. `BarcodeDetector` da solo copre solo i browser che lo espongono. [Accesso alla fotocamera][camera] · [Compatibilità di BarcodeDetector][barcode]

## Dichiarazione e conferma

Mostrare **Dichiara risultato** quando il dettaglio è `pending`, la raccolta è aperta e `submittedByMe` è falso. Ogni giocatore dichiara indipendentemente. Mantenere le etichette squadra A e squadra B coerenti tra roster, form e riepilogo, anche per chi gioca in B.

| Campo nel form | Valore inviato |
| --- | --- |
| Risultato | `score: [A, B]`, due interi distinti tra 0 e 99, nell'ordine delle squadre |
| Commenti sui giocatori | Uno per volta e facoltativi: prima il compagno, poi gli avversari, con tre commenti pronti. Finché il contratto non cambia ([ADR 0009](adr/0009-commenti-giocatori.md)), parte come `praisedPlayer`/`praise` il primo commento su un avversario, oppure «Nessun commento.». Gli altri restano sul telefono (`src/lib/comments-log.ts`) |
| Miei autogol | `ownGoals`, intero tra 0 e 99 |
| Problema del campo | `tableIssue`, testo facoltativo fino a 500 caratteri |

0. Il form procede per passi: **Risultato** (punteggio, autogol, problema del campo), **un commento per giocatore**, **Riepilogo**, **Firma**. Ogni passo porta in vista il proprio titolo e gli dà il focus.
1. Mostrare il riepilogo prima di chiedere la firma. `POST /v1/matches/{matchId}/submissions` con `{input}` fissa la bozza sul server. Dopo questo passaggio, un contenuto diverso viene rifiutato con `409 state_conflict`. Il backend mantiene la bozza iniziale. Conservare lo stesso input in memoria per recuperare anche da una risposta persa di `/submissions`.
2. `/submissions` restituisce `challenge` base64url, `expiresAt`, `matchVersion`, `declarationSha256` e `summary`. Per questa firma la UI deve costruire le opzioni di `navigator.credentials.get()` dai byte della challenge, dal RP ID configurato e da `userVerification: "required"`. Usare la stringa originale della challenge in `POST /v1/matches/{matchId}/confirm` con `{challenge, assertion}`.
3. Dopo la conferma mostrare **Dichiarazione inviata**. Se `finalizationStatus` è `retry_required`, la firma è salvata e la finalizzazione sarà ritentata dal Worker. Mostrare l'attesa e ricaricare il dettaglio.
4. Se la risposta di `/confirm` si perde, rileggere il dettaglio con la stessa sessione. `submittedByMe: true` conferma che la firma è salvata. Se il flag è falso e la raccolta è ancora aperta, proporre un tentativo con lo stesso input e una nuova challenge. Una verifica firmata già inviata va riconciliata con il server prima di qualunque nuovo tentativo.

| Stato della partita | Comportamento della schermata |
| --- | --- |
| `invited` / `paired` | Mostrare i posti occupati e quelli ancora da invitare o confermare. |
| `pending` | Mostrare il form se si può dichiarare e lo stato di attesa se la propria firma è salvata. |
| `confirmed` | Mostrare il punteggio ufficiale. In 1v1 coincidono le due dichiarazioni. In 2v2 servono tutte e quattro e almeno tre punteggi uguali. |
| `contested` | Spiegare che le dichiarazioni complete non raggiungono il consenso e l'Elo resta invariato. Si può creare una nuova partita da Gioca. |
| `expired` | Spiegare che la raccolta si è chiusa con dichiarazioni mancanti. |
| `cancelled` | Mostrare che la partita è stata chiusa prima di un risultato valido. |
| `voided` | Mostrare l'annullamento del risultato già registrato. Ricaricare le viste Elo dal server. |

Durante una partita `pending` lo stesso comando si presenta come **Annulla la partita in corso**, raggiungibile anche dal segnapunti. Dopo l'annullamento il tabellone si ferma su tutti i telefoni.

**Contesta** richiede una conferma esplicita del partecipante. `POST /v1/matches/{matchId}/contest` con `{}` può annullare una partita `pending` (`cancelled`) o un risultato `confirmed` (`voided`). In `contested` o `expired` può registrare la contestazione senza cambiare l'esito. Rileggere il dettaglio dopo l'operazione, anche in caso di conflitto. L'eventuale finestra temporale del pilota è una decisione aperta. [Gestione contestazioni][contest] · [Decisioni del pilota][pilot]

## Storico, classifica e condivisione

- **Storico** usa `GET /v1/me/matches` per le partite e `GET /v1/me/history` per le variazioni di rating, unite in una sola scheda «Partite» con il riepilogo delle amichevoli. Non mostrare le partite scadute o annullate (decisione del proprietario del 22/12/2026): restano nel database. **Classifica** usa `GET /v1/leaderboard` con sessione. Visualizzare i valori Elo a partire dai millesimi restituiti dal server.
- Le liste restituiscono `{items, nextCursor}`. Passare `nextCursor` come `cursor` alla pagina successiva della stessa vista e fermarsi a `null`. Una partita con `score: null` mostra il suo stato al posto del punteggio.
- `POST /v1/shares` con `{scope, subjectId?, ttlMs?}` crea il link. Gli scope sono `match`, `history`, `leaderboard`. Per `match`, `subjectId` indica una partita del titolare. `GET /v1/shares` elenca i link attivi e `DELETE /v1/shares/{shareId}` ne revoca uno. Offrire condivisione di sistema quando disponibile e **Copia link** come alternativa. [Web Share API][share-api]
- Il destinatario apre il link e la UI chiama `GET /v1/shared` con `Authorization: Bearer share.…`. La vista usa solo la proiezione consentita, con paginazione per storico e classifica. Mostrare **Link non disponibile** su `404` e offrire di chiedere un nuovo link a chi l'ha generato.

Acquisire i token di invito, trasferimento e condivisione dal fragment e rimuoverlo dall'indirizzo dopo la lettura. Tenere il token in memoria per completare il flusso. Per tornare dopo un ricaricamento completo, riaprire il link originale. Tenere credenziali, dati privati, testo delle dichiarazioni e risposte API fuori da log, analytics, storage persistente e cache.

## Caricamento, rete e conflitti

| Risposta o condizione | Azione UI |
| --- | --- |
| Richiesta in corso | Mostrare attività in corso e bloccare l'invio multiplo della stessa azione. |
| `400` | Usare `error.code` per un messaggio sul campo o sul passaggio interessato. |
| `401` | Su route protette, riprendere dall'accesso se la sessione è scaduta o revocata. Durante un flusso passkey mostrare l'errore nel contesto dell'operazione. |
| `403` o richiesta bloccata dal browser | In sviluppo, verificare origine ammessa e configurazione del backend. In UI mostrare un messaggio di connessione. |
| `404` | Mostrare risorsa o link non disponibile. Per un QR, proporre un nuovo invito. |
| `409` | Rileggere lo stato della risorsa e mostrare le azioni ancora valide. Una bozza immutabile richiede lo stesso input. |
| `429` / `503` | Mostrare attesa e consentire un nuovo tentativo controllato. |
| Offline o timeout | Conservare il form aperto, indicare le azioni che richiedono rete e rileggere lo stato al ritorno della connessione. Ogni firma riparte da una challenge valida e da un'azione dell'utente. |

## Installazione e collaudo

Fornire un manifest con `id`, `name`, `short_name`, `start_url`, `scope`, `display: "standalone"` e icone da 192 e 512 px, includendo un'icona maskable. In iPhone, guidare da Safari a **Aggiungi alla schermata Home** e **Apri come app web** quando disponibile. Su Android, guidare da Chrome al comando di installazione dal menu. Collaudare entrambe le modalità di apertura (browser e icona Home). Il service worker può memorizzare gli asset statici e una schermata offline generica. Le API usano la rete. [Manifest PWA][manifest] · [Installazione su iPhone][apple] · [Installazione su Android][android]

| Prova | Risultato atteso |
| --- | --- |
| Accesso, annullamento, recupero | La passkey apre la sessione. Annullando si può riprovare. Dopo il recupero il codice ruota e le vecchie credenziali risultano revocate. |
| Inviti QR e alternativa manuale | Si vede la squadra prima di accettare. La fotocamera si chiude all'uscita. Con permesso negato funziona l'invito incollato. Un invito scaduto, revocato o consumato produce uno stato comprensibile. |
| Singolo e doppio | Il punteggio viene confermato con due dichiarazioni concordi per 1v1 e con quattro dichiarazioni di cui almeno tre concordi per 2v2. Provare anche dissenso, scadenza e annullamento. |
| Perdita della risposta dopo la firma | La rilettura di `submittedByMe` evita una seconda richiesta di firma quando la prima è registrata. |
| Storico, classifica e condivisione | La paginazione carica le voci successive. Il link funziona senza login e diventa indisponibile dopo revoca. |
| Trasferimento Android ↔ iPhone | Il secondo dispositivo accede allo stesso account dopo approvazione e prova. Il primo continua ad accedere. Provare anche scadenza e revoca. |
| Installazione, ripresa e accessibilità | Browser e app dalla Home gestiscono link diretti, navigazione indietro, tastiera, testo ingrandito e cambi di rete. VoiceOver e TalkBack rendono leggibili stato e azioni. La cache contiene solo risorse statiche. |

Per ogni prova registrare modello, versione OS/browser, modalità di apertura ed esito, usando account e dati sintetici. Il Worker è stato verificato in D1 locale con passkey software. Fotocamera, installazione e passkey dei dispositivi richiedono ancora il collaudo fisico. Framework UI e versioni minime supportate si decidono dopo le prime prove. Per il pilota restano da concordare origine HTTPS, RP ID, finestra di contestazione e regole su testo libero, conservazione e cancellazione. [Setup locale](LOCAL_DEVELOPMENT.md) · [Roadmap frontend](ROADMAP.md) · [Pilota backend][pilot]

[api]: API.md
[transfer]: API.md#associazione-di-un-secondo-dispositivo
[contest]: API.md#semantica-essenziale
[pilot]: https://github.com/matiz311/BackendBalilla/issues/18
[webauthn]: https://www.w3.org/TR/webauthn-3/
[camera]: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
[barcode]: https://developer.mozilla.org/en-US/docs/Web/API/BarcodeDetector
[share-api]: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
[manifest]: https://developer.chrome.com/docs/lighthouse/pwa/installable-manifest/
[apple]: https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios
[android]: https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid
[wcag]: https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
[safearea]: https://developer.mozilla.org/en-US/docs/Web/CSS/env
