# ADR 0010 — Il creatore gestisce il collegamento al tavolo

Proposta per [#33](https://github.com/matiz311/FrontEndBalilla/issues/33), 19 dicembre 2026. La demo 72 è arrivata al tentativo WebRTC nonostante i permessi concessi. Il motivo del mancato collegamento Nearby sui telefoni fisici resta da verificare. Estende gli ADR 0008 e 0009. Nessuna modifica al contratto HTTP.

## Flusso

Alla chiusura del gruppo di gioco, A/0 gestisce ciascun collegamento. L’invitato accetta la partita e la sua app partecipa automaticamente. Con permessi concessi e Bluetooth attivo non occorrono altre scansioni, associazioni manuali o cambi di rete. Una nuova autorizzazione del sistema rimane a carico di chi usa Android.

1. Su Android 10 o successivo, A/0 apre un [canale L2CAP Bluetooth LE](https://developer.android.com/reference/android/bluetooth/BluetoothAdapter#listenUsingInsecureL2capChannel()) per ogni ospite e annuncia un UUID casuale, senza nome o identificativi dei giocatori.
2. La rotta di segnalazione esistente autentica i due partecipanti. Il creatore invia all’ospite una busta JWE di tipo ble con UUID, PSM e due chiavi casuali distinte per direzione. La busta è destinata alla chiave pubblica temporanea dell’ospite, con controlli su partita e verso. Al cambio di chiave dell’ospite il creatore rinnova anche le chiavi del canale. L’autenticità della distribuzione delle chiavi dipende dal servizio.
3. Il telefono invitato esegue una [ricerca filtrata](https://developer.android.com/develop/connectivity/bluetooth/ble/find-ble-devices) per quell’UUID e apre il canale. Nessuna fiducia nel trasporto Bluetooth senza associazione. Ogni messaggio è un JWE con algoritmo dir e cifratura A256GCM tramite jose, con progressivo per direzione. Un errore di autenticazione o di sequenza chiude il canale. Prima di inviare il tabellone il creatore verifica il messaggio iniziale dell’ospite. L’UUID è visibile durante l’annuncio e non costituisce una credenziale.
4. Si arrestano annuncio e ricerca alla connessione o alla scadenza. In caso di insuccesso si provano Nearby e WebRTC. L’app ripete il ciclo con pause, solo per i giocatori mancanti e con partita aperta, in primo piano e online. I dettagli locali sono facoltativi e non contengono indirizzi, chiavi o punteggi.

Internet serve per il collegamento iniziale e per ristabilirlo. I gol e le conferme viaggiano solo tra telefoni. Restano possibili interruzioni su dispositivi privi di supporto LE CoC, con limiti agli annunci simultanei o radio disattivate. Il limite di un frame cifrato è 128 KiB. Una connessione abusiva può interrompere un tentativo senza leggere il tabellone. Non c’è un servizio di inoltro remoto. I test simulati non validano le radio. Collaudare i casi 22–26.
