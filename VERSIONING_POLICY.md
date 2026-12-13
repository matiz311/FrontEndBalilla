# Versioning e pubblicazione — FrontEndBalilla

Schema ripreso da [WinNAT-UI](https://github.com/matiz311/WinNAT-UI/blob/main/VERSIONING_POLICY.md) e adattato all'app Android e alla PWA.

## Stato — 13 dicembre 2026

| Versione | Tipo | Contenuto | Commit |
| --- | --- | --- | --- |
| v0.1.0 | Web | PWA del pilota `bou5p2d.pages.dev` | `93c6ad4` |
| v0.2.0 | App Android | Prima app Capacitor | `9b1fc49` |
| v0.2.1 | App Android | Icona, errori delle passkey, release automatiche | ramo `release/app` |

## Fonte della versione

La versione segue `MAJOR.MINOR.PATCH` (SemVer). La fonte è `package.json`. Ne derivano:

- `versionName` dell'APK, uguale alla versione;
- `versionCode` dell'APK, uguale a MAJOR·10000 + MINOR·100 + PATCH;
- `/version.json`;
- il tag Git `vX.Y.Z`;
- la GitHub Release `Balilla vX.Y.Z`;
- `update.json`.

Questi valori devono coincidere.

L'identificativo di una build è distinto dalla versione: `X.Y.Z+ci.<run>.<attempt>.<sha>` per la CI, `+app.` per l'app, `+pilot.` per il sito. Non crea tag né release.

| Categoria | Quando | Sezioni obbligatorie nel CHANGELOG |
| --- | --- | --- |
| MAJOR | Cambi incompatibili, per esempio una nuova versione dell'API o la rotazione della chiave di firma | Sintesi, Funzionalità, Correzioni, Limiti |
| MINOR | Funzionalità significative compatibili | Sintesi, Funzionalità, Correzioni, Limiti |
| PATCH | Correzioni e rifiniture | Correzioni, Limiti e verifica |
| BUILD | Ogni esecuzione dei workflow: artefatto senza nuova versione | Nessuna |

FrontEndBalilla e BackendBalilla hanno versioni SemVer indipendenti. Il namespace `/v1` identifica il contratto pubblico ([docs/API.md](docs/API.md), [`contract/v1.json`](contract/v1.json)), versionato insieme al frontend. Nella serie `0.x` una MINOR può includere incompatibilità documentate. Le release dell'app **non** sono marcate come prerelease, perché le app installate leggono l'ultima release pubblicata (`releases/latest`).

`release/release.json` contiene:

- `api`: versione dell'API;
- `compatibleBackend`: intervallo di backend compatibile;
- `minimumVersion`: versione minima dei client installati;
- `mandatoryReason`: motivo dell'eventuale aggiornamento obbligatorio.

Se i client precedenti non possono più usare il servizio, alzare `minimumVersion` e scrivere `mandatoryReason`: è l'unico caso di aggiornamento obbligatorio. Il build include `RELEASE_NOTES.it.md` in `/version.json` e in `update.json`, e l'app mostra le ultime cinque versioni.

## Pubblicazione automatica (decisione del proprietario del 13 dicembre 2026)

1. Aggiornare `package.json`, la sezione `## [X.Y.Z] - data` di `CHANGELOG.md` e la sezione `## X.Y.Z — data` di `RELEASE_NOTES.it.md`.
2. Integrare il candidato verificato in `main`, poi promuovere lo stesso commit sul ramo `release/app` protetto. Il workflow [Publish](.github/workflows/publish.yml):
   - controlla provenienza da `main` ed esegue la CI frontend completa prima di accedere alla firma;
   - compila l'APK firmato e verifica che la chiave corrisponda a `public/.well-known/assetlinks.json`;
   - crea il tag `vX.Y.Z` sul commit;
   - pubblica la release `Balilla vX.Y.Z` con APK, `update.json`, `SHA256SUMS.txt` e `BUILD_INFO.json`, segnata come più recente.
3. Le app installate trovano `update.json` dell'ultima release e si aggiornano da sole.

Una versione già pubblicata non viene mai sovrascritta. Il commit successivo produce solo un artefatto, finché la versione non aumenta. Le versioni storiche già pubblicate non vengono ricostruite. Un eventuale recupero di artefatti storici mancanti richiede revisione separata.

Il proprietario ha autorizzato la pubblicazione senza approvazione per singola versione. Restano obbligatori test, firma corretta e note complete. Si torna indietro solo con una nuova versione, perché `versionCode` deve crescere.

## Gate e configurazione

Il gate `backend/compatibility` deve essere positivo sullo SHA esatto da pubblicare, recente e proveniente dall'identità configurata. Non basta la CI con mock. [Handoff backend](docs/BACKEND_HANDOFF.md).


Il job di pubblicazione usa l'environment `android-release`. La sua configurazione effettiva, la rimozione delle copie dei segreti a livello repository, la compatibilità attestata dal backend privato e il collaudo fisico sono prerequisiti operativi descritti in [RELEASE_SECURITY](docs/RELEASE_SECURITY.md). Nessuna nuova versione applicativa per la sola modifica alla pipeline.

## Sito web e rollback

- Il deploy del sito su Cloudflare Pages resta un'azione separata, autorizzata dal proprietario ([docs/CLOUDFLARE.md](docs/CLOUDFLARE.md)). Una release dell'app non pubblica nulla su Cloudflare.
- Il workflow manuale [Frontend release](.github/workflows/release.yml) prepara l'archivio web da `main` per le versioni solo web.
- Rollback del sito: deploy precedente su Pages. Le PWA lo riconoscono dal `buildId`.
- Rollback dell'app: nuova versione con il codice precedente.
- Worker e D1 seguono la procedura di BackendBalilla.

## Integrità

- Ogni APK ha il proprio SHA-256 in `SHA256SUMS.txt` e in `update.json`. L'app lo verifica prima di installare.
- Android installa un aggiornamento solo se è firmato con la stessa chiave. La chiave non va mai cambiata né persa ([ADR 0004](docs/adr/0004-app-android.md)).
- L'APK non è distribuito tramite Google Play e non è verificato da Google Play Protect come app dello store.

- [Release](https://github.com/matiz311/FrontEndBalilla/releases) · [Changelog tecnico](CHANGELOG.md) · [Note per i giocatori](RELEASE_NOTES.it.md)
