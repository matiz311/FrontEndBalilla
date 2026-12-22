# ADR 0007 — Chiusura del segnapunti e gol contestati

- Stato: **proposta**, da rivedere con BackendBalilla per la parte server.
- Data: 19/12/2026.
- Origine: richiesta del proprietario del 19/12/2026, PR «UI Tavolo».

## Contesto

Il proprietario chiede:

1. che l'app possa dichiarare chiusa la partita, ferme restando la firma e l'accordo di tutti;
2. che un gol possa essere discusso e annullato dalla controparte, con la decisione finale a chi l'ha segnato;
3. che le contestazioni siano conservate per partita e per giocatore.

Il segnapunti vive solo sui telefoni (ADR 0006): nessun server vede il punteggio in diretta, e la decisione del 17/12/2026 esclude un server per il tempo reale.

## Decisione

### 1. Chiusura (solo frontend)

Quando il tavolo segnala la vittoria (partita a 10, dal 9 pari vantaggi a +2, `src/lib/game.ts`), compare «Chiudi il segnapunti». Riusa il messaggio `lock` di ADR 0006: il tabellone si ferma su tutti i telefoni e si passa alla dichiarazione precompilata. Firme, consenso ed Elo restano invariati. La regola del 10 non vincola la dichiarazione: per renderla obbligatoria servirebbe un ADR di BackendBalilla, perché cambia i risultati validi.

### 2. Contestazione (protocollo P2P v3, solo frontend)

- Il tabellone condiviso ha un secondo registro, `disputes`, accanto ai gol: `{id, goal, by, kind: 'dispute' | 'keep'}`.
- Può contestare un gol solo chi gioca nella squadra che l'ha subito, mai chi l'ha segnato. Un gol si contesta una sola volta.
- Decide solo chi ha segnato il gol: «Confermo il gol» aggiunge `keep`, «Annullo il gol» è il normale annullamento del proprio tocco.
- Ogni telefono valida il registro come i gol: identificativi unici, autore nel roster, squadra dal roster del server e mai dal collegamento.
- Con una contestazione aperta non si può chiudere il segnapunti né firmare.
- Il messaggio `hello` passa alla versione 3 e aggiunge `disputes`, insieme a `board`; `dispute` è il nuovo messaggio verso il centro. La v2 non è mai stata pubblicata: la candidata va aggiornata su tutti i telefoni di prova.

### 3. Storico

- **Ora, sul telefono:** `src/lib/p2p/dispute-log.ts` registra per partita ogni gol contestato (marcatore, chi contesta, esito). Il Profilo mostra i totali del giocatore. L'app conserva il registro tra un avvio e l'altro, la PWA solo in memoria, come per gli altri dati locali.
- **Proposta per il server (non attivata):** il registro segue il giocatore solo se lo conserva il server. Senza cambiare il tempo reale, la via più semplice è aggiungere alla dichiarazione firmata un campo facoltativo:

  ```json
  "disputes": [{"goal": "<id>", "team": "A", "scorer": "<playerId>", "disputer": "<playerId>", "outcome": "kept" | "annulled" | "open"}]
  ```

  Ogni giocatore firma la propria copia. Il server le conserva con la partita e le espone in sola lettura nello storico del giocatore. Va limitato a un massimo di voci per partita. Il campo serve solo allo storico: non entra nel consenso né nell'Elo.

  Richiede una modifica coordinata di `contract/v1.json`, `docs/API.md`, schema e test del backend (AGENTS.md). Fino ad allora il frontend non invia nulla.

## Conseguenze

- Le regole di contestazione valgono anche a server irraggiungibile, perché viaggiano sul collegamento diretto.
- «Correggi il punteggio» resta per i gol non segnati da nessuno e lascia traccia nel registro dei gol. Non sostituisce la decisione del marcatore su un gol contestato.
- Da verificare sui telefoni: prova 23 di `docs/HUMAN_TESTING.md`.
