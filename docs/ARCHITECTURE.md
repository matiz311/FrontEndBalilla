# Architettura frontend

La direzione del progetto è una PWA mobile-first in TypeScript. Valutare il framework con una prova su fotocamera, WebAuthn, accessibilità e dimensioni del bundle. L'hosting previsto è Cloudflare Pages con Worker separato. Il backend decide stato, consenso e Elo. [ADR PWA](adr/0001-pwa.md) · [Contratto backend](https://github.com/matiz311/BackendBalilla/blob/9ee0c03ff24f671abfdbe62cea62fc157112371a/docs/API.md)

## Componenti applicativi

- Navigazione mobile e vista di ingresso per inviti, associazione dispositivo e condivisioni.
- Client HTTP con base URL per ambiente, gestione distinta dei bearer di sessione e condivisione, errori tipizzati e paginazione.
- Adattatore WebAuthn per creazione e uso delle passkey. Origine e RP ID vanno concordati per ciascun ambiente.
- Moduli UI per sessione e profilo, partite e inviti, dichiarazioni, storico, classifica e condivisioni. Mostrare gli stati letti dal server e recuperare l'esito della firma dal dettaglio della partita.

## Dati e cache

Per il primo incremento conservare sessione, token dei link e bozze in memoria. Usare link con fragment per inviti, trasferimenti e condivisioni. Rimuovere il fragment dall'indirizzo dopo la lettura e tenere token, dati privati e risposte API fuori da log e analytics. Le chiavi restano gestite dall'autenticatore e i segreti del Worker nel backend.

Il service worker memorizza risorse statiche e vista offline generica. Le route API usano la rete e restituiscono `Cache-Control: no-store`. Le operazioni firmate richiedono una challenge valida e l'azione del giocatore.

[Guida di sviluppo UI](USER_FLOWS.md) · [Avvio locale](LOCAL_DEVELOPMENT.md) · [Specifica WebAuthn](https://www.w3.org/TR/webauthn-3/)
