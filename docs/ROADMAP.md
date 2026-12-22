# Roadmap

La PWA 0.1.0 implementa i flussi P0–P3 della [guida UI](USER_FLOWS.md) ed è verificata contro il Worker su D1 locale. Restano aperti i criteri che richiedono telefoni fisici e il pilota Cloudflare. Il riferimento per l'integrazione è la [contratto pubblico /v1](API.md).

| Priorità | Lavoro frontend | Criterio di completamento | Stato |
| --- | --- | --- | --- |
| P0 | Scegliere framework PWA TypeScript e libreria QR. Preparare navigazione, installabilità e configurazione API. Provare camera e creazione/uso passkey. | La base della PWA si apre in Chrome Android e Safari iPhone. Il passaggio browser e app dalla Home è verificato su entrambi. | Implementato. Da verificare su Chrome Android e Safari iPhone. |
| P1 | Collegare registrazione, accesso, sessione e partita 1v1 dal QR alla firma. | Due account sintetici completano il singolo contro il Worker e D1 di prova. Invito revocato o scaduto e timeout dopo la firma hanno uno stato leggibile. | Verificato con autenticatore virtuale e Worker locale. |
| P2 | Estendere il flusso al 2v2 e aggiungere contestazione, storico, classifica Elo, condivisioni revocabili e logout. | Il doppio si chiude dopo tutte e quattro le dichiarazioni, con almeno tre concordi per la conferma. Dissenso e scadenza vengono mostrati. Storico e classifica si aggiornano dopo un annullamento. Un link revocato diventa indisponibile. | Verificato con autenticatore virtuale e Worker locale, inclusi revoca dei link e annullamento. |
| P3 | Completare recupero, associazione del secondo dispositivo, gestione offline e accessibilità. Registrare la matrice di compatibilità. | I flussi in checklist passano su dispositivi fisici, in browser e da icona Home. Sono verificati i fallback QR e condivisione, la ripresa della sessione e la cache dei soli asset. | Implementato. Matrice di compatibilità, accessibilità con lettori di schermo e dispositivi fisici da collaudare. |

## Dopo la candidata 0.1.0

| Attività | Responsabile | Riferimento |
| --- | --- | --- |
| Collaudo fisico Android e iPhone, matrice di compatibilità e versioni minime | Proprietario con tester | [Checklist](HUMAN_TESTING.md) |
| Configurazione e deploy del pilota | Proprietario | [Guida Cloudflare](CLOUDFLARE.md) |
| Approvazione delle bozze privacy e condizioni, regole su dati e contestazioni | Proprietario | Pagine `/privacy`, `/condizioni` |
| Apertura pubblica della repository | Proprietario | [Audit](PUBLIC_RELEASE.md) |

Nei test locali usare dati sintetici e completare il flusso 1v1 prima di estenderlo al doppio. Per il pilota concordare l'origine HTTPS di FrontEndBalilla, RP ID, regole sui dati e finestra di contestazione. Predisporre Pages Functions e il Service Binding per `/v1` prima del collaudo con telefoni fisici sul pilota. CI frontend, protezioni GitHub e deploy sono attività di verifica del pilota. [Setup locale](LOCAL_DEVELOPMENT.md) · [Coordinamento del pilota](https://github.com/matiz311/BackendBalilla/issues/18)
