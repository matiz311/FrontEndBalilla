# ADR 0012 · Riduzione delle richieste durante la partita

Proposta per la demo Android e la PWA del 20 dicembre 2026. Aggiorna la frequenza delle letture dell’ADR 0006. Contratto HTTP, messaggi fra telefoni, verifica delle chiavi ed Elo restano invariati.

## Durante la partita

Il telefono del creatore distribuisce il tabellone. Conferme di consegna, controllo del collegamento, gol, annullamenti e contestazioni del singolo gol passano direttamente fra i telefoni. Quando tutti gli ospiti sono collegati al creatore, il creatore sospende la lettura periodica del dettaglio. Ogni ospite la sospende con il collegamento al creatore. Il canale diretto avvisa gli altri telefoni dopo una firma o una contestazione della partita. L’esito ufficiale viene sempre riletto dal servizio.

La scadenza iniziale arriva dal server quando entra l’ultimo giocatore. Aprire il tavolo non la proroga. Negli ultimi cinque minuti prima della scadenza il creatore può inviare una richiesta di attività senza punteggio se cambia il tabellone. Anche la modifica manuale del punteggio nel modulo può richiederla. Il telefono usa direttamente la nuova scadenza restituita dal servizio e avvisa i telefoni collegati. Senza nuove azioni resta valida la scadenza mostrata. Questo riduce i contatti ma la scadenza non scorre più dopo ogni modifica. Dopo la prima firma valgono i 15 minuti fissati dal server.

## Quando serve la rete

- Creazione, inviti, verifica dei partecipanti e scambio iniziale dei dati cifrati per collegarsi. Il creatore aspetta il primo invito prima di interrogare periodicamente un nuovo tavolo.
- Se il collegamento manca o è in corso la raccolta delle firme, riprende la lettura di sicurezza. La sessione aggiorna lo stato anche al rientro, alla riconnessione, alla scadenza, su avviso di un altro telefono e con «Aggiorna».
- Invio della dichiarazione finale, firma personale e lettura del risultato. Nessun telefono decide da solo se aggiornare la classifica.
- Le prime pagine di partite e storico si riutilizzano in memoria per 20 e 60 secondi rispettivamente. Il profilo si riutilizza per cinque minuti. L’app scarta questi dati al cambio di sessione, su aggiornamento manuale da Gioca e, per le liste interessate, dopo modifiche alla partita. Nessuna risposta API viene salvata su disco.

## Limiti

La vecchia app conserva i suoi timer. Aggiornare tutti i telefoni per misurare il risparmio. Una partita lunga può richiedere il rinnovo della scadenza. La perdita del collegamento può richiedere una nuova negoziazione. Se manca Internet, il tabellone già collegato continua a funzionare ma la scadenza del server resta vincolante. Il controllo automatico degli aggiornamenti Android attende che l’app sia visibile e fuori da operazioni critiche.
