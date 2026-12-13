# API pubblica /v1

Contratto HTTP tra la PWA e il servizio Balilla, versione `0.1.0` dell'API `v1`. La fonte leggibile dalle macchine è [`contract/v1.json`](../contract/v1.json). Il client (`src/lib/api.ts`), il mock sintetico (`mock/`) e i test end-to-end la usano per verificare percorsi, autenticazione, chiavi dei body e campi delle risposte.

Il browser chiama `/v1` sullo stesso host della PWA. La Pages Function di FrontEndBalilla inoltra le richieste al servizio interno tramite Service Binding. Il servizio non ha indirizzi pubblici propri.

## Convenzioni

- I `POST` hanno `Content-Type: application/json` e un oggetto fino a 32 KiB, anche vuoto (`{}`). Chiavi non previste: `400 invalid_body`.
- L'autenticazione usa `Authorization: Bearer session.…` per le route con sessione e `Authorization: Bearer share.…` per la lettura dei link condivisi.
- Gli errori hanno la forma `{error: {code}}`. Stati: `400` input non valido, `401` sessione o passkey non valida, `403` origine non ammessa, `404` risorsa non disponibile, `409` conflitto di stato, `413` body troppo grande, `415` JSON richiesto, `429` troppe richieste, `503` servizio non disponibile.
- I tempi sono in millisecondi Unix. Ogni risposta ha `Cache-Control: no-store`.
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
| `GET /v1/me/profile` | sessione | — | 200 · `playerId, alias, profile` |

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
| `POST /v1/matches/{matchId}/activity` | sessione | `{}` | 200 · `matchId, status, expiresAt` |
| `POST /v1/matches/{matchId}/score` | sessione | `{team, delta, revision}` | 200 · `matchId, live, expiresAt` |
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

- **Partite.** `format` vale `1v1` o `2v2`. Chi crea occupa `A/0` e invita gli altri posti con un QR per posto, valido per una sola accettazione. Gli stati sono `invited` → `paired` → `pending` → `confirmed`, `contested`, `expired`, `cancelled` o `voided`. Riusando lo stesso `requestId` la creazione restituisce la stessa partita. `ttlMs` fissa il tempo per completare la squadra: l'app usa 10 minuti, il server senza valore 60. Quando la squadra è completa (`pending`) `expiresAt` diventa l'ultima attività più 30 minuti: `POST .../activity` la sposta a ogni modifica, finché nessuno ha firmato. La prima firma la fissa ad adesso più 15 minuti (BackendBalilla ADR 0020). L'autore di un invito ancora attivo può chiederne uno nuovo per lo stesso posto, e il precedente smette di funzionare. Un invito attivo creato da un altro partecipante occupa il posto (`409`).
- **Segnapunti condiviso** (BackendBalilla ADR 0022, [PR #36](https://github.com/matiz311/BackendBalilla/pull/36), estensione compatibile). Durante `pending` il dettaglio della partita include `live: {a, b, revision, locked}`, visibile solo ai partecipanti. `POST .../score` applica un solo `delta` `+1` o `-1` alla squadra `A` o `B`, partendo dalla `revision` letta sul dispositivo, con totali tra 0 e 99. Risponde con il nuovo `live`, `matchId` ed `expiresAt`: ogni gol conta come attività (ADR 0020). La prima firma blocca il segnapunti (`locked: true`). Il `409` segnala una revisione superata, un limite raggiunto, una partita chiusa o le firme iniziate. Il client rilegge il dettaglio e **non ripete mai il gol in automatico**. Le dichiarazioni restano private: il punteggio in diretta serve solo a proporre il risultato da firmare. Consenso ed Elo usano esclusivamente le dichiarazioni firmate. Se `live` manca, il backend non ha ancora la funzione e l'app mantiene la dichiarazione manuale.
- **Bacheca pubblica.** `GET /v1/public/board` serve al sito vetrina e non richiede account (BackendBalilla ADR 0021). Contiene:
  - la classifica, primi 100;
  - le partite in corso (`pending`, non scadute) con `since`, `signing` e i giocatori;
  - le partite confermate oggi nel fuso Europe/Rome, con punteggio e `deltaMilli` per giocatore.

  Mostra solo alias, mai ID o dati del profilo. Risponde a qualsiasi origine con `Cache-Control: public, max-age=30` e `X-Robots-Tag: noindex`.
- **Dichiarazioni.** `input` è `{score: [A, B], praisedPlayer, praise, ownGoals, tableIssue?}`: due interi diversi tra 0 e 99, un avversario del roster, un testo fino a 500 caratteri e da 0 a 99 autogol. La prima bozza è immutabile. Il client firma la `challenge` con la passkey e la invia a `confirm`. Dopo una risposta persa, `submittedByMe` nel dettaglio dice se la firma è registrata. Il consenso richiede 2 dichiarazioni su 2 nel singolo e almeno 3 su 4 nel doppio.
- **Contestazione.** Su una partita non ancora iniziata (`invited`, `paired`) la annulla per tutti e revoca gli inviti aperti (`kind: cancelled`, nessuna contestazione registrata; dal 13/12/2026, BackendBalilla #25). Su una partita `pending` la annulla (`cancelled`). Su un risultato `confirmed` lo annulla (`voided`) e l'Elo viene ricalcolato. Su `contested` o `expired` viene solo registrata.
- **Associazione.** Gli stati sono `awaiting_candidate`, `awaiting_approval`, `awaiting_proof` e `completed`. Il token dura 5 minuti. Il dispositivo autorizzato confronta `candidateKeySha256` con quello mostrato sul nuovo prima di approvare.

## Compatibilità

Ogni build dichiara in `/version.json` la versione API (`api`) e l'intervallo di backend compatibile (`compatibleBackend`). Una modifica incompatibile del contratto richiede una nuova versione di questo documento e del file JSON, una revisione coordinata con il backend e un aumento di `minimumVersion` per i client già installati ([ADR 0003](adr/0003-aggiornamenti-in-app.md)). La corrispondenza con il servizio reale viene verificata dai test di integrazione privati, che eseguono gli stessi test end-to-end contro il backend.
