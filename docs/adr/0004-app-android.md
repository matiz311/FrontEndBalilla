# ADR 0004 — App Android con Capacitor

Stato: decisioni del proprietario del 13 dicembre 2026 ([#7](https://github.com/matiz311/FrontEndBalilla/issues/7)), da rivedere con la PR #8. I link dell'app e il sito del server sono cambiati con l'[ADR 0005](0005-link-sul-sito-del-progetto.md). Estende l'ADR 0002 (framework) e l'ADR 0003 (aggiornamenti) per l'app nativa.

## Contesto

Il proprietario vuole un'app installabile e non una pagina web. I vincoli sono:

- costo zero;
- nessuna pubblicazione sugli store;
- build con GitHub Actions in FrontEndBalilla;
- aggiornamento dall'app stessa senza finestra di reinstallazione;
- file di installazione nelle release di questa repository, che diventa pubblica.

Non sono disponibili dispositivi Apple.

## Decisione

1. **Capacitor 9** racchiude lo stesso codice Preact in un'app Android (`android/`, `io.github.matiz311.balilla`). La parte web dell'app si compila con `VITE_NATIVE=1` (`tools/app-build.sh`). Il codice nativo non entra nel bundle della PWA. iPhone è sospeso.
2. **Firma.** Una sola chiave EC del progetto, generata il 13/12/2026 e conservata dal proprietario e nei segreti `BALILLA_KEYSTORE_BASE64` e `BALILLA_KEYSTORE_PASSWORD`. Non cambia mai, perché da lei dipendono passkey e aggiornamenti. Deroga voluta dal proprietario alla regola «CI senza segreti»: i segreti servono solo ai workflow `android.yml` e `app-release.yml` e non sono disponibili alle PR da fork.
3. **Passkey native** con il Credential Manager (`@capgo/capacitor-passkey`):
   - RP ID `bou5p2d.pages.dev`, con `/.well-known/assetlinks.json` (relazione `get_login_creds`, impronta della chiave);
   - l'origine firmata è `android:apk-key-hash:<SHA-256>`, accettata dal Worker solo per WebAuthn tramite `BALILLA_APP_ORIGINS` (BackendBalilla #24);
   - le passkey create dal sito non valgono nell'app: chi passa all'app si registra di nuovo o usa il codice di recupero.
4. **Sessione persistente solo nell'app.** Il token di sessione resta nell'archivio protetto dal Keystore (`capacitor-secure-storage-plugin`) fino alla scadenza (30 giorni, lato server) o al logout. La passkey resta obbligatoria per accesso, firme, contestazioni e autorizzazione dei dispositivi. La PWA non cambia: sessione solo in memoria.
5. **Chiamate API** con HTTP nativo verso `https://bou5p2d.pages.dev/v1`, senza intestazione `Origin` e con token Bearer, come già ammesso dal router del Worker. Il contratto `/v1` non cambia.
6. **Aggiornamenti** (sostituiscono il service worker nell'app; quando si installano lo decide ora l'[ADR 0024](0024-aggiornamenti-discreti.md)):
   - l'app legge `update.json` dell'ultima release a ogni avvio, al ritorno in primo piano e ogni 10 minuti;
   - una versione con `versionCode` maggiore si installa da sola fuori dalle operazioni critiche (`src/lib/critical.ts`);
   - `BalillaUpdater` scarica solo da `github.com/matiz311/FrontEndBalilla/releases/download/`, segue i reindirizzamenti HTTPS solo verso GitHub e verifica dimensione e SHA-256;
   - l'installazione usa `PackageInstaller` con `USER_ACTION_NOT_REQUIRED` (Android 12+), dopo il permesso «installa app» concesso una volta;
   - dove Android chiede conferma compare quella standard;
   - Android rifiuta gli APK firmati con un'altra chiave;
   - `versionCode` = MAJOR·10000 + MINOR·100 + PATCH, quindi un rollback è una nuova versione.
7. **Release automatiche** (decisione del proprietario del 13/12/2026, schema di WinNAT-UI):
   - un push sul ramo `release/app` pubblica la versione di `package.json` come release `Balilla vX.Y.Z` (tag `vX.Y.Z`), se non esiste già;
   - la release contiene APK firmato, `update.json`, `SHA256SUMS.txt` e `BUILD_INFO.json`, con le note della sezione di `CHANGELOG.md`;
   - il workflow `publish.yml` verifica che la firma corrisponda ad `assetlinks.json`;
   - non serve più l'approvazione per singola versione: restano obbligatori test e note complete ([VERSIONING_POLICY.md](../../VERSIONING_POLICY.md)).

## Conseguenze e verifiche aperte

- Sul telefono restano da verificare:
  - aggiornamento senza finestra;
  - riapertura dopo l'aggiornamento (`MY_PACKAGE_REPLACED` può essere bloccato da Android);
  - fotocamera per i QR nella WebView.
- Google sta introducendo la registrazione degli sviluppatori anche per le app installate fuori dal Play Store. Prima di distribuire l'APK oltre i tester va verificato l'obbligo in Italia.
- Il sito su `bou5p2d.pages.dev` resta per `/v1` e `/.well-known`. L'interfaccia web si potrà togliere quando l'app sarà collaudata.
