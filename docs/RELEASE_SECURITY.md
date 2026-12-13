# Sicurezza e promozione delle release Android

Stato: proposta di consolidamento #9 (ChatGPT), da integrare dopo #8. Nessun cambio al binario, al contratto API, alla chiave o alle release esistenti. Non dichiarare operativi i controlli amministrativi fino alla verifica.

## Gate
1. Integrare le PR in ordine di dipendenza. Verificare diff, SHA, CI e compatibilità con il backend; niente merge o promozioni concorrenti.
2. Candidato Android: CI pubblica completa (typecheck, test, mock E2E, audit, secret scan), build debug; nessun segreto di firma in CI ordinaria.
3. CI privata backend: registrare commit frontend, commit backend, contratto API, esito integrazione, versione effettivamente distribuita e verifica del login nativo. Nessuna credenziale o log privato nel frontend. Il gate privato non è ancora automatico: l'integration owner verifica le evidenze prima della promozione.
4. Promuovere lo stesso commit integrato in main su release/app. Publish ripete CI senza segreti; solo il job successivo usa la firma ufficiale. Nessuna ricostruzione automatica di release storiche mancanti.
5. Verificare APK, certificato, checksum, versione, manifest aggiornamenti e BUILD_INFO; test su dispositivo. Non sostituire release esistenti.

## Configurazione proprietario (prima di attivare)
- Settings > Rules > Rulesets: proteggere main e release/app da cancellazione e force push; richiedere PR e check effettivamente osservati, risoluzione conversazioni, limitare bypass. Promozione fast-forward controllata da main: definire eccezione strettamente limitata all'integration owner oppure meccanismo che mantenga l'identico SHA; non usare un merge commit su release/app non presente in main. Proteggere anche i tag v* da aggiornamento/cancellazione; consentire creazione al processo autorizzato.
- Settings > Environments > android-release: deployment branches selezionati, soltanto release/app. Configurare i due segreti di firma esistenti nell'environment; verificare disponibilità e rimuovere le copie a livello repository prima di riattivare la distribuzione. Non cambiare chiave. Non pubblicare valori o screenshot. Non richiedere approvazione manuale a ogni release se il gate automatico e l'accesso al branch sono effettivamente applicati.
- Verificare permessi minimi, runner effimeri, protezioni e backup cifrato offline della chiave e password separata. Non archiviare la chiave come artefatto CI. Se manca un prerequisito sospendere la promozione.
- Provare il rifiuto di un candidato non integrato e di un branch non autorizzato in ambiente di test, senza pubblicare APK. Verificare che PR e push ordinari producano soltanto debug.
- L'APK debug non aggiorna l'APK ufficiale e non è idoneo per validare passkey vincolate al certificato ufficiale; usare una release autorizzata per i test fisici o un ambiente di test isolato.
- Verificare la disponibilità dei controlli di attestazione/SBOM e dependency scanning Gradle in una PR successiva. Non dichiarare un audit CVE completo senza eseguirlo.

## Recupero
Rollback applicativo: nuovo versionCode con codice precedente verificato, mai riscrivere tag o release. Conservare una copia cifrata della chiave in luogo separato; test di ripristino offline senza esportarla. In caso di sospetto incidente sospendere la pubblicazione, valutare integrità e accessi in canale privato e concordare recupero con il proprietario. La rotazione della chiave richiede un piano di migrazione Android e passkey.

## Riferimenti
- https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments
- https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows
- https://docs.github.com/en/actions/reference/security/secure-use
- https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets
