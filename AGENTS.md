# FrontEndBalilla — guida per agenti AI

Prima di modificare il progetto leggere `README.md` e controllare issue e PR aperte, incluse le draft e le PR impilate: gran parte del lavoro attivo non è ancora su `main`.

## Decisioni di progetto da rispettare
- PWA mobile-first con TypeScript e API WebAuthn; **framework UI ancora da valutare**: non preselezionare framework, design system o librerie di componenti senza decisione del proprietario.
- Priorità a semplicità, accessibilità e basso consumo di risorse.
- Budget infrastruttura 0 EUR: nessun piano a pagamento, dominio, store o deploy senza autorizzazione esplicita del proprietario.
- Il client non decide l'Elo e non conserva segreti del backend; niente dati personali o credenziali in codice, test, issue o servizi esterni.
- Governance generale: InitRepo (https://github.com/matiz311/InitRepo). La regola sugli strumenti AI è proposta in InitRepo PR #5, in attesa di integrazione: finché non è mergiata non va dichiarata vigente, ma questa guida ne anticipa i principi approvati dal proprietario il 20/12/2026.
- Modifiche su branch isolati e PR; merge secondo la policy InitRepo (ChatGPT integration owner per il proprietario), mai merge o push diretto su `main` da parte di altri agenti.

## Strumenti AI consigliati
- Metodo: Ponytail (codice minimo, riuso prima di scrivere) — https://github.com/DietrichGebert/ponytail
- Contesto repo: Graphify in locale (grafo AST, mai cloud; `graphify-out/` non si committa senza accordo) — https://github.com/Graphify-Labs/graphify
- Verifica UI/E2E: strumenti locali gratuiti, ad esempio Playwright in locale — https://github.com/microsoft/playwright-mcp
- Nessun upload di codice o dati del progetto su servizi cloud di indicizzazione, compressione o handoff senza autorizzazione esplicita del proprietario; documentazione pubblica di librerie solo da fonti pubbliche.
- Gli strumenti non devono introdurre dipendenze, costi o deploy che il progetto non ha deciso.
