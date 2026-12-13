# Changelog

Note di rilascio pubbliche di FrontEndBalilla. Le sezioni `## x.y.z — data` sono incluse in `/version.json` e mostrate nell'app (Profilo e Informazioni): scriverle per i giocatori, senza riferimenti a infrastruttura o dati interni.

## 0.2.1 — app Android di prova
- Icona e schermata di avvio di Balilla al posto di quelle generiche.
- Prima versione distribuita come aggiornamento automatico dall'app.
- Se Android non riesce a creare o usare una passkey, l'app mostra il motivo invece di un errore generico.

## 0.2.0 — app Android di prova
- Balilla diventa un'app per Android: si installa dall'APK delle release di FrontEndBalilla.
- Resti collegato anche chiudendo l'app; la passkey serve per accedere la prima volta e per firmare.
- L'app si aggiorna da sola quando non stai giocando. La prima volta Android chiede di consentire a Balilla di installare app.
- Se apri un invito della tua stessa partita, l'app ti avvisa invece di dire che l'invito è scaduto.

## 0.1.0 — candidata, non pubblicata
- Accesso con passkey, codice di recupero e associazione di un secondo telefono.
- Partite singole e doppie con inviti QR, dichiarazione firmata del risultato e contestazione.
- Storico, variazioni Elo e classifica globale, con link in sola lettura revocabili.
- Aggiornamenti dall'app: avviso di nuova versione, «Aggiorna ora» o «Più tardi», senza interrompere una partita o una firma.
- Installabile su Android e iPhone, con pagina offline e informazioni su privacy e condizioni d'uso (bozze).
