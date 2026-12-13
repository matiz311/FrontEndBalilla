# Apertura pubblica di FrontEndBalilla — audit

La visibilità della repository cambia solo per decisione del proprietario. Prima di renderla pubblica completare questa lista. BackendBalilla resta privata.

## Separazione già in atto

| Elemento pubblico in FrontEndBalilla | Stato |
| --- | --- |
| Interfaccia, asset, manifest, service worker, `version.json` | In `src/`, `public/`, `tools/` |
| Gateway `/v1` (Pages Function), routing, header di sicurezza | `functions/`, `public/_routes.json`, `public/_headers` |
| Contratto API pubblico | `contract/v1.json`, `docs/API.md` |
| Sviluppo e test senza backend | `mock/`, CI su mock, anteprime con mock nel browser |
| Changelog pubblico, pagine informative | `CHANGELOG.md`, `RELEASE_NOTES.it.md`, `/info`, `/privacy`, `/condizioni` (bozze) |
| Guida al deploy e al collaudo | `docs/CLOUDFLARE.md`, `docs/HUMAN_TESTING.md` |

I test con il Worker reale girano nella CI privata di BackendBalilla, che clona FrontEndBalilla. In questa repository non ci sono credenziali, artefatti o codice del backend.

## Da verificare prima del cambio di visibilità

- [ ] **Cronologia Git.** Eseguire gitleaks su tutta la cronologia (CI, job `security`) e controllare a mano i messaggi di commit. I commit iniziali citano commit, issue e PR di BackendBalilla: sono riferimenti, non segreti. Decidere se mantenerli.
- [ ] **Riferimenti alla repository privata.** Cercare `BackendBalilla` in documenti, commenti e descrizioni di PR e issue. I link a file privati vanno sostituiti con `docs/API.md`. Restano le menzioni del nome e i rimandi alle issue di coordinamento, che non saranno accessibili al pubblico.
- [ ] **Issue e PR.** Le discussioni esistenti diventano pubbliche: rileggerle per verificare che non contengano dati personali, nomi di infrastruttura, ID di account Cloudflare o decisioni riservate.
- [ ] **Workflow.** Controllare che nessun workflow usi segreti su eventi da fork. `preview.yml` esclude le PR da fork e usa l'environment `preview`. Abilitare le protezioni del ramo `main` (disponibili gratuitamente sulle repository pubbliche) con la CI obbligatoria.
- [ ] **Artefatti e release.** Gli artefatti di Actions e le bozze di release diventano scaricabili: contengono solo il build pubblico.
- [ ] **Configurazioni.** `wrangler.toml` resta escluso da Git. `wrangler.pages.example.toml` contiene solo segnaposto.
- [ ] **Licenza.** Scegliere una licenza o dichiarare esplicitamente «tutti i diritti riservati».
- [ ] **Segnalazioni di sicurezza.** Indicare in `SECURITY.md` un canale privato, per esempio le segnalazioni private di GitHub.
- [ ] **Bozze legali.** Le pagine privacy e condizioni d'uso sono bozze. Vanno approvate dal titolare prima dell'apertura del servizio al pubblico.
