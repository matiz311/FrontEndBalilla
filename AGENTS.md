# Policy agenti e collaboratori

Baseline: [InitRepo](https://github.com/matiz311/InitRepo). Leggere README, policy, architettura e roadmap prima di modificare codice.
- Il proprietario decide requisiti, costi, pubblicazione e deroghe. ChatGPT integration owner secondo InitRepo; altri agenti lavorano su branch e PR senza merge/auto-merge. Non aggirare i gate. Nessun deploy o piano a pagamento senza autorizzazione esplicita.
- Dopo il bootstrap, ogni modifica su branch isolato; main integrato e verificato. PR con origine, rischi, test realmente eseguiti, limiti, compatibilità tra repo e handoff.
- Nessun dato personale, credenziale, token, chiave o dump in Git, log, fixture o issue. Solo fixture sintetiche.
- Modifiche a protocollo, Elo, schema o autenticazione richiedono ADR e revisione coordinata. Mai cambiare unilateralmente il contratto API.
- CI pubblica in `.github/workflows/`: deve restare senza segreti e senza accesso al backend. I test con il Worker reale appartengono alla CI privata di BackendBalilla. Protezioni del ramo e deploy non sono configurati: non dichiararli operativi.
- La repository potrà diventare pubblica: niente riferimenti a file privati, ID di account o nomi di infrastruttura non necessari ([audit](docs/PUBLIC_RELEASE.md)). Il contratto `/v1` si modifica solo in `contract/v1.json` e `docs/API.md`, con revisione coordinata.
- A ogni integrazione rivedere lo stato tecnico in README.md (la CI lo richiede per le modifiche tecniche).
