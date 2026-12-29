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
| 12 | Storico e classifica | A1, I1 | «Carica altri» funziona. Le partite scadute e annullate non compaiono e non contano nel riepilogo |
| 13 | Condivisione | A1 → I1 senza accesso | Il link si apre senza account. Dopo la revoca dal Profilo mostra «Link non disponibile» |
| 14 | Recupero | I1 | Con il codice si crea una nuova passkey e compare un nuovo codice. Il vecchio dispositivo torna all'accesso |
| 15 | Secondo dispositivo | A2 ↔ I2, in entrambi i sensi | QR dal Profilo, passkey creata sul nuovo, impronte identiche sui due schermi, approvazione, conferma. Il nuovo accede allo stesso alias e il vecchio continua ad accedere. Provare anche l'annullamento e la scadenza dopo 5 minuti |
| 16 | Aggiornamento | A2, I2 | Dopo un nuovo deploy: banner «Aggiornamento disponibile» al ritorno in primo piano o con «Controlla aggiornamenti». «Più tardi» lo nasconde. «Aggiorna ora» ricarica una volta e mostra la nuova versione. Serve un nuovo accesso |
| 17 | Aggiornamento differito | A2 | Con un QR di invito aperto, «Aggiorna ora» rimanda l'aggiornamento al termine. Uscendo dalla partita l'app si aggiorna |
| 17b | Aggiornamento Android ([ADR 0024](adr/0024-aggiornamenti-discreti.md)) | A1, dalla 0.5.3 a una versione successiva | L'avviso compare senza finestre di Android. In partita o amichevole non compare nulla. «Aggiorna ora» apre l'installazione; Play Protect può analizzare l'app. Annullando, la richiesta non torna da sola. Senza toccare l'app per un minuto su Gioca, l'installazione parte |
| 17c | Notifica di un invito | Due telefoni Android, notifiche attive | Con l'app appena chiusa sul secondo telefono, il primo lo invita: la notifica arriva al controllo successivo (dopo 1, 3, 6 o 10 minuti) e il tocco apre Gioca. Con il risparmio energetico può tardare |
| 17d | Invito rifiutato | Due telefoni Android | Chi rifiuta chiude l'invito; chi ha invitato legge «ha rifiutato l'invito» entro pochi secondi, senza toccare nulla, e può invitare di nuovo |
| 17e | Avviso immediato ([ADR 0027](adr/0027-avviso-immediato.md)) | Due telefoni Android con servizi Google, Firebase configurato | Con l'app chiusa la notifica di invito, rifiuto, partita iniziata, amicizia e conferma arriva entro pochi secondi. Con l'app aperta compare solo l'avviso interno. Dopo l'uscita dall'account non arriva nulla |
| 18 | Rollback | A2, I2 | Dopo il rollback del deploy compare «Versione ripristinata disponibile» e l'app torna alla versione precedente senza reinstallazione |
| 19 | Accessibilità | A1 con TalkBack, I1 con VoiceOver | Titoli, stati e pulsanti letti correttamente, ordine di navigazione logico, messaggi di errore annunciati. Con testo ingrandito al 200% nessun contenuto tagliato |
| 20 | Link diretti e indietro | A2, I2 | I link di invito, dispositivo e condivisione aprono l'app installata o il browser in modo coerente. Il tasto Indietro non riapre i token rimossi dall'indirizzo |
| 22 | Collegamento automatico | Due Android aggiornati | Accettare un invito e tenere aperta la partita. Nessun altro QR. Provare gol, autogol e annullamento anche interrompendo solo le API. Far cadere il canale, ripristinare internet e verificare che il gol in attesa sia contato una volta. Provare blocco schermo, hotspot e reti mobili diverse. Annotare eventuali messaggi senza dati di rete. Alla prima firma entrambi i tabelloni devono fermarsi. |
| 23 | Gol contestati e chiusura | A1 + A2 collegati, singolo | Da A2 «Contesta l’ultimo gol» su un gol di A1: su A1 compare «contesta il tuo gol» con «Confermo il gol» e «Annullo il gol», su A2 «decide» con il nome di A1. Provare entrambe le scelte e controllare «Gol della partita». Con una contestazione aperta «Firma e invia» e «Chiudi il segnapunti» restano disattivati. Arrivare a 9 pari, poi a 11 a 9: compaiono «Ai vantaggi», «Vantaggio» e «Vince». «Chiudi il segnapunti» ferma il tabellone su entrambi; la dichiarazione propone il punteggio e servono entrambe le firme. Nel Profilo i totali dei gol contestati. Ripetere a 20+ gol per vedere i blocchi «10» |
| 24 | Schermata adattabile e dichiarazione a passi | Due Android, uno con testo di sistema grande (Impostazioni › Display › Dimensione testo al massimo) | Durante la partita «Gol» è visibile senza scorrere, e anche in orizzontale. Scorrendo, nulla passa sotto la barra di stato. Senza collegamento «Gol» è tratteggiato e il collegamento compare subito sopra. All'avvio la pagina mostra il campo in cima, anche se l'autore era sceso al QR; scadenza, annullamento e condivisione stanno sotto, in «Altre azioni». «Autogol» e «Annulla» non vanno a capo. Dichiarazione da «Chiudi la partita ora» (con conferma) o da «Dichiara il risultato» a partita chiusa: una schermata senza tabellone, una domanda per volta con la barra dei passi (risultato, autogol con − e +, problema del campo, un commento per giocatore, nel doppio prima il compagno), riepilogo con il commento inviato, firma. «Torna al segnapunti» dal primo passo. In un'altra partita: «Annulla la partita» dal segnapunti, conferma, entrambi vedono «Annullata» e il tabellone fermo |
| 24 | QR unico | Quattro Android aggiornati | Mostrare un solo QR del tavolo. Gli ospiti lo leggono da Gioca o incollano lo stesso codice. Provare la scelta simultanea del medesimo posto e la revoca dei posti liberi. Con quattro giocatori verificare tre collegamenti, gol visibili a tutti e riconnessione di un singolo ospite. |
| 25 | Dispositivi vicini | Stessa demo su due Android, poi quattro | Su reti diverse con internet, Bluetooth e Wi-Fi attivi, concedere i permessi. Segnare prima del collegamento. Verificare che i trattini diventino 1–0, nei dettagli compaia Bluetooth o Nearby e il creatore legga 1 su 1. Segnare dal secondo e controllare 1–1. Ripetere nel doppio con 3 su 3. Interrompere il collegamento e verificare il recupero senza duplicati. Ripetere negando i permessi e verificare il tentativo WebRTC. |
| 26 | Collegamento trasparente | Due Android 10+, poi quattro | Con la stessa demo, permessi concessi, Bluetooth attivo, Wi-Fi spento e dati mobili su entrambi, accettare l’invito. Senza altri tocchi, verificare la ricezione del primo gol, la conferma sul creatore e il gol di ritorno. Controllare a posteriori il trasporto nei dettagli. Ripetere dopo un’interruzione senza usare pulsanti di ripristino. Annotare solo gli stati e i codici di esito. |
| 21 | Dati sul dispositivo | A1 (Chrome remoto), I1 (Web Inspector) | Cache Storage con i soli file dell'app (`balilla-<buildId>`, `balilla-state`), nessun `/v1`. localStorage vuoto, salvo tema, scheda, pacchetti e `balilla.packs.seen` (solo nomi e versioni dei pacchetti già visti). Nessun token in sessionStorage o IndexedDB |
| 27 | Profilo personalizzato | Tre Android, due registrati con lo stesso alias | I due con lo stesso alias vedono in Profilo numeri diversi dopo il #. «Modifica profilo»: anteprima che cambia a ogni scelta (avatar, colore, attaccante o difensore, mano, colpo, foto), «Salva profilo». Il terzo apre la scheda Amici dalla barra in basso, cerca l'alias senza numero (messaggio che chiede il numero), poi con il numero: «non avete ancora giocato insieme», chiede l'amicizia. Partita tra il primo e il terzo: appena collegati, nella barra delle squadre compaiono gli avatar. Dopo la partita il primo compare in «Con chi hai giocato» del terzo, con l'avatar; anche in modalità aereo il terzo ne apre la scheda. Sul telefono del primo la scheda Amici mostra il numero delle richieste. Il primo accetta e mette la stella; «Cambia alias»: stesso numero, poi «Potrai cambiarlo di nuovo dal…». «Esci» e accesso con un altro account: nessuna scheda di giocatori incontrati |
| 28 | Segnapunti a due lati e avvisi | Due Android amici tra loro, uno con l'app chiusa | Amichevole in doppio con il telefono sul bordo del tavolo: «Gol» da tutti e due i lati, «Gira», «Annulla», schermo che resta acceso, telefono in orizzontale. Poi una partita tra amici senza QR: sul secondo telefono arriva «ha iniziato una partita con te», il tocco apre la partita, si collega e segna; sul primo la metà avversaria diventa «Segna …». Chiudere e riaprire l'app del creatore a metà partita: il punteggio resta. Richiesta di amicizia con l'app aperta su un'altra schermata (entro 20 secondi) e chiusa da un minuto. Spegnere le notifiche dal telefono: Amici propone di attivarle. Con testo grande i due «Gol» restano interi. |
| 29 | Shop | Un Android con l'app, un iPhone con la PWA | Scaricare Arte moderna, usare un tema, chiudere e riaprire senza rete: il tema resta. Cambiare solo lo sfondo e una squadra: scritte e «Gol» si leggono, le due squadre si distinguono in partita. Rimuovere il pacchetto in uso: l'app torna a un tema suo. Senza rete, «Scarica» dà un messaggio chiaro |

## Esito

Aprire una issue con il modello **Esito collaudo su smartphone** (`.github/ISSUE_TEMPLATE/collaudo-smartphone.yml`), una per dispositivo e modalità, oppure riportare nella issue del pilota una tabella con prova, dispositivo, modalità, versione e `buildId`, esito ✅/❌ e note, senza dati personali. Le prove fallite vanno riaperte come issue separate con i passi per riprodurle.

## Demo accesso rapido Android

1. Aggiornare senza disinstallare. Con un profilo esistente annullare una volta l’attivazione, verificare che la passkey funzioni ancora, poi attivare da Profilo.
2. Creare un account di prova su un secondo telefono. Conservare il codice fuori dall’app. Chiudere e riaprire, verificare l’alias. Dopo «Esci» verificare che l’app richieda un tocco per rientrare.
3. Giocare con un avversario ancora su passkey. Verificare che il tabellone si sincronizzi, che nessun gol apra finestre di accesso e che solo «Conferma risultato» invii la dichiarazione. Verificare lo storico su entrambi.
4. Associare un altro telefono e confrontare le impronte. Su un account usa e getta provare il recupero, verificare la revoca delle chiavi precedenti e conservare il nuovo codice. Non allegare codici o token alle segnalazioni.

## Richieste durante il gioco

1. Aggiornare due telefoni e creare un singolo. Contare le chiamate a /v1 dalla creazione fino alla conferma sui due schermi. Separare le fasi di ingresso, gioco e firma.
2. Attendere la conferma di consegna del tabellone. Segnare da entrambi i telefoni, aspettare almeno 65 secondi senza cambiare schermata e segnare di nuovo. Verificare che in questa fase non partano richieste API. Ripetere con quattro telefoni.
3. Interrompere il collegamento diretto e ripristinarlo. Verificare il recupero del tabellone e la sospensione delle letture dopo il riallineamento.
4. Su un tavolo di prova negli ultimi cinque minuti, segnare dal telefono ospite e verificare il rinnovo senza inviare il punteggio. Controllare che la scadenza resti fissa dopo la prima firma.
5. Firmare da entrambi i dispositivi. Verificare risultato e storico aggiornati. Uscire, cambiare account e verificare che non appaiano dati del profilo precedente.

## Prova sociale su Android

Usare la stessa build sociale su quattro dispositivi di prova. La 0.4.0 pubblica è il riferimento di regressione per l’ingresso con QR.

1. In Profilo → La mia scheda imposta foto, copertina, ruolo e biografia. Controlla la rimozione delle immagini, il cambio di visibilità, un secondo dispositivo e l’assenza di riferimenti privati nella bacheca.
2. In Amici cerca un alias esatto. Prova richiesta, rifiuto, annullamento, accettazione, preferito, rimozione, blocco e sblocco. Un account esterno non deve vedere le foto riservate. Cambiare utente deve azzerare la vista in memoria.
3. Il creatore apre Doppio → Invita amici senza QR e assegna A2, B1 e B2. Gli altri aprono Gioca e scelgono Entra senza QR. Se la pagina era già aperta, toccano Controlla inviti. Provare revoca, rifiuto, scadenza, blocco a invito pendente e sostituzione con QR dopo revoca.
4. Verificare che il tabellone si colleghi, provare un gol su ciascun dispositivo, le firme, il risultato e i confronti nello storico. Verificare l’assenza di letture sociali periodiche durante il gioco.
