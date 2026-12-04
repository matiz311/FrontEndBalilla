# FrontEndBalilla

Applicazione mobile-first per la piattaforma indipendente di calcio balilla. Repository privata; backend: https://github.com/matiz311/BackendBalilla.

**Stato:** bootstrap documentale, non operativo. Nessuna pubblicazione o integrazione Cloudflare effettuata.

## Requisiti condivisi
- Identità permanente, profilo privato (nome e cognome) e alias pubblico; Elo globale iniziale 1000, nessuna classifica indipendente.
- PWA installabile Android/iOS; niente store a pagamento nell'MVP.
- Scansione reciproca QR temporanei, invio indipendente del risultato, conferma crittografica bilaterale e registrazione una sola volta.
- Riconoscimento obbligatorio di una buona giocata dell'avversario (non propria), autogol auto-dichiarati e segnalazioni campo; metriche separate dall'Elo.
- Storico personale e link di sola lettura revocabili per condividere partite/classifica senza account.
- Nessuna blockchain pubblica: registro verificabile mediante hash come possibile evoluzione; firme non provano che la partita sia realmente avvenuta.
- Budget infrastruttura 0 EUR: nessun piano a pagamento, dominio o deploy senza autorizzazione.

## Architettura
PWA con TypeScript e API WebAuthn; framework UI da valutare, priorità a semplicità, accessibilità e basso consumo di risorse. Hosting previsto su Cloudflare Pages, da autorizzare successivamente. Il client non decide l'Elo e non conserva segreti del backend; usa HTTPS, credenziali gestite dall'autenticatore e API versionate.

## Schermate previste
Registrazione/accesso, profilo e QR, avvio partita e conferma reciproca, risultato e riconoscimento avversario, autogol e problemi del campo, storico, classifica globale e condivisione in sola lettura. Stati espliciti per attesa, contestazione, scadenza e rete assente.

Avvio e test: non ancora disponibili sulla baseline iniziale. Governance: https://github.com/matiz311/InitRepo; primo commit su main necessario per inizializzare il repository vuoto, successive modifiche via branch e PR.
