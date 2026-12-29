# ADR 0027 · Avviso immediato con Firebase

- Stato: **accettata**, spenta finché manca la configurazione. Data: 29/12/2026. Origine: piano approvato dal proprietario. Decisione sul servizio nell'[ADR 0031 di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0031-avviso-immediato-firebase.md).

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

Serve `android/app/google-services.json` nel build: senza, Firebase non parte. Il file contiene identificativi e una chiave API che finiscono comunque in ogni APK. Prima di aggiungerlo alla repository pubblica servono la conferma del proprietario e la restrizione della chiave a questa app. La chiave del servizio non entra mai qui.
