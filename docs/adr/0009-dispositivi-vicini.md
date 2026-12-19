# ADR 0009 — Segnapunti tra dispositivi vicini

Proposta in prova per [#33](https://github.com/matiz311/FrontEndBalilla/issues/33), 19 dicembre 2026. La causa dello 0–0 sul secondo telefono resta da verificare. Estende l’[ADR 0008](0008-collegamento-automatico.md). Nessun cambiamento al contratto HTTP.

## Collegamento Android

Dopo l’ultimo ingresso la demo chiede i [permessi richiesti da Android](https://developers.google.com/nearby/connections/android/get-started) per la versione installata, inclusa la [rete locale da Android 17](https://developer.android.com/privacy-and-security/local-network-permission). Su Android fino alla versione 12L serve l’autorizzazione alla posizione per la ricerca. L’app non legge coordinate. Il creatore A/0 si annuncia e ciascun ospite lo cerca con [Nearby Connections](https://developers.google.com/nearby/connections/overview) in modalità a stella. Google Play Services gestisce Bluetooth e Wi-Fi e può raccogliere metriche d’uso e diagnostica. Non si apre manualmente un hotspot. Si interrompe la ricerca una volta stabiliti i canali o terminati i tentativi.

Per filtrare i candidati radio si usa un identificativo derivato da partita e giocatore. È osservabile e correlabile nella stessa partita. Non prova l’identità. Prima di accettare, i due telefoni calcolano l’impronta SHA-256 del [token di autenticazione della connessione](https://developers.google.com/android/reference/com/google/android/gms/nearby/connection/ConnectionInfo). Attraverso la rotta di segnalazione della coppia, ciascuno invia l’impronta in una busta JWE distinta (tipo nearby) e verifica quella ricevuta, partita, mittente e destinatario. Il token grezzo rimane sul dispositivo. Come nell’ADR 0008 si fa affidamento sul servizio per associare le chiavi ai giocatori. Nessuna conferma manuale tra dispositivi.

Se manca un permesso, il servizio Google è assente o il tentativo non si completa entro 22 secondi dalla disponibilità dei permessi, si passa a WebRTC diretto. I browser usano solo WebRTC. Serve internet per instaurare o ripristinare il canale. I gol viaggiano solo tra telefoni. In questa demo ogni tabellone deve rientrare in un singolo payload di byte Nearby. Un tabellone troppo grande interrompe il collegamento. Il creatore deve tenere aperta la partita.

## Consegna

Estensione facoltativa del protocollo locale v3. L’ospite annuncia il supporto alle conferme in hello. Il creatore numera i tabelloni e mostra quante conferme ha ricevuto per l’ultima revisione. Ogni ospite conferma dopo la validazione del tabellone. Prima della prima ricezione compaiono trattini. Ogni quattro secondi in primo piano il creatore ritrasmette il tabellone se manca la conferma, altrimenti verifica il canale con un breve messaggio. Dopo tre intervalli senza risposta il controllo seguente chiude il canale e ne avvia il ripristino. Le conferme indicano la ricezione da parte dell’app e non sostituiscono le firme dei giocatori.

Ripetere le [prove 22–25](../HUMAN_TESTING.md) con la stessa demo sui telefoni. La build e le simulazioni non verificano le radio fisiche.
