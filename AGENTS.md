# Policy agenti e collaboratori

Baseline: [InitRepo](https://github.com/matiz311/InitRepo). Leggere README, policy, architettura e roadmap prima di modificare codice.
- Il proprietario decide requisiti, costi, pubblicazione e deroghe. ChatGPT integration owner secondo InitRepo; altri agenti lavorano su branch e PR senza merge/auto-merge. Non aggirare i gate. Nessun deploy o piano a pagamento senza autorizzazione esplicita.
- Dopo il bootstrap, ogni modifica su branch isolato; main integrato e verificato. PR con origine, rischi, test realmente eseguiti, limiti, compatibilità tra repo e handoff.
- Nessun dato personale, credenziale, token, chiave o dump in Git, log, fixture o issue. Solo fixture sintetiche.
- Modifiche a protocollo, Elo, schema o autenticazione richiedono ADR e revisione coordinata. Mai cambiare unilateralmente il contratto API.
- CI ordinaria senza segreti di produzione e senza accesso al backend. Firma ufficiale solo nel job di pubblicazione tramite environment `android-release` limitato al ramo di release; completare la migrazione dei segreti e le protezioni secondo [runbook](docs/RELEASE_SECURITY.md) prima di attivare il nuovo flusso. Test contro Worker reale nella CI privata. Non dichiarare le protezioni operative prima della verifica.
- Le release dell'app si pubblicano in automatico dal ramo `release/app` secondo [VERSIONING_POLICY.md](VERSIONING_POLICY.md): aggiornare insieme `package.json`, `CHANGELOG.md` e `RELEASE_NOTES.it.md`. Non riscrivere release già pubblicate e non cambiare mai la chiave di firma.
- La repository è pubblica dal 13/12/2026: niente riferimenti a file privati, ID di account o nomi di infrastruttura non necessari ([audit](docs/PUBLIC_RELEASE.md)). Il contratto `/v1` si modifica solo in `contract/v1.json` e `docs/API.md`, con revisione coordinata.
- A ogni integrazione rivedere lo stato tecnico in README.md (la CI lo richiede per le modifiche tecniche).

- Per decisione del proprietario del 13/12/2026 (#12), Claude opera sul frontend; se occorre una modifica server, usare `[backend-required]` nella PR, senza modificare il backend. ChatGPT gestisce la valutazione e il lavoro server. Non promuovere candidati senza `backend/compatibility` sullo SHA esatto. [Handoff](docs/BACKEND_HANDOFF.md).
