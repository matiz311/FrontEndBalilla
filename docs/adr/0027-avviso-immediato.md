# ADR 0027 · Avviso immediato con Firebase

- Stato: **accettata**. Data: 29/12/2026. Origine: piano approvato dal proprietario. Decisione sul servizio nell'[ADR 0031 di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0031-avviso-immediato-firebase.md).

## Decisione

- Firebase Cloud Messaging fa da campanello: arriva un messaggio vuoto e l'app esegue subito il controllo già esistente (`NotifyWorker`). Testi, icone e canali delle notifiche non cambiano. A Google non arrivano alias, partite o punteggi.
- L'app si registra solo dopo l'accesso e chiede la cancellazione all'uscita. Il gettone di notifica autorizza `POST /v1/notify/push`, così la registrazione funziona anche senza aprire la schermata.
- Con Balilla sullo schermo il segnale si ignora: bastano gli avvisi interni.
- Il controllo periodico resta per i telefoni senza servizi Google e per ogni errore di Firebase.
- Nuova dipendenza `firebase-messaging` 26.0.3, senza Analytics. Usa l'identificativo dell'installazione (FID), perché i token di registrazione sono superati.

## Limiti

- Dopo un arresto forzato Android non consegna messaggi finché l'app non viene riaperta.
- Se Android limita l'app, il controllo può partire con ritardo.

## Attivazione

La configurazione Firebase sta nel segreto GitHub `BALILLA_GOOGLE_SERVICES_JSON`, scelta del proprietario del 29/12/2026: il contenuto intero di `google-services.json`. `android.yml` e `publish.yml` scrivono il file solo durante la compilazione; Git lo ignora. Senza il segreto `android.yml` produce un APK con Firebase spento, mentre `publish.yml` si ferma.

Il file contiene identificativi e una chiave API che finiscono comunque in ogni APK. La chiave API accetta solo il pacchetto `io.github.matiz311.balilla` firmato con la chiave del progetto, e solo le API di registrazione alle notifiche: un APK di debug non riceve quindi l'avviso immediato. La chiave del servizio non entra mai qui.
