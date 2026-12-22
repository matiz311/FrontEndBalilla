# ADR 0015 · Schede giocatore sui telefoni

Decisione del proprietario del 20 dicembre 2026: l'aspetto del profilo resta sui telefoni. Quando due giocatori si collegano al tavolo, i telefoni si scambiano le schede e ognuno le conserva per le volte successive. Solo le parti estetiche. Sostituisce, per la scheda, la parte dell'[ADR 0014](0014-profilo-personalizzato.md) che la salvava sul servizio. Stato: proposta, in revisione.

## Scelte

- **Cosa c'è nella scheda:** soprannome, avatar (dodici disegni), colore, attaccante o difensore, mano, colpo preferito, foto e copertina ridotte sul telefono (WebP, al più 13 800 caratteri ciascuna). Niente biografia, paese, tavolo, compleanno, nome o altri dati personali.
- **Dove sta:**
  - la propria scheda in `localStorage` del telefono, legata al giocatore;
  - le schede ricevute in una cache di al più 60 giocatori, i più recenti, con alias e numero che il servizio ha dato in quella partita.
  - Se la memoria è piena si tolgono prima le copertine, poi le schede più vecchie: una cache piena non blocca mai la partita. All'uscita dall'account la cache si svuota, così un altro account sullo stesso telefono parte vuoto.
- **Come viaggia:** sul canale diretto e cifrato della partita (ADR 0006), un messaggio per scheda per stare sotto i 64 KB:
  - chi entra manda la propria all'hub dopo `hello`;
  - l'hub la inoltra agli altri e manda a chi entra quelle già ricevute;
  - una modifica salvata durante la partita parte subito.
- **Fiducia:**
  - una scheda vale solo per il giocatore del roster che il servizio ha confermato su quel collegamento: un telefono parla solo per sé;
  - l'hub, che è l'autore della partita, la inoltra con quell'identità;
  - campi sconosciuti, valori fuori elenco o immagini non WebP fanno scartare la scheda, senza chiudere il collegamento;
  - una scheda più vecchia di quella già nota viene ignorata.
- **Protocollo:** resta v3. I telefoni senza questa versione ignorano i messaggi `card`, quindi la partita funziona anche tra versioni diverse. Le schede non toccano mai punteggio, firme o Elo.
- **Cosa resta sul servizio:** alias con numero, cambio alias, amicizie, blocchi e inviti nominativi (ADR 0013 e 0014). Le rotte `social/card` e `social/save` del servizio restano nel contratto, ma l'app non le usa più.

## Conseguenze

- Si vede l'aspetto di un giocatore solo dopo averci giocato da quel telefono. Prima, la sua scheda mostra alias e numero, e per gli amici l'Elo.
- Un aggiornamento dell'avatar arriva agli altri alla partita successiva insieme.
- Cambiando o azzerando il telefono la propria scheda va rifatta.
- Le immagini restano sui telefoni dei giocatori incontrati. Chi non vuole condividerle non mette foto né copertina: l'avatar disegnato basta.
- Le statistiche della scheda (partite, vittorie, Elo massimo) si calcolano dallo storico caricato sul telefono.

## Verifica

- `tests/unit/cards.test.ts`:
  - schede valide e non valide;
  - scambio a tre telefoni con hub che inoltra;
  - un telefono che prova a parlare per un altro;
  - telefono fuori dal roster;
  - cache con limite, memoria piena e dati rovinati.
- `tests/e2e/profile.spec.ts`: scheda salvata, ricerca senza scheda, scambio al collegamento con l'avatar nella barra della squadra, scheda ricevuta visibile dopo la partita.
- Test manuale 27 di [HUMAN_TESTING](../HUMAN_TESTING.md).
