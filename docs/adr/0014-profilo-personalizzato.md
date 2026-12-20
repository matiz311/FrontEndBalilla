# ADR 0014 · Profilo personalizzato e alias con numero

Richiesta del proprietario del 20 dicembre 2026: un ID di tre o quattro cifre per distinguere giocatori con lo stesso alias, e tutta la personalizzazione del profilo, da gestire end to end. Si appoggia all'[ADR 0013](0013-social.md) e all'ADR 0026 di BackendBalilla (migrazione D1 0016). Stato: proposta, in revisione coordinata con BackendBalilla.

## Scelte

- **Alias con numero.** Ogni giocatore ha un numero da 0001 a 9999, scelto a caso dal servizio tra quelli liberi per il suo alias: `Mario#0193`. Due giocatori possono avere lo stesso alias. L'app mostra il numero dove serve a riconoscere qualcuno: sulla propria scheda e su quelle degli altri, tra amici e richieste, negli inviti e, in classifica, solo sulle righe con un alias ripetuto. Partite e segnapunti restano con il solo alias. Le viste condivise e la bacheca pubblica non lo ricevono.
- **Ricerca.** Il campo «Cerca un giocatore» accetta `alias` o `alias#numero`. Se più giocatori hanno quell'alias il servizio risponde `alias_ambiguous` e l'app chiede di aggiungere il numero. «Copia il tuo alias» copia l'alias con il numero, da dare agli amici.
- **Cambio alias.** Dalla modifica del profilo, una volta ogni 30 giorni (`POST /v1/me/alias`). Il numero resta se è libero per il nuovo alias. L'app mostra quando si potrà cambiare di nuovo.
- **Scheda.** Soprannome, biografia, foto e copertina (ADR 0013), più dodici avatar disegnati nel set di icone dell'app, nove colori, ruolo, mano, colpo preferito, paese, tavolo di casa e compleanno senza anno. Tutti facoltativi. La scheda resta privata finché il giocatore non sceglie «Amici» o «Tutti».
- **Schermate.** Il Profilo si apre con la scheda; modifica, amici, testa a testa e schede degli altri sono viste a sé con la freccia per tornare, una cosa per schermata come la dichiarazione a passi della 0.3.1. Le scelte sono pulsanti a chip invece di menu a tendina; la modifica ha un'anteprima dal vivo e la barra «Annulla / Salva profilo» in basso, come la barra dei gol.

## Compatibilità

- Il contratto `/v1` si estende senza rompere: `tag` e `nextAliasChangeAt` in più nelle risposte, `creatorTag` nel pairing, la rotta `changeAlias`, i codici 409 `alias_ambiguous` e `alias_cooldown`. Il client tratta il numero come facoltativo: con un servizio senza ADR 0026 mostra il solo alias.
- La scheda salvata invia i campi nuovi solo se compilati, quindi un servizio con il solo ADR 0025 accetta le schede senza personalizzazioni estese.
- Il mock implementa numeri, cambio alias, schede, amicizie e blocchi; gli inviti nominativi restano da provare con il servizio vero (`BALILLA_SOCIAL_E2E=1`).

## Verifica

`tests/e2e/profile.spec.ts` (mock e Worker locale): stesso alias con numeri diversi, scheda personalizzata, alias ambiguo, ricerca con numero, amicizia, preferito, cambio alias e attesa. `tests/e2e/social.spec.ts` contro il Worker locale. Test manuale 27 di [HUMAN_TESTING](../HUMAN_TESTING.md).
