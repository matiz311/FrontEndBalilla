# ADR 0006 — Segnapunti in tempo reale tra i telefoni, senza server

Stato: proposta del 13 dicembre 2026 che attua la decisione del proprietario in [#6](https://github.com/matiz311/FrontEndBalilla/issues/6): il punteggio in tempo reale usa una connessione diretta tra i dispositivi, peer-to-peer ed end-to-end, stabilita con il QR della partita e senza passare dal server. Il 13/12/2026 il proprietario ha ribadito: «non dobbiamo usare un server per il real time». La proposta va rivista con BackendBalilla. La [PR #36](https://github.com/matiz311/BackendBalilla/pull/36) (ADR 0022, segnapunti sul server) è in contrasto con questa decisione e non viene usata dall'app.

> La candidata [ADR 0008](0008-collegamento-automatico.md) sostituisce le parti relative ai QR del segnapunti e al rilevamento dei percorsi di rete.

## Decisione

**Trasporto.** Il trasporto è un canale dati WebRTC (DTLS e SCTP), disponibile nella PWA e nella WebView dell'app Android senza plugin. La configurazione è `iceServers: []`: nessun server STUN o TURN, nessun server di segnalazione. Nessun terzo vede, inoltra o aiuta a instradare il traffico. I telefoni devono raggiungersi sulla rete locale: stessa Wi‑Fi, oppure hotspot di uno dei due. Internet non serve.

**Collegamento con i QR.** L'offerta e la risposta WebRTC viaggiano in due QR, con una scansione reciproca (`src/lib/p2p/sdp.ts`, `link.ts`).

1. Il telefono di chi ha creato la partita (A/0) mostra il QR del segnapunti.
2. L'altro telefono lo inquadra e mostra il QR di risposta.
3. Il primo telefono inquadra la risposta.

Il QR contiene solo:

- il prefisso `balilla-p2p` e la versione 2 (aggiornamento della candidata non pubblicata);
- l'identificativo della partita;
- le credenziali ICE;
- l'impronta SHA-256 del certificato DTLS;
- al massimo 6 candidati UDP.

Sono circa 200 caratteri, un QR poco denso. La descrizione completa viene ricostruita dall'altra parte. Le impronte arrivano di persona tramite QR: la connessione è cifrata end-to-end e non può essere intercettata da chi non ha inquadrato i codici. Per chi non riesce a inquadrare c'è il testo del codice da copiare e incollare. Lo usano anche i test.

**Topologia a stella.** Il telefono dell'autore è il centro (`src/lib/p2p/session.ts`). Nel singolo c'è un collegamento, nel doppio tre. Il centro tiene il tabellone di riferimento e inoltra ogni messaggio.

- Ogni gol ha un identificativo casuale scelto dal telefono che lo segna. Il centro lo applica una sola volta, anche se ripetuto dopo una riconnessione, e manda a tutti il tabellone aggiornato. Non ci sono conflitti né doppi conteggi: l'ordine lo decide il centro.
- Il marcatore è il giocatore del telefono che registra il gol, come deciso in #6. Il centro rifiuta un gol attribuito a un altro giocatore. Accetta solo i giocatori del roster letto dal server, il cui `playerId` arriva nel messaggio `hello`.
- Il tabellone ricevuto viene sempre ricostruito gol per gol (`replay`) con i limiti 0–99, mai accettato così com'è.
- Se il centro riparte con il tabellone vuoto, riprende quello del primo telefono che si ricollega.

**Messaggi.** JSON sul canale:

| Messaggio | Direzione | Contenuto |
| --- | --- | --- |
| `hello` | verso il centro | `v`, `matchId`, `playerId`, tabellone |
| `goal` | verso il centro | un tocco: gol, autogol, annullamento o correzione |
| `board` | dal centro | tabellone dopo ogni modifica; conferma il tocco tramite il suo identificativo |
| `rejected` | dal centro | identificativo del tocco rifiutato |
| `lock` | qualsiasi | la prima firma blocca il tabellone |
| `hint` | qualsiasi | lo stato sul server è cambiato, rileggerlo una volta |

**Conferma e riconnessione (18/12/2026).** L'ospite attende il primo tabellone prima di poter segnare. Un tocco in uscita resta in memoria, non è ancora conteggiato nella sua UI e blocca altri tocchi dello stesso telefono fino alla conferma o rifiuto. Il centro conferma tramite la presenza dell'identificativo nel tabellone. Se il canale cade, sulla riconnessione si legge prima il tabellone del centro: se il tocco risulta già conteggiato non lo si invia di nuovo, altrimenti si ritenta con lo stesso identificativo. Se la conferma non arriva e il collegamento sembra ancora aperto, il giocatore può chiuderlo e ricollegarsi senza perdere il tocco in attesa. Un tocco rifiutato o non confermato dopo il blocco viene indicato; se non è possibile ricollegarsi, il giocatore può rinunciare al ritentativo e verificare manualmente il parziale con gli altri, perché il gol potrebbe essere già stato ricevuto. Finché c'è un tocco in attesa la dichiarazione non può essere firmata. I collegamenti interrotti sono chiusi e ricreati con i QR; nessun servizio remoto. La revisione locale del protocollo da v1 a v2 richiede la stessa candidata su tutti i telefoni: il P2P v1 non è stato pubblicato. Il tabellone continua a non essere una prova del risultato firmato e non garantisce identità crittografica delle persone nel roster.

**Ruolo del server.** Resta la fonte di roster, firme, esito ed Elo, che non cambiano. Il punteggio non gli viene mai inviato. La dichiarazione firmata propone punteggio e autogol del tabellone, il giocatore può modificarli e il consenso resta quello delle dichiarazioni. L'app legge il dettaglio della partita:

- ogni 5 s finché la squadra si forma, perché nessun telefono è ancora collegato;
- poi ogni 15 s, o ogni 60 s con un collegamento attivo;
- subito alla ricezione di un `hint`, al ritorno in primo piano o della rete.

Ogni tocco segnala l'attività della partita al server, al massimo una volta al minuto (ADR 0020 del backend).

**Dati.** Il tabellone vive solo in memoria e i collegamenti durano finché l'app resta aperta. Nulla viene scritto nel browser.

## Alternative scartate

- **Segnapunti sul server** (BackendBalilla #36, polling ogni 3–5 s): contrario alla decisione. Consuma le richieste del piano gratuito e il limite di 120 al minuto per IP condiviso al tavolo.
- **Google Nearby Connections** (Bluetooth e Wi‑Fi Direct): funziona senza Wi‑Fi comune, ma richiede un plugin nativo solo Android, i permessi Bluetooth e posizione e Google Play Services. Non è verificabile negli E2E e non funziona nella PWA. Resta un'evoluzione possibile se la rete locale si rivelasse un limite.
- **STUN pubblico** per collegarsi anche su reti diverse: è un server di terzi e non basta dietro NAT simmetrici, comuni sulla rete mobile.

## Conseguenze e limiti

- Servono una rete locale comune e due scansioni per ogni telefono collegato. Le reti con isolamento dei client, come alcune Wi‑Fi pubbliche, bloccano il collegamento: si usa l'hotspot di un telefono.
- Se Android sospende l'app in secondo piano il collegamento può cadere. Si ricollega con i QR. La ripresa presuppone che almeno un telefono conservi il tabellone in memoria; il riavvio di tutti lo perde. Il centro che ha già ripreso a segnare non può ricostruire automaticamente una storia divergente dopo il suo riavvio: serve verifica manuale.
- Chromium nasconde gli indirizzi locali dietro nomi `.local` (mDNS). Nei test, tra contesti dello stesso browser, il collegamento funziona. Sui telefoni la risoluzione mDNS va verificata sulla Wi‑Fi del collaudo (prova 22 di `docs/HUMAN_TESTING.md`).
- Il telefono dell'autore funziona anche da solo, quando al tavolo c'è un solo telefono. Gli altri segnano solo se collegati.

Test:

- `tests/unit/p2p.test.ts`: codifica, tabellone e sessione a stella con collegamenti in memoria;
- `tests/e2e/match.spec.ts`: WebRTC reale tra contesti Chromium, con il server bloccato durante i gol, singolo e doppio.

**Contestazioni (19/12/2026).** Il protocollo passa alla v3 per i gol contestati e la chiusura del segnapunti: vedi [ADR 0007](0007-gol-contestati.md). Il formato dei QR (`balilla-p2p`, versione 2) non cambia.


## Schede giocatore (20 dicembre 2026)

Sul canale della partita viaggiano anche le schede dei giocatori, un messaggio `card` per scheda, senza cambiare la versione del protocollo: un telefono che non le conosce le ignora. Regole e limiti nell'[ADR 0015](0015-schede-sui-telefoni.md).
