# ADR 0013 · Schede, amici e posti riservati

Richiesta del 20 dicembre 2026. La versione pubblica Android 0.4.0 è la base del ramo feat/social. Le nuove funzioni si provano con l’artefatto firmato della PR. Il design è affidato a Claude su un ramo derivato da feat/social.

## Punti di integrazione per il design

- Mantenere Community in Profilo, FriendInbox in Gioca e DirectInvites nella sezione Inviti del creatore. I tre componenti in src/components/Social.tsx usano gli elementi e lo stile esistenti. Si possono separare i componenti visivi conservando i nomi accessibili usati nei test.
- I tipi sono in src/lib/types.ts, la logica in src/lib/social.ts, le chiamate in src/lib/api.ts. Le viste non devono conoscere l’URL del servizio, gestire le chiavi, cambiare il protocollo tra telefoni o leggere il profilo privato altrui. Contratto in [API](../API.md).
- Foto e copertina sono facoltative. Mostrare l’avatar di riserva, gestire errore, assenza di amicizie e inviti scaduti. La scheda è privata finché il titolare non sceglie diversamente. Pubblica significa visibile ai giocatori autenticati, esclusi i blocchi.
- Il client riduce le immagini sul dispositivo ed esclude i metadati. Conserva fino a 12 schede nella sessione e riverifica sempre l’accesso prima di riusare i byte. Rubrica e inviti si aggiornano all’apertura, al rientro e su richiesta. Una revisione invariata evita il trasferimento della lista. Nessun controllo sociale periodico nel tabellone. Nessuna notifica push a processo chiuso.
- Gli amici sono reciproci, i preferiti restano su questo telefono. Il blocco riguarda le funzioni sociali. Il profilo mostra i traguardi ricavati dalle statistiche del servizio. I confronti sono calcolati sulle pagine di storico caricate e possono includere le precedenti a richiesta.
- Conservare il QR per utenti occasionali e i controlli manuali per la sincronizzazione. I test sintetici pubblici non simulano le scritture sociali. Il test esteso richiede un servizio locale di prova separato con dati sintetici e BALILLA_SOCIAL_E2E=1.

## Aggiornamento del 20 dicembre 2026

Il design di Profilo, amici e testa a testa è nell'[ADR 0014](0014-profilo-personalizzato.md): `Community` è sostituito dalle viste `MyCard`, `ProfileEditor`, `Friends`, `OtherPlayer` e `Comparisons` in `src/components/Social.tsx`, con la scheda in `src/components/PlayerCard.tsx`. `FriendInbox` e `DirectInvites` restano dove erano. Il mock ora simula schede, amicizie e blocchi.
