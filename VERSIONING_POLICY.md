# Versioni e pubblicazione

FrontEndBalilla e BackendBalilla hanno versioni SemVer indipendenti. La serie `0.x` indica lo sviluppo verso l'MVP: le release GitHub sono prerelease. Il namespace `/v1` identifica il contratto pubblico ([docs/API.md](docs/API.md), [`contract/v1.json`](contract/v1.json)), versionato insieme al frontend.

| Incremento | Uso |
| --- | --- |
| MAJOR | Cambiamenti incompatibili dopo la stabilizzazione dell'MVP |
| MINOR | Nuove funzionalità. Nella serie `0.x` può includere incompatibilità documentate |
| PATCH | Correzioni retrocompatibili, incluse quelle urgenti |
| Build ID | Identifica un singolo build: `X.Y.Z+ci.<run>.<tentativo>.<sha12>` in CI, `X.Y.Z+<sha12>.<hash>` in locale. Le PWA installate lo confrontano per riconoscere aggiornamenti e rollback |

## Fonti della versione

- `package.json`: versione SemVer, la stessa del lockfile e del tag `vX.Y.Z`.
- `release/release.json`: versione API (`api`), intervallo backend compatibile (`compatibleBackend`), versione minima dei client installati (`minimumVersion`), motivo dell'eventuale aggiornamento obbligatorio (`mandatoryReason`).
- `CHANGELOG.md`: note pubbliche per i giocatori, una sezione `## X.Y.Z — data` per versione. Il build le include in `/version.json` e l'app le mostra.

`/version.json` e `/sw.js` sono generati dal build e pubblicati con la PWA ([ADR 0003](docs/adr/0003-aggiornamenti-in-app.md)). Non contengono segreti, dati utente o riferimenti all'infrastruttura interna.

## Preparare una versione

1. PR con il nuovo numero in `package.json` e nel lockfile (`npm version --no-git-tag-version X.Y.Z`), la sezione del changelog e lo stato tecnico del README.
2. Verificare `compatibleBackend` rispetto alla versione del Worker che sarà in servizio. Se i client precedenti non possono più usare il servizio, alzare `minimumVersion` e scrivere `mandatoryReason`: è l'unico caso di aggiornamento obbligatorio.
3. Dopo la revisione e il merge, la [CI](.github/workflows/ci.yml) verifica il commit e produce l'artefatto del build.

## Pubblicare

1. **Actions → Frontend release** su `main`: senza SHA è una prova. Con lo SHA completo approvato dal proprietario crea una bozza di prerelease con archivio, `SHA256SUMS.txt` e `BUILD_INFO.json`.
2. Il deploy su Cloudflare Pages è un'azione separata e autorizzata del proprietario ([docs/CLOUDFLARE.md](docs/CLOUDFLARE.md#5-primo-deploy-del-pilota)). Il merge e la release non pubblicano nulla in automatico.
3. Dopo le verifiche del deploy, pubblicare la bozza.

## Rollback

Ripubblicare l'artefatto precedente o usare il rollback dei deploy di Pages. Le PWA installate lo riconoscono dal `buildId` e propongono il ritorno senza reinstallazione. Il rollback del frontend non modifica Worker né D1, che seguono la procedura del backend. Conservare tag e artefatti di ogni versione pubblicata.
