# ADR 0014 · Profilo personalizzato e alias con numero

Richiesta del proprietario del 20 dicembre 2026: un ID di tre o quattro cifre per distinguere giocatori con lo stesso alias, e tutta la personalizzazione del profilo, da gestire end to end. Si appoggia all'[ADR 0013](0013-social.md) e all'ADR 0026 di BackendBalilla (migrazione D1 0016). Stato: proposta, in revisione coordinata con BackendBalilla.

## Scelte

- **Alias con numero.** Ogni giocatore ha un numero da 0001 a 9999, scelto a caso dal servizio tra quelli liberi per il suo alias: `Mario#0193`. Due giocatori possono avere lo stesso alias. L'app mostra il numero dove serve a riconoscere qualcuno: sulla propria scheda e su quelle degli altri, tra amici e richieste, negli inviti e, in classifica, solo sulle righe con un alias ripetuto. Partite e segnapunti restano con il solo alias. Le viste condivise e la bacheca pubblica non lo ricevono.
- **Ricerca.** Il campo «Cerca un giocatore» accetta `alias` o `alias#numero`. Se più giocatori hanno quell'alias il servizio risponde `alias_ambiguous` e l'app chiede di aggiungere il numero. «Copia il tuo alias» copia l'alias con il numero, da dare agli amici.
- **Cambio alias.** Dalla modifica del profilo, una volta ogni 30 giorni (`POST /v1/me/alias`). Il numero resta se è libero per il nuovo alias. L'app mostra quando si potrà cambiare di nuovo.
- **Scheda.** Sostituita dall'[ADR 0015](0015-schede-sui-telefoni.md): l'aspetto del profilo resta sui telefoni e si scambia al tavolo.
- **Schermate.** Il Profilo si apre con la scheda e la modifica è una vista a sé, con anteprima dal vivo, scelte a chip e barra «Annulla / Salva profilo» in basso. Amici e giocatori incontrati hanno una scheda propria nella barra in basso (richiesta del proprietario: prima si trovavano solo cercando dentro Profilo), con il numero delle richieste da accettare. La pagina mette in fila ricerca, richieste ricevute, classifica degli amici e «Con chi hai giocato», che unisce i giocatori dello storico e quelli incontrati al tavolo e offre «Chiedi amicizia» su ogni riga; senza amici quest'ultima sezione viene prima. Testa a testa e schede degli altri sono viste dentro Amici.

## Compatibilità

- Il contratto `/v1` si estende senza rompere: `tag` e `nextAliasChangeAt` in più nelle risposte, `creatorTag` nel pairing, la rotta `changeAlias`, i codici 409 `alias_ambiguous` e `alias_cooldown`. Il client tratta il numero come facoltativo: con un servizio senza ADR 0026 mostra il solo alias.
- Il mock implementa numeri, cambio alias, amicizie e blocchi; gli inviti nominativi restano da provare con il servizio vero (`BALILLA_SOCIAL_E2E=1`).

## Verifica

`tests/e2e/profile.spec.ts` (mock e Worker locale): stesso alias con numeri diversi, alias ambiguo, ricerca con numero, amicizia, preferito, cambio alias e attesa. `tests/e2e/social.spec.ts` contro il Worker locale. Test manuale 27 di [HUMAN_TESTING](../HUMAN_TESTING.md).
