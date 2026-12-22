# Architettura frontend

L'app Android include la UI TypeScript, Preact e Vite tramite Capacitor. Il sito statico GitHub Pages è separato dalla WebView installata. La build Android configura l'ingresso HTTPS per `/v1` e scarica i pacchetti dello Shop dal ramo `packs`. Per lo sviluppo web Vite inoltra le richieste al servizio locale o al mock.

Il [segnapunti](adr/0012-traffico-partita.md) sincronizza i gol tra telefoni. Il servizio verifica le dichiarazioni personali e decide risultato ed Elo. [Contratto pubblico](API.md) · [Build Android](../tools/app-build.sh)

## Componenti applicativi

- Navigazione mobile e vista di ingresso per inviti, associazione dispositivo e condivisioni.
- Client HTTP con base assoluta su Android e percorsi relativi `/v1` sul web, gestione distinta dei bearer di sessione e condivisione, errori tipizzati e paginazione.
- Adattatore WebAuthn per creazione e uso delle passkey. Origine e RP ID vanno concordati per ciascun ambiente.
- Moduli UI per sessione e profilo, partite e inviti, dichiarazioni, storico, classifica e condivisioni. Mostrare gli stati letti dal server e recuperare l'esito della firma dal dettaglio della partita.

## Struttura del codice

| Percorso | Contenuto |
| --- | --- |
| `src/lib/api.ts`, `types.ts` | Client `/v1` tipizzato, errori con stato HTTP e `error.code`, timeout, paginazione. |
| `src/lib/webauthn.ts` | Adattatore passkey per registrazione, accesso, trasferimento e firma della dichiarazione. |
| `src/lib/fragment.ts`, `router.ts` | Token di invito, trasferimento e condivisione letti dal fragment e rimossi dall'indirizzo. Percorsi con History API. |
| `src/lib/session.ts`, `drafts.ts` | Sessione, dichiarazioni in corso e inviti creati, solo in memoria. |
| `src/screens/` | Accesso, Gioca, Partita, Invito, Storico, Classifica, Profilo, Dispositivo, Link condiviso. |
| `src/sw/sw-template.js`, `tools/release-plugin.ts` | Service worker e `/version.json` generati per ogni build. |
| `src/lib/updates.ts`, `critical.ts`, `components/Updates.tsx` | Ciclo di aggiornamento, operazioni critiche, banner e pannello versione. [ADR 0003](adr/0003-aggiornamenti-in-app.md) |
| `public/manifest.webmanifest`, `_headers`, `_routes.json` | Manifest, intestazioni di sicurezza, CSP e instradamento della Function. |
| `contract/v1.json`, `docs/API.md` | Contratto pubblico `/v1` leggibile da macchine e persone. |
| `mock/` | Backend sintetico del contratto per sviluppo, CI pubblica e anteprime (`src/preview/`). |
| `functions/v1/[[path]].ts` | Pages Function che inoltra `/v1/*` al Worker interno con il Service Binding `BACKEND`. |

## Ingresso HTTPS

- Il progetto Cloudflare Pages di FrontEndBalilla serve gli asset della PWA e inoltra `/v1/*` con Pages Functions (`_routes.json` limita la Function a quel percorso). Il client usa il dominio della PWA anche per le API.
- Configurare il Service Binding del deploy principale per il Worker interno nello stesso account. Per le route API, preservare percorso, query, metodo, body e header richiesti dal contratto. Restituire lo stato HTTP e gli header del backend, incluso `Cache-Control: no-store`.
- Il Worker resta autoritativo per autorizzazioni e dati. D1, chiavi, cron e log sono configurati in BackendBalilla. Il client riceve solo le risposte delle API previste dall'app.
- Al collaudo verificare che l'ingresso propaghi il `CF-Connecting-IP` fornito da Cloudflare per il rate limit, che l'accesso diretto al Worker da Internet fallisca e che le anteprime Pages restino separate dal backend del pilota.

[Service Binding di Pages](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings) · [Header Cloudflare](https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip-in-worker-subrequests)

## Dati e cache

Per il primo incremento conservare sessione, token dei link e bozze in memoria. Usare link con fragment per inviti, trasferimenti e condivisioni. Rimuovere il fragment dall'indirizzo dopo la lettura e tenere token, dati privati e risposte API fuori da log e analytics. Le chiavi restano gestite dall'autenticatore e i segreti del Worker nel backend.

Il service worker memorizza la shell e gli asset di ogni build in una cache per versione e mostra una vista offline generica. Gli aggiornamenti seguono l'[ADR 0003](adr/0003-aggiornamenti-in-app.md). Le risposte private usano `Cache-Control: no-store`. La bacheca pubblica ammette 30 secondi di cache. Le operazioni firmate richiedono una challenge valida e l'azione del giocatore.

[Guida di sviluppo UI](USER_FLOWS.md) · [Avvio locale](LOCAL_DEVELOPMENT.md) · [Specifica WebAuthn](https://www.w3.org/TR/webauthn-3/)

## Schede e inviti nominativi

Il [modulo sociale](adr/0013-social.md) è indipendente dal segnapunti. Le funzioni mantengono i controlli di accesso del servizio. Non aggiungere le foto alla bacheca, ai link pubblici o agli eventi dei gol.
