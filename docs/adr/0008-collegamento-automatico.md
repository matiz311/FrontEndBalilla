# ADR 0008 — Collegamento automatico del segnapunti

Proposta del 19 dicembre 2026 per [#31](https://github.com/matiz311/FrontEndBalilla/issues/31). Sostituisce lo scambio reciproco di QR e la configurazione ICE dell’ADR 0006. Compatibilità da approvare insieme al servizio.

## Esperienza di gioco

In singolo basta accettare l’invito. Nel doppio il creatore può mostrare un solo QR da leggere dentro Gioca o copiare il codice tavolo. Chi lo riceve può scegliere un posto libero. Il codice raggruppa al massimo tre inviti monouso. Ogni telefono controlla che i posti disponibili appartengano allo stesso doppio. Una sola accettazione per posto, anche in caso di concorrenza. Per riservare i posti usare gli inviti individuali. Il codice tavolo va trattato come un invito privato.

## Collegamento e confini di fiducia

1. A partita completa e aperta, ogni ospite e il creatore A/0 pubblicano una chiave pubblica temporanea per coppia tramite la [rotta autenticata](../API.md). La chiave privata rimane in memoria sul telefono.
2. Il creatore invia l’offerta WebRTC cifrata per l’ospite. L’ospite risponde nello stesso modo. Il formato JWE usa ECDH-ES e A256GCM tramite jose. I telefoni controllano partita, verso, partecipanti e unica sezione dati. L’autenticità delle chiavi pubbliche dipende dal servizio. Viene meno il confronto fisico delle impronte tramite QR.
3. ICE prova il percorso diretto con candidati locali e STUN Cloudflare. STUN e il corrispondente possono vedere indirizzi di rete. Senza TURN, NAT restrittivi e isolamento client possono impedire il collegamento. Provare una rete comune senza isolamento o un hotspot.
4. Il primo tabellone ricevuto abilita i comandi sull’ospite. A/0 verifica l’identità dichiarata rispetto alla coppia e distribuisce il tabellone via DataChannel. Il protocollo v3, le contestazioni, le firme e il calcolo Elo rimangono invariati. In doppio A/0 deve restare disponibile.
5. Le richieste di segnalazione terminano alla connessione. Per riaprire un canale serve internet. Tre tentativi automatici per ciclo, con ripresa al ritorno della rete o in primo piano e comando manuale dopo errori ripetuti. Rimangono attive le letture periodiche della partita e le segnalazioni di attività senza punteggio.

## Verifiche

Collaudare [i casi 22, 23 e 24](../HUMAN_TESTING.md) con app aggiornate su tutti i telefoni. Prima attivare il servizio compatibile. Le versioni che richiedono i QR del segnapunti non negoziano con questa candidata.

[WebRTC](https://webrtc.org/getting-started/peer-connections) · [STUN Cloudflare](https://developers.cloudflare.com/realtime/turn/) · [DataChannel](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Using_data_channels)
