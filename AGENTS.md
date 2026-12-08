# Policy agenti e collaboratori

Baseline: [InitRepo](https://github.com/matiz311/InitRepo). Leggere README, policy, architettura e roadmap prima di modificare codice.
- Il proprietario decide requisiti, costi, pubblicazione e deroghe. ChatGPT integration owner secondo InitRepo; altri agenti lavorano su branch e PR senza merge/auto-merge. Non aggirare i gate. Nessun deploy o piano a pagamento senza autorizzazione esplicita.
- Dopo il bootstrap, ogni modifica su branch isolato; main integrato e verificato. PR con origine, rischi, test realmente eseguiti, limiti, compatibilità tra repo e handoff.
- Nessun dato personale, credenziale, token, chiave o dump in Git, log, fixture o issue. Solo fixture sintetiche.
- Modifiche a protocollo, Elo, schema o autenticazione richiedono ADR e revisione coordinata. Mai cambiare unilateralmente il contratto API.
- Le protezioni tecniche GitHub, CI e deploy non sono ancora configurate/verificate. Non dichiararle operative.
