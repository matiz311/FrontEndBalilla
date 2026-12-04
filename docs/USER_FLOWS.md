# Flussi UX
1. Registrazione: nome/cognome privati, alias pubblico, passkey; consenso e recupero da definire. Accesso e profilo con Elo, vittorie/sconfitte, storico.
2. Nuova partita: QR temporaneo, doppia identificazione/conferma. Nessun PII nel QR; mostra alias e identità verificata dall'API. MVP 1v1, doppio futuro.
3. Risultato: punteggio proprio/avversario, buona giocata dell'avversario obbligatoria (mai la propria), propri autogol, eventuali problemi del campo. Riepilogo e conferma con passkey.
4. Attesa: stato pending; se discordante contested senza Elo; nuova dichiarazione e nuove firme. Se confermata, differenza Elo dal server e ricevuta. Niente rating locale.
5. Storico, classifica globale, statistiche tecniche/sportività separate dall'Elo. Condivisione partita o classifica con link revocabile di sola lettura.
6. Stati rete assente, sessione scaduta, QR scaduto, revoca, incompatibilità API, quota e errori accessibili. Non perdere dati non sensibili in attesa; nessuna memorizzazione privata persistente senza progettazione.
Accessibilità: navigazione tastiera, label, contrasto, touch target e messaggi testuali; collaudo Android/iOS browser prima di dichiarare installabilità.
