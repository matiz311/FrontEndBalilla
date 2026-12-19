# Collaudo su smartphone — checklist

Da eseguire sul pilota (`https://<progetto>.pages.dev`) dopo le verifiche tecniche di [CLOUDFLARE.md](CLOUDFLARE.md#6-verifiche-dopo-ogni-deploy). Usare solo account e alias di prova. Non riportare in issue codici di recupero, link con token, screenshot con QR validi o dati personali.

## Dispositivi

| Sigla | Dispositivo minimo | Browser | Modalità |
| --- | --- | --- | --- |
| A1 | Android recente (per esempio Pixel o Samsung con Android 14+) | Chrome stabile | Scheda del browser |
| A2 | Stesso telefono | App installata da Chrome (menu → Installa app) | Icona Home |
| I1 | iPhone con iOS 17+ | Safari | Scheda del browser |
| I2 | Stesso iPhone | Condividi → Aggiungi alla schermata Home | Icona Home |

Per ogni prova annotare modello, versione di sistema e browser, modalità (browser o Home), versione e `buildId` dell'app (Profilo → Versione), esito e note.

## Prove

| # | Prova | Dispositivi | Atteso |
| --- | --- | --- | --- |
| 1 | Installazione | A2, I2 | Icona e nome «Balilla», apertura a schermo intero, nessuna barra del browser, aree sicure rispettate (notch, barra gesti) |
| 2 | Registrazione | A1, I1 | Alias, nome e cognome facoltativi, passkey del sistema (impronta o volto). Il codice di recupero si copia, compare una volta e la conferma «Ho salvato» è obbligatoria |
| 3 | Annullamento della passkey | A1, I1 | Annullando il dialogo compare un messaggio comprensibile, il modulo resta compilato e si può riprovare |
| 4 | Accesso | A2, I2 | Dopo la chiusura dell'app si accede con la passkey. Senza passkey sul dispositivo compare l'errore di accesso |
| 5 | Singolo con QR | A1 + I1 | A crea, I inquadra il QR con la fotocamera dell'app e poi con quella di sistema (link). La squadra è visibile prima di accettare. Le due dichiarazioni concordi confermano il risultato e l'Elo cambia in classifica |
| 6 | Fotocamera negata | A1, I1 | Negando il permesso compare l'invito a incollare. L'invito incollato funziona e uscendo dalla schermata l'indicatore della fotocamera si spegne |
| 7 | Invito non valido | A1, I1 | Un QR scaduto (10 minuti), revocato o già usato mostra «Invito scaduto, revocato o già usato» |
| 8 | Doppio | 4 telefoni o 4 profili | Tre inviti, quattro dichiarazioni. Con 3 concordi il risultato è confermato, con 2 contro 2 compare «Senza consenso» |
| 9 | Contestazione | Qualsiasi | Su una partita in corso porta ad «Annullata». Su un risultato confermato porta a «Risultato annullato» e storico e classifica si aggiornano |
| 10 | Risposta persa | A1 | Modalità aereo subito dopo «Firma e invia», poi rete di nuovo attiva e «Aggiorna»: nessuna seconda richiesta di firma se la dichiarazione è registrata |
| 11 | Rete instabile | A2, I2 | Senza rete compare il banner «Sei offline» e le azioni mostrano un errore di connessione senza perdere il modulo. Al ritorno della rete «Aggiorna» riprende |
| 12 | Storico e classifica | A1, I1 | «Carica altri» funziona. Le partite annullate sono barrate |
| 13 | Condivisione | A1 → I1 senza accesso | Il link si apre senza account. Dopo la revoca dal Profilo mostra «Link non disponibile» |
| 14 | Recupero | I1 | Con il codice si crea una nuova passkey e compare un nuovo codice. Il vecchio dispositivo torna all'accesso |
| 15 | Secondo dispositivo | A2 ↔ I2, in entrambi i sensi | QR dal Profilo, passkey creata sul nuovo, impronte identiche sui due schermi, approvazione, conferma. Il nuovo accede allo stesso alias e il vecchio continua ad accedere. Provare anche l'annullamento e la scadenza dopo 5 minuti |
| 16 | Aggiornamento | A2, I2 | Dopo un nuovo deploy: banner «Aggiornamento disponibile» al ritorno in primo piano o con «Controlla aggiornamenti». «Più tardi» lo nasconde. «Aggiorna ora» ricarica una volta e mostra la nuova versione. Serve un nuovo accesso |
| 17 | Aggiornamento differito | A2 | Con un QR di invito aperto, «Aggiorna ora» rimanda l'aggiornamento al termine. Uscendo dalla partita l'app si aggiorna |
| 18 | Rollback | A2, I2 | Dopo il rollback del deploy compare «Versione ripristinata disponibile» e l'app torna alla versione precedente senza reinstallazione |
| 19 | Accessibilità | A1 con TalkBack, I1 con VoiceOver | Titoli, stati e pulsanti letti correttamente, ordine di navigazione logico, messaggi di errore annunciati. Con testo ingrandito al 200% nessun contenuto tagliato |
| 20 | Link diretti e indietro | A2, I2 | I link di invito, dispositivo e condivisione aprono l'app installata o il browser in modo coerente. Il tasto Indietro non riapre i token rimossi dall'indirizzo |
| 22 | Segnapunti tra i telefoni | A1 + A2, due account, stessa Wi‑Fi; poi hotspot di un telefono | Con la partita aperta su entrambi: sul telefono dell'autore «Collega i telefoni», l'altro inquadra il QR, mostra la risposta, l'autore la inquadra. Alternare «Gol!», «Autogol» e «Annulla il mio ultimo tocco»: ogni variazione compare subito sull'altro telefono, anche con i dati mobili spenti. Interrompere solo la connessione locale: sul telefono ospite deve risultare non collegato e i pulsanti dei gol devono disattivarsi. Se un tocco rimane in attesa, il riepilogo non è firmabile; riprendere la stessa Wi-Fi/hotspot e rifare i QR: confrontare i parziali, controllare che il tocco confermato sia contato una sola volta e provare anche l'alternativa di verifica manuale se non si riesce a ricollegare. Ripetere bloccando lo schermo di un telefono e riaprendo l'app, senza chiudere entrambi i processi. Alla prima firma il segnapunti si blocca su entrambi e la dichiarazione propone punteggio e autogol. Annotare se il collegamento fallisce sulla Wi‑Fi del collaudo (isolamento dei client, mDNS) |
| 23 | Gol contestati e chiusura | A1 + A2 collegati, singolo | Da A2 «Contesta l’ultimo gol» su un gol di A1: su A1 compare «contesta il tuo gol» con «Confermo il gol» e «Annullo il gol», su A2 «decide» con il nome di A1. Provare entrambe le scelte e controllare «Gol della partita». Con una contestazione aperta «Firma e invia» e «Chiudi il segnapunti» restano disattivati. Arrivare a 9 pari, poi a 11 a 9: compaiono «Ai vantaggi», «Vantaggio» e «Vince». «Chiudi il segnapunti» ferma il tabellone su entrambi; la dichiarazione propone il punteggio e servono entrambe le firme. Nel Profilo i totali dei gol contestati. Ripetere a 20+ gol per vedere i blocchi «10» |
| 21 | Dati sul dispositivo | A1 (Chrome remoto), I1 (Web Inspector) | Cache Storage con i soli file dell'app (`balilla-<buildId>`, `balilla-state`), nessun `/v1`. localStorage vuoto. Nessun token in sessionStorage o IndexedDB |

## Esito

Aprire una issue con il modello **Esito collaudo su smartphone** (`.github/ISSUE_TEMPLATE/collaudo-smartphone.yml`), una per dispositivo e modalità, oppure riportare nella issue del pilota una tabella con prova, dispositivo, modalità, versione e `buildId`, esito ✅/❌ e note, senza dati personali. Le prove fallite vanno riaperte come issue separate con i passi per riprodurle.
