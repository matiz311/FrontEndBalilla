# FrontEndBalilla

Applicazione mobile-first per il calcio balilla, distribuita come PWA installabile su Android e iPhone. L'app pubblica e l'ingresso per le chiamate API fanno capo al progetto Cloudflare Pages collegato a FrontEndBalilla.

## Stato tecnico all'8 dicembre 2026

La PWA `0.1.0` copre i flussi della candidata backend 0.1.0 al commit `e8b981c`. Non è pubblicata: deploy Cloudflare, origine HTTPS e RP ID del pilota attendono l'autorizzazione del proprietario. [Contratto /v1](https://github.com/matiz311/BackendBalilla/blob/e8b981c178e54b9c756e1b3eeda9c5ad2850a11a/docs/API.md) · [Pilota #18](https://github.com/matiz311/BackendBalilla/issues/18)

| Area | Stato |
| --- | --- |
| Accesso | Registrazione con alias e profilo privato facoltativo, accesso con passkey, recupero con rotazione del codice, logout. Sessione solo in memoria. |
| Partite | Singolo e doppio con creazione idempotente, QR per posto, invito incollato o scansionato, anteprima e accettazione, revoca. Dichiarazione con riepilogo e firma passkey, rilettura di `submittedByMe` dopo una risposta persa, contestazione. |
| Storico e classifica | Partite, variazioni Elo e classifica paginate. Link in sola lettura per partita, storico e classifica, elenco e revoca dal profilo. |
| Dispositivi | Associazione assistita di un secondo dispositivo con confronto dell'impronta e prova della nuova passkey. |
| PWA e ingresso | Manifest con icone, schermata offline, pagine informative con bozze di privacy e condizioni d'uso. Pages Function per `/v1/*` con Service Binding, intestazioni di sicurezza e CSP. |
| Aggiornamenti | `/version.json` con versione, build ID e changelog. Service worker con cache per build. Controllo automatico e manuale, banner «Aggiorna ora» e «Più tardi». Differimento durante le operazioni critiche, rollback e aggiornamenti obbligatori. [ADR 0003](docs/adr/0003-aggiornamenti-in-app.md) |

### Verifiche eseguite

- `npm run build` (controllo TypeScript e bundle) e 19 test unitari Vitest.
- 6 test Playwright di aggiornamento su tre build servite come deploy alternativi:
  - da A a B con «Più tardi», un solo ricaricamento e cache per versione;
  - rollback da B ad A;
  - aggiornamento obbligatorio;
  - controllo offline e app avviata dalla cache;
  - due schede aperte;
  - differimento durante una partita in formazione, con verifica che Cache Storage, localStorage, sessionStorage e IndexedDB non contengano dati sensibili.
- 5 test Playwright in Chrome headless con autenticatore virtuale, contro il Worker di BackendBalilla su D1 locale: singolo completo con Elo, condivisione e revoca; doppio con tre inviti, un dissenso su quattro e annullamento del risultato; risposta persa dopo la firma; recupero; associazione di un secondo dispositivo.
- Il singolo è passato anche attraverso `wrangler pages dev` con la Pages Function e il Service Binding verso il Worker locale. Verificati `200` sulle opzioni di login, `401` su `/v1/me` senza sessione, fallback SPA, CSP e cache del service worker limitata agli asset.

### Da completare

- Collaudo su telefoni fisici: fotocamera, passkey della piattaforma, installazione e app dalla Home su Android e iPhone, VoiceOver e TalkBack. Matrice di compatibilità e versioni minime.
- Configurazione Cloudflare del pilota: progetto Pages, Service Binding, rate limit con `CF-Connecting-IP` reale e assenza di accesso diretto al Worker.
- CI di FrontEndBalilla e protezioni GitHub non configurate.

## Sviluppo

Node.js 22 o superiore.

```sh
npm ci
npm run dev        # http://localhost:5173, /v1 inoltrato al Worker locale su :8787
npm test           # test unitari
npm run build      # controllo dei tipi e bundle in dist/
npm run test:e2e   # richiede il Worker locale, vedi docs/LOCAL_DEVELOPMENT.md
```

[Guida di sviluppo UI](docs/USER_FLOWS.md) · [Avvio locale](docs/LOCAL_DEVELOPMENT.md) · [Architettura](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md) · [Decisione PWA](docs/adr/0001-pwa.md) · [Framework](docs/adr/0002-framework-pwa.md)

## Requisiti condivisi

- Identità giocatore permanente, alias pubblico e profilo privato facoltativo. Accesso, recupero e aggiunta di dispositivi tramite passkey.
- Partite 1v1 e 2v2 con inviti QR temporanei per squadra e posto. Ogni giocatore firma la propria dichiarazione. Il backend determina consenso, registrazione del risultato ed Elo globale.
- Riconoscimento obbligatorio di una buona giocata dell'avversario, propri autogol e segnalazione facoltativa del campo. Le metriche accessorie restano distinte dal rating.
- Storico, classifica e condivisioni revocabili in sola lettura. Chi riceve un link può consultarlo senza account.
- Budget infrastruttura 0 EUR. Le richieste API passano dal dominio di FrontEndBalilla al Worker interno, con D1 e segreti gestiti da BackendBalilla. Acquisti e pubblicazione richiedono l'autorizzazione del proprietario.

Le modifiche seguono la [governance InitRepo](https://github.com/matiz311/InitRepo) e le [regole del repository](AGENTS.md).
