# Avvio locale

## Anteprima statica

Dalla radice di FrontEndBalilla, avviare l'anteprima HTML.

```sh
python3 -m http.server 8000 --directory src
```

Aprire `http://localhost:8000`. L'anteprima mostra il bootstrap. Le procedure sotto si applicano allo sviluppo della PWA.

## Collegare la PWA al Worker locale

1. Avviare il Worker e applicare le migrazioni su D1 locale seguendo la [procedura di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/9ee0c03ff24f671abfdbe62cea62fc157112371a/docs/LOCAL_DEVELOPMENT.md). Conservare le chiavi di prova nel file locale del backend `.dev.vars`.
2. Avviare il server di sviluppo della PWA. Impostare nel client l'URL del Worker e il RP ID dell'ambiente. Configurare il Worker per ammettere l'origine completa della PWA, inclusi schema e porta.

| Impostazione | Esempio locale verificato sul Worker |
| --- | --- |
| Origine PWA | `http://localhost:5173` |
| URL base del backend | `http://localhost:8787` |
| `BALILLA_ORIGINS` sul Worker | Includere `http://localhost:5173` |
| RP ID nel client e `BALILLA_RP_ID` sul Worker | `localhost` |

3. Aprire l'app dal nome `localhost`. Verificare che il browser completi il preflight e che registrazione, login e una chiamata `GET /v1/me` funzionino dalla vera origine frontend. Usare fixture sintetiche.
4. Eseguire i flussi di gioco con almeno due account distinti. Provare il doppio con quattro account. Nel browser, controllare codici di risposta, roster, stato e flag `submittedByMe` senza salvare i token nelle tracce di test. [Checklist di collaudo](USER_FLOWS.md#installazione-e-collaudo)

L'origine `localhost` è utilizzabile sullo stesso dispositivo che serve l'app. Per provare da telefoni fisici usare un'origine HTTPS raggiungibile dai due telefoni, un RP ID compatibile con il suo hostname e l'origine corrispondente in `BALILLA_ORIGINS`. La verifica locale esistente ha usato il Worker e passkey software con l'origine frontend dell'esempio. [Contesti sicuri](https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts) · [WebAuthn](https://www.w3.org/TR/webauthn-3/)

## Ingresso del pilota

Il collegamento diretto a `localhost:8787` serve allo sviluppo locale. Sul pilota il browser usa `/v1` sullo stesso host HTTPS di FrontEndBalilla. Pages Functions inoltra le chiamate al Worker interno tramite Service Binding. Usare un Worker e un D1 di prova separati con segreti e cron configurati in BackendBalilla. Concordare l'host di FrontEndBalilla e il RP ID prima di registrare le passkey di collaudo. [Architettura di deploy](ARCHITECTURE.md#ingresso-https) · [Coordinamento del pilota](https://github.com/matiz311/BackendBalilla/issues/18)
