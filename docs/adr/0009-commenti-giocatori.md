# ADR 0009 — Commenti facoltativi su tutti i giocatori

- Stato: **proposta**, la parte server va rivista con BackendBalilla.
- Data: 19/12/2026.
- Origine: richiesta del proprietario del 19/12/2026.

## Contesto

Il proprietario chiede che la dichiarazione proceda per passi, senza cercare i campi nella pagina. Prima il risultato, poi un commento per ogni altro giocatore (nel doppio prima il compagno, poi i due avversari), infine la firma. I commenti sono facoltativi e ogni riquadro offre tre commenti pronti: uno positivo, uno neutro e uno negativo.

Il contratto `/v1` accetta invece un solo commento, su un avversario e obbligatorio: `praisedPlayer` e `praise`, controllati da `src/domain.mjs` del backend e inclusi nella dichiarazione firmata.

## Decisione

### Subito (solo frontend, contratto invariato)

- La dichiarazione è a passi: **Risultato** (punteggio, autogol, problema del campo), **un commento alla volta**, **Riepilogo**, **Firma**. A ogni passo la pagina porta in vista il titolo e gli dà il focus.
- Ogni commento ha «Salta» e tre commenti pronti:
  - «Bella giocata, bravo giocatore»;
  - «Partita regolare, continua così»;
  - «Pessimo a perdere».
- Con la firma parte il primo commento scritto su un avversario. Se non ce n'è nessuno parte «Nessun commento.». Il riepilogo mostra quale commento viene inviato.
- Gli altri commenti (compagno, secondo avversario) restano sul telefono (`src/lib/comments-log.ts`): nell'app tra un avvio e l'altro, nella PWA solo in memoria.

### Proposta per il server (non attivata)

Nuovo campo facoltativo `comments` nella dichiarazione, al posto dell'obbligo di `praise`:

```json
"comments": [{"playerId": "<id>", "text": "…"}]
```

- Una voce al massimo per ogni altro giocatore del roster, compagno compreso. Testo da 1 a 500 caratteri. Il proprio identificativo è rifiutato.
- `praisedPlayer` e `praise` diventano facoltativi e restano accettati per compatibilità con le versioni già installate.
- I commenti entrano nella dichiarazione firmata (nuova `BINDING_VERSION`), restano privati e seguono le regole di cancellazione dei testi liberi (ADR 0019 del backend).
- Non contano per il consenso né per l'Elo.

Servono una modifica coordinata di `contract/v1.json`, `docs/API.md`, del dominio, della firma e dei test del backend (AGENTS.md). Il frontend la adotterà dopo il rilascio del backend, inviando tutti i commenti e nessun testo predefinito.

## Conseguenze

- Il passo aggiuntivo vale anche nel singolo: un solo commento, sull'avversario.
- Finché il server non cambia, un commento su un avversario viaggia comunque con ogni dichiarazione. Quando l'utente non scrive nulla è il testo fisso «Nessun commento.», visibile nel riepilogo prima della firma.
