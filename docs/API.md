# API pubblica /v1

Contratto HTTP tra i client Android e web e il servizio Balilla, versione `0.1.0` dell'API `v1`. La fonte leggibile dalle macchine è [`contract/v1.json`](../contract/v1.json). Il client (`src/lib/api.ts`), il mock sintetico (`mock/`) e i test end-to-end la usano per verificare percorsi, autenticazione, chiavi dei body e campi delle risposte.

Il browser chiama `/v1` sullo stesso host della PWA. La Pages Function di FrontEndBalilla inoltra le richieste al servizio interno tramite Service Binding. Il servizio non ha indirizzi pubblici propri.

## Convenzioni

- I `POST` hanno `Content-Type: application/json` e un oggetto fino a 32 KiB, anche vuoto (`{}`). Chiavi non previste: `400 invalid_body`.
- L'autenticazione usa `Authorization: Bearer session.…` per le route con sessione e `Authorization: Bearer share.…` per la lettura dei link condivisi.
- Gli errori hanno la forma `{error: {code}}`. Stati: `400` input non valido, `401` sessione o passkey non valida, `403` origine non ammessa, `404` risorsa non disponibile, `409` conflitto di stato, `413` body troppo grande, `415` JSON richiesto, `429` troppe richieste, `503` servizio non disponibile.
- I tempi sono in millisecondi Unix. Le risposte usano `Cache-Control: no-store` salvo la bacheca pubblica restituita con successo (`public, max-age=30`).
- Le liste accettano `cursor` e `limit` in query e rispondono `{items, nextCursor}`. Il client passa `nextCursor` come `cursor` fino a `null`.
- Token di invito, trasferimento e condivisione viaggiano nel fragment dei link della PWA e nel body o nell'header delle richieste. Non vanno mai nella query string né nei log.


## Identità e sessione

| Metodo e percorso | Auth | Body | Risposta |
| --- | --- | --- | --- |
| `POST /v1/auth/signup/options` | — | `{alias}` | 200 · `challenge, rp, user` |
| `POST /v1/auth/signup/verify` | — | `{response, profile?}` | 201 · `accountId, sessionToken, expiresAt, recoveryCode` |
| `POST /v1/auth/login/options` | — | `{}` | 200 · `challenge` |
| `POST /v1/auth/login/verify` | — | `{response}` | 200 · `accountId, sessionToken, expiresAt` |
| `POST /v1/auth/recovery/options` | — | `{recoveryCode}` | 200 · `challenge, rp, user` |
| `POST /v1/auth/recovery/verify` | — | `{recoveryCode, response}` | 200 · `accountId, sessionToken, expiresAt, recoveryCode` |
| `POST /v1/auth/logout` | sessione | `{}` | 200 · `status` |
| `GET /v1/me` | sessione | — | 200 · `playerId` |
| `GET /v1/me/profile` | sessione | — | 200 · `playerId, alias, tag, profile, nextAliasChangeAt` |
| `POST /v1/me/alias` | sessione | `{alias}` | 200 · `alias, tag, aliasChangedAt, nextAliasChangeAt`. Una volta ogni 30 giorni, 409 `alias_cooldown` prima |

## Associazione di un secondo dispositivo

| Metodo e percorso | Auth | Body | Risposta |
| --- | --- | --- | --- |
| `POST /v1/auth/transfer/start` | sessione | `{}` | 201 · `transferToken, expiresAt` |
| `POST /v1/auth/transfer/status` | — | `{transferToken}` | 200 · `status, expiresAt` |
| `POST /v1/auth/transfer/candidate/options` | — | `{transferToken}` | 200 · `challenge, rp, user` |
| `POST /v1/auth/transfer/candidate/verify` | — | `{transferToken, response}` | 200 · `status, candidateKeySha256` |
| `POST /v1/auth/transfer/approve/options` | sessione | `{transferToken}` | 200 · `publicKey, candidateKeySha256` |
| `POST /v1/auth/transfer/approve/verify` | sessione | `{transferToken, candidateKeySha256, response}` | 200 · `status` |
| `POST /v1/auth/transfer/proof/options` | — | `{transferToken}` | 200 · `challenge` |
| `POST /v1/auth/transfer/proof/verify` | — | `{transferToken, response}` | 200 · `status` |
| `POST /v1/auth/transfer/revoke` | sessione | `{transferToken}` | 200 · `status` |

## Partite e inviti

| Metodo e percorso | Auth | Body | Risposta |
| --- | --- | --- | --- |
| `POST /v1/matches` | sessione | `{format, requestId, ttlMs?}` | 201 · `matchId, status` |
| `GET /v1/matches/{matchId}` | sessione | — | 200 · `matchId, format, status, createdAt, expiresAt, team, score, submittedByMe, participants` |
| `POST /v1/matches/{matchId}/submissions` | sessione | `{input}` | 200 · `challenge, expiresAt, matchVersion, declarationSha256, summary` |
| `POST /v1/matches/{matchId}/confirm` | sessione | `{challenge, assertion}` | 200 · `status, matchVersion, declarationSha256, finalizationStatus` |
| `POST /v1/matches/{matchId}/contest` | sessione | `{}` | 200 · `kind, matchId, effect, status` |
| `POST /v1/matches/{matchId}/signal` | sessione | `{peerId,key,to,box}` | 200 · `{key,box}` |
| `POST /v1/matches/{matchId}/activity` | sessione | `{}` | 200 · `matchId, status, expiresAt` |
| `POST /v1/pairings` | sessione | `{matchId, team, slot, ttlMs?}` | 201 · `pairingToken, expiresAt` |
| `POST /v1/pairings/inspect` | sessione | `{pairingToken}` | 200 · `matchId, format, team, slot, creatorAlias, expiresAt, state` |
| `POST /v1/pairings/accept` | sessione | `{pairingToken}` | 200 · `matchId, team, slot, status` |
| `POST /v1/pairings/revoke` | sessione | `{pairingToken}` | 200 · `revoked` |

## Storico e classifica

| Metodo e percorso | Auth | Body | Risposta |
| --- | --- | --- | --- |
| `GET /v1/me/matches` | sessione | query `cursor`, `limit` ≤ 50 | 200 · `items, nextCursor` |
| `GET /v1/me/history` | sessione | query `cursor`, `limit` ≤ 50 | 200 · `items, nextCursor` |
| `GET /v1/leaderboard` | sessione | query `cursor`, `limit` ≤ 100 | 200 · `items, nextCursor` |
| `GET /v1/public/board` | nessuna | — | 200 · `generatedAt, day, timeZone, leaderboard, live, results` |

## Condivisioni

| Metodo e percorso | Auth | Body | Risposta |
| --- | --- | --- | --- |
| `GET /v1/shares` | sessione | — | 200 · elenco |
| `POST /v1/shares` | sessione | `{scope, subjectId?, ttlMs?}` | 201 · `id, scope, expiresAt, shareToken` |
| `DELETE /v1/shares/{shareId}` | sessione | — | 200 · `revoked` |
| `GET /v1/shared` | link | query `cursor`, `limit` ≤ 100 | 200 · `scope, ownerAlias, nextCursor` |

## Semantica essenziale

- **Partite.** `format` vale `1v1` o `2v2`. Chi crea occupa `A/0` e invita gli altri posti con un token per posto, anche raggruppabile nel QR del tavolo, valido per una sola accettazione. Gli stati sono `invited` → `paired` → `pending` → `confirmed`, `contested`, `expired`, `cancelled` o `voided`. Riusando lo stesso `requestId` la creazione restituisce la stessa partita. `ttlMs` fissa il tempo per completare la squadra: l'app usa 10 minuti, il server senza valore 60. Quando la squadra è completa (`pending`) `expiresAt` diventa l'ultima attività più 30 minuti: `POST .../activity` può rinnovare la scadenza quando si gioca negli ultimi cinque minuti. La prima firma fissa la finestra a 15 minuti nelle classificate o 24 ore tra amici. L'autore di un invito ancora attivo può chiederne uno nuovo per lo stesso posto, e il precedente smette di funzionare. Un invito attivo creato da un altro partecipante occupa il posto (`409`).
- **Bacheca pubblica.** `GET /v1/public/board` serve al sito vetrina e non richiede account (BackendBalilla ADR 0021). Contiene:
  - la classifica, primi 100;
  - le partite in corso (`pending`, non scadute) con `since`, `signing` e i giocatori;
  - le partite confermate oggi nel fuso Europe/Rome, con punteggio e `deltaMilli` per giocatore.

  Mostra solo alias, mai ID o dati del profilo. Risponde a qualsiasi origine con `Cache-Control: public, max-age=30` e `X-Robots-Tag: noindex`.
- **Dichiarazioni.** `input` è `{score: [A, B], praisedPlayer, praise, ownGoals, tableIssue?}`: due interi diversi tra 0 e 99, un avversario del roster, un testo fino a 500 caratteri e da 0 a 99 autogol. La prima bozza è immutabile. Il client firma la `challenge` con la passkey o la chiave del telefono e la invia a `confirm`. Dopo una risposta persa, `submittedByMe` nel dettaglio dice se la firma è registrata. Tutti devono firmare, anche tra amici. Servono due punteggi uguali nel singolo o almeno tre uguali su quattro dichiarazioni nel doppio. Con tre sole firme il doppio rimane in attesa fino alla scadenza.
- **Contestazione.** Su una partita non ancora iniziata (`invited`, `paired`) la annulla per tutti e revoca gli inviti aperti (`kind: cancelled`, nessuna contestazione registrata; dal 13/12/2026, BackendBalilla #25). Su una partita `pending` la annulla (`cancelled`). Su un risultato `confirmed` lo annulla (`voided`) e l'Elo viene ricalcolato. Su `contested` o `expired` viene solo registrata.
- **Associazione.** Gli stati sono `awaiting_candidate`, `awaiting_approval`, `awaiting_proof` e `completed`. Il token dura 5 minuti. Il dispositivo autorizzato confronta `candidateKeySha256` con quello mostrato sul nuovo prima di approvare.

## Compatibilità

Ogni build dichiara in `/version.json` la versione API (`api`) e l'intervallo di backend compatibile (`compatibleBackend`). Una modifica incompatibile del contratto richiede una nuova versione di questo documento e del file JSON, una revisione coordinata con il backend e un aumento di `minimumVersion` per i client già installati ([ADR 0003](adr/0003-aggiornamenti-in-app.md)). La corrispondenza con il servizio reale viene verificata dai test di integrazione privati, che eseguono gli stessi test end-to-end contro il backend.

## Avvio automatico del segnapunti · proposta

Solo sessioni di partecipanti in una partita pending, prima della scadenza e della prima firma. Ogni coppia comprende A/0. Il chiamante indica il giocatore remoto in `peerId` e la propria chiave temporanea P-256 pubblica non compressa in base64url in `key`. In lettura `to` e `box` sono null. In invio contengono la chiave pubblica destinataria e un JWE compatto ECDH-ES/A256GCM di massimo 20.000 caratteri. Il contenuto cifrato comprende `match, from, peer, kind, sdp`. A/0 offre e l’ospite risponde.

La risposta contiene la chiave remota e l’eventuale busta indirizzata al chiamante. Dati assenti rappresentati da null. Validità di 45 secondi per chiave, senza rinnovo alla lettura. Una nuova chiave sostituisce quella precedente. Il client interrompe lo scambio alla connessione. Nessun gol su questa rotta. Errori principali 400 per formato, 401 per sessione, 404 per coppia inaccessibile, 409 per stato, 429 per limite e 503 per indisponibilità.

## Estensione candidata per l’accesso rapido

Oltre a WebAuthn, il campo interno `response` o `assertion` accetta un oggetto con `type` pari a `balilla-device-v1`, `id`, `purpose`, `user`, `challenge`, `signature`. Solo per `signup`, `recover` e `candidate` è obbligatorio anche `publicKey` in formato SPKI DER. Per `login`, `approve`, `prove` e `match` si usa la chiave registrata. Non sono ammessi altri campi.

La firma SHA256withRSA (PKCS#1 v1.5, RSA 2048, esponente 65537) copre i sei valori type, RP ID, purpose, user, id e challenge in UTF-8 separati da LF senza terminatore. user è options.user.id emesso alla creazione, id è dk1_ seguito da SHA-256 dello SPKI in esadecimale minuscolo. Challenge, user, chiave e firma usano base64url senza padding. Validità, uso singolo e vincolo alla dichiarazione sono quelli delle rispettive challenge già in uso. Il riferimento locale alla chiave resta sul telefono.

## Profili e amicizie · estensione facoltativa

Tutte le chiamate sono POST JSON sotto `/v1/social/` con sessione Bearer, origine consentita e risposta privata senza cache HTTP. Nessuna chiamata sociale è necessaria al segnapunti. Le risposte 200 hanno i campi descritti sotto. Il limite complessivo del corpo è 32768 byte.

| Operazione | Richiesta | Risultato |
| --- | --- | --- |
| sync | known facoltativo | revision e data con contacts e invites, oppure data null a revisione invariata |
| contact | alias (o alias#tag) e action tra request, accept, decline, cancel, remove, block, unblock | Stato aggiornato come sync |
| card | alias (o alias#tag) e known facoltativo | alias, tag, revision, visibility, card, ratingMilli e totals con played, wins e peakMilli. Una card invariata è null e richiede comunque l’autorizzazione |
| save | previous (revisione, stringa vuota al primo salvataggio), visibility e card | Nuova revision, 409 se la revisione è superata |
| invite | matchId, alias, team, slot a base zero | id ed expiresAt. Solo l’autore può riservare un posto a un amico accettato |
| seat | matchId, alias, team, slot a base zero | matchId, team, slot e status. Solo l'autore, finché la partita si forma, mette un amico direttamente nel posto: niente da accettare. La partita diventa `kind: "friends"`. 409 `not_friend` se non c'è amicizia ([backend ADR 0027](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0027-partite-tra-amici-e-amichevoli.md)) |
| answer | id e action tra join, decline, revoke | seat con matchId, team, slot e status se si entra, altrimenti null. Solo il destinatario entra o rifiuta, il mittente può revocare |

La scheda comprende nickname (32 caratteri), bio (160), role (any, attack, defence), avatar (initial, ball, cup, star, bolt), photo e cover (base64 WebP VP8 semplice, 256×256 e 480×160, fino a 13800 caratteri per immagine, stringa vuota per rimuoverle). Visibilità iniziale private, friends per amicizie confermate, public per gli utenti autenticati. La bacheca pubblica continua a usare soltanto gli alias. Nome, cognome e credenziali non sono nella scheda. L'app dalla 0.4 non usa più `card` e `save`: l'aspetto del profilo resta sui telefoni ([ADR 0015](adr/0015-schede-sui-telefoni.md)).

Ogni giocatore ha un `tag` da 1 a 9999, unico per alias, che l'app mostra a quattro cifre (`Mario#0193`). Contatti, inviti, partite, storico, classifica e pairing (`creatorTag`) lo riportano; viste condivise e bacheca pubblica no. Un alias senza tag usato da più giocatori risponde 409 `alias_ambiguous`.

I contatti riportano alias, tag, relation (friend, incoming, outgoing, blocked) e ratingMilli valorizzato solo per gli amici. Ogni invito indica id, alias e tag della controparte, direction (sent o received), matchId, format, team, slot ed expiresAt. Nessun segreto di pairing viene restituito. 404 per scheda non visibile o invito indisponibile, 409 per conflitto, 400 per dati non validi.

## Partite tra amici e amichevoli

Proposta del 21/12/2026, [ADR 0027 di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0027-partite-tra-amici-e-amichevoli.md). Additiva: i client che non la conoscono ignorano i campi nuovi.

- **Partita tra amici.** `GET /v1/matches/{id}` aggiunge `kind` (`ranked` o `friends`) e `proposal`: per `friends`, il punteggio firmato dal creatore (`score`, `alias`, `tag`, `signedAt`), altrimenti null. `GET /v1/me/matches` aggiunge `kind` e `toConfirm` (il creatore ha firmato, io non ancora). La finestra delle firme dopo la prima firma è di 24 ore invece di 15 minuti. Ognuno conferma con la propria dichiarazione firmata. Gli avvisi compaiono nell'app e tramite controlli periodici su Android.
- **Amichevole.** Nessun Elo, nessuna firma degli altri, gli altri posti non hanno account.
  - `POST /v1/friendly` (201): `id` scelto dall'app (16–64 caratteri `A-Za-z0-9_-`), `format`, `team`, `score` [A, B] da 0 a 99, `startedAt`, `endedAt`, `names` facoltativo (al massimo 1 nel singolo e 3 nel doppio, 24 caratteri). Ripetere lo stesso contenuto con lo stesso `id` è accettato; un contenuto diverso è 409.
  - Campi facoltativi dal 22/12/2026: `roles` (nel doppio, in ordine di posto: `attack`, `defence` o `null`), `teamNames` (la tua, l'altra), `teamId`, `style` (24 caratteri).
  - `GET /v1/me/friendly`: `items` dal più recente, con `cursor` e `limit` fino a 100.
  - `POST /v1/friendly/delete`: `id`, risposta `deleted`.

### Notifiche ad app chiusa · estensione candidata

[ADR 0028 di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0028-notifiche-senza-servizi-terzi.md) e avviso immediato ([ADR 0027](adr/0027-avviso-immediato.md)).

- `POST /v1/me/notify` (sessione): `token` di sola lettura (`notify.` + 32 byte). Al massimo 5 per account, il più vecchio lascia il posto.
- `POST /v1/me/notify/revoke` (sessione): `token` facoltativo, senza revoca tutti; risposta `revoked`.
- `POST /v1/notify/pending` (senza sessione): `token`; risposta `items` con `matchId`, `expiresAt`, `alias`, `tag`, `score` delle partite tra amici in attesa della firma del titolare. 401 `notify_revoked` se il gettone non vale più. Dal 22/12/2026 anche `tables` (`matchId`, `format`, `expiresAt`, `alias`, `tag`): partite tra amici appena iniziate con il titolare; e `requests`: `alias` e `tag` di chi ha chiesto l'amicizia e attende risposta; il tocco apre `balilla://amici`. Per la 0.5.4 anche `invites` (`id`, `matchId`, `format`, `expiresAt`, `alias`, `tag`): inviti ricevuti e in attesa, il tocco apre `balilla://gioca`; e `declined` (`id`, `matchId`, `alias`, `tag`): inviti inviati e rifiutati.
- `POST /v1/notify/push` (senza sessione): `token` e `push`, l'identificativo Firebase dell'installazione (16–64 caratteri `A-Za-z0-9_-`); risposta `status`. 401 `notify_revoked` se il gettone non vale più. Candidata: la chiama solo l'app Android.
- L'app Android chiama `pending` da WorkManager ogni 15 minuti con rete e mostra una notifica per ogni partita nuova; il tocco apre `balilla://partita?id=…`.

### Versione dell'app · estensione candidata

[ADR 0029 di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0029-versione-app-per-giocatore.md). Con una sessione l'app manda `Balilla-App: <versione>[+<build>]; <android|web>`. Il server lo registra, una riga per giocatore, solo su creazione e accettazione di partite, firme, «Metti al tavolo» e amichevoli. Il preflight CORS lo ammette; un server che non lo conosce rifiuta il preflight, quindi il servizio va aggiornato prima dell'app.

## Squadre e schieramento (BackendBalilla ADR 0030)

- `GET /v1/me/teams`: `items` con `id`, `name`, `mine`, `members` (`playerId`, `alias`, `tag`, `label`, `role`, `me`), `matches` e `friendly` (`played`, `won`). Squadre proprie e quelle in cui si è stati messi.
- `POST /v1/teams`: `id` scelto dall'app (16–64 caratteri), `name` (1–24), `members` (uno o due, ciascuno con `me: true`, oppure `alias` di un amico, oppure `label`; `role` facoltativo). Lo stesso `id` sostituisce nome e componenti. 409 `not_friend`, 404 `team_not_found` se la squadra è di un altro.
- `POST /v1/teams/remove`: il proprietario elimina, un componente esce; risposta `removed`.
- `POST /v1/matches/{matchId}/lineup`: `team`, `attackerSlot` (0, 1 o `null`, solo nel doppio), `name`, `teamId`. Per chi gioca in quel lato; nelle partite tra amici il creatore decide per entrambi. 409 `not_your_team`. La risposta e il dettaglio della partita portano `lineups`; anche `GET /v1/me/matches`, mai le viste condivise.
- `POST /v1/social/sync` aggiunge `data.tables`: `matchId`, `format`, `alias`, `tag`; e `data.declined`: `id`, `matchId`, `alias`, `tag`, `team`, `slot` degli inviti rifiutati, finché la partita è aperta e l'invito non viene sostituito.
