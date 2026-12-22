# Policy agenti e collaboratori

Baseline: [InitRepo](https://github.com/matiz311/InitRepo). Leggere README, policy, architettura e roadmap prima di modificare codice.
- Il proprietario decide requisiti, costi, pubblicazione e deroghe. ChatGPT integration owner secondo InitRepo; altri agenti lavorano su branch e PR senza merge/auto-merge. Non aggirare i gate. Nessun deploy o piano a pagamento senza autorizzazione esplicita.
- Dopo il bootstrap, ogni modifica su branch isolato; main integrato e verificato. PR con origine, rischi, test realmente eseguiti, limiti, compatibilità tra repo e handoff.
- Nessun dato personale, credenziale, token, chiave o dump in Git, log, fixture o issue. Solo fixture sintetiche.
- Modifiche a protocollo, Elo, schema o autenticazione richiedono ADR e revisione coordinata. Mai cambiare unilateralmente il contratto API.
- CI pubblica in `.github/workflows/`: senza accesso al backend. Unica eccezione decisa dal proprietario il 13/12/2026: i segreti della chiave di firma Android, usati solo da `android.yml` e `publish.yml` e mai esposti alle PR da fork ([ADR 0004](docs/adr/0004-app-android.md)). I test con il Worker reale appartengono alla CI privata di BackendBalilla. Protezioni del ramo e deploy non sono configurati: non dichiararli operativi.
- Le release dell'app si pubblicano in automatico dal ramo `release/app` secondo [VERSIONING_POLICY.md](VERSIONING_POLICY.md): aggiornare insieme `package.json`, `CHANGELOG.md` e `RELEASE_NOTES.it.md`. Non riscrivere release già pubblicate e non cambiare mai la chiave di firma.
- La repository è pubblica dal 13/12/2026: niente riferimenti a file privati, ID di account o nomi di infrastruttura non necessari ([audit](docs/PUBLIC_RELEASE.md)). Il contratto `/v1` si modifica solo in `contract/v1.json` e `docs/API.md`, con revisione coordinata.
- Design (decisione del proprietario del 22/12/2026): ogni modifica all'interfaccia segue [DESIGN.md](DESIGN.md) e [docs/RISORSE_ESTERNE.md](docs/RISORSE_ESTERNE.md), in qualunque sessione o chat. Leggerli prima di toccare schermate, stili, icone o temi; niente kit di componenti, icone o temi esterni senza un ADR.
- A ogni integrazione rivedere lo stato tecnico in README.md (la CI lo richiede per le modifiche tecniche).
- Segnalazioni (decisione del proprietario del 13/12/2026): ogni problema segnalato dal proprietario o dai tester diventa una issue di questa repository con etichetta `segnalazione`, più `bug` o `enhancement`. La issue è una richiesta di supporto e riporta:
  - versione dell'app e telefono;
  - cosa succede e cosa ci si aspetta;
  - causa e correzione, con versione o PR;
  - stato: aperta finché la correzione non è verificata, poi chiusa come completata.

  Le cause nel backend si correggono in BackendBalilla e qui si citano senza dettagli dell'infrastruttura. Le vulnerabilità di sicurezza non vanno in una issue pubblica: si segnalano in privato secondo SECURITY.md di BackendBalilla. Niente screenshot con dati personali.

## Strumenti AI consigliati
Sezione subordinata alle regole sopra e alla baseline InitRepo. La regola sugli strumenti AI è proposta in InitRepo PR #5, in attesa di integrazione: finché non è mergiata non va dichiarata vigente, ma questa sezione ne anticipa i principi approvati dal proprietario il 20/12/2026.
- Metodo: Ponytail (codice minimo, riuso prima di scrivere) — https://github.com/DietrichGebert/ponytail
- Contesto repo: Graphify in locale (grafo AST, mai cloud; `graphify-out/` non si committa senza accordo) — https://github.com/Graphify-Labs/graphify
- Verifica UI/E2E: strumenti locali gratuiti, ad esempio Playwright in locale — https://github.com/microsoft/playwright-mcp
- Nessun upload di codice o dati del progetto su servizi cloud di indicizzazione, compressione o handoff senza autorizzazione esplicita del proprietario; documentazione pubblica di librerie solo da fonti pubbliche.
- Gli strumenti non devono introdurre dipendenze, costi o deploy che il progetto non ha deciso.
