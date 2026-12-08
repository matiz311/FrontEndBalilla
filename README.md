# FrontEndBalilla

Applicazione mobile-first per il calcio balilla. Il primo rilascio è previsto come PWA installabile su Android e iPhone. Il repository contiene la specifica di sviluppo e un'anteprima HTML statica. L'app pubblica e l'ingresso per le chiamate API faranno capo al progetto Cloudflare Pages collegato a FrontEndBalilla.

## Per sviluppare l'app

- [Guida di sviluppo UI](docs/USER_FLOWS.md) con schermate, flussi, route API e prove su Android e iPhone.
- [Avvio locale](docs/LOCAL_DEVELOPMENT.md) per l'anteprima e la configurazione PWA–Worker.
- [Architettura](docs/ARCHITECTURE.md) e [roadmap](docs/ROADMAP.md) per l'ordine di implementazione.
- [BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/9ee0c03ff24f671abfdbe62cea62fc157112371a/docs/API.md) con il contratto `/v1` della candidata 0.1.0 al commit `9ee0c03`.

## Requisiti condivisi

- Identità giocatore permanente, alias pubblico e profilo privato facoltativo. Accesso, recupero e aggiunta di dispositivi tramite passkey.
- Partite 1v1 e 2v2 con inviti QR temporanei per squadra e posto. Ogni giocatore firma la propria dichiarazione. Il backend determina consenso, registrazione del risultato ed Elo globale.
- Riconoscimento obbligatorio di una buona giocata dell'avversario, propri autogol e segnalazione facoltativa del campo. Le metriche accessorie restano distinte dal rating.
- Storico, classifica e condivisioni revocabili in sola lettura. Chi riceve un link può consultarlo senza account.
- Registro verificabile mediante hash come possibile evoluzione. Le firme attestano la dichiarazione inviata dal giocatore.
- Budget infrastruttura 0 EUR. Hosting previsto su Cloudflare Pages. Le richieste API passano dal dominio di FrontEndBalilla al Worker interno, con D1 e segreti gestiti da BackendBalilla. Acquisti e pubblicazione richiedono l'autorizzazione del proprietario. [Decisione PWA](docs/adr/0001-pwa.md)

Le modifiche seguono la [governance InitRepo](https://github.com/matiz311/InitRepo) e le [regole del repository](AGENTS.md).
