# Changelog

Formato basato su [Keep a Changelog](https://keepachangelog.com/it/1.1.0/), versioni secondo [Semantic Versioning](https://semver.org/lang/it/). Regole in [VERSIONING_POLICY.md](VERSIONING_POLICY.md):

- **MINOR**: richiede le sezioni **Sintesi**, **Funzionalità**, **Correzioni** e **Limiti**.
- **PATCH** (scelta predefinita): richiede **Correzioni** e **Limiti e verifica**.

Il testo di ogni sezione diventa la descrizione della GitHub Release `vX.Y.Z`. Le note per i giocatori, mostrate anche nell'app, sono in [RELEASE_NOTES.it.md](RELEASE_NOTES.it.md).

## [Unreleased]

## [0.5.5] - 2026-12-29

### Correzioni
- **Notifiche immediate:** inviti, rifiuti, partite iniziate, amicizie e conferme arrivano subito anche ad app chiusa. Firebase sveglia il telefono e l'app esegue il controllo già esistente; a Google non arrivano nomi, partite o punteggi ([ADR 0027](docs/adr/0027-avviso-immediato.md)).

### Limiti e verifica
- Senza servizi Google, dopo un arresto forzato o se Firebase non risponde resta il controllo ogni 15 minuti o più.
- L'avviso immediato parte solo quando la chiave di invio è attiva sul servizio.
- Test unitari, flussi sul mock e compilazione; la ricezione di un avviso vero è da provare su telefoni fisici.

## [0.5.4] - 2026-12-28

### Correzioni
- **Storico:** «Partite» ed «Elo» mostravano le stesse partite e diventano una scheda sola. In alto «Come stai andando», come nelle amichevoli, con l'Elo attuale e la variazione delle ultime dieci; ogni partita riporta esito, risultato dal tuo lato e variazione di Elo. Le partite scadute e annullate non compaiono più nell'app, nemmeno in Gioca e nello storico condiviso: restano solo nel database.
- **Inviti a una partita:** ora arriva anche la notifica del telefono. Prima il controllo in background riguardava solo amicizie, partite iniziate e conferme.
- **Invito rifiutato:** chi ha invitato lo vede nella partita, negli avvisi dell'app e con una notifica, e può invitare di nuovo. Prima l'invito restava in attesa e toccandolo risultava scaduto.
- **Notifiche:** inviti e partite iniziate compaiono sopra le altre app; icona leggibile nella barra di stato.
- **Logo:** la B con la stecca e due giocatori, su icona dell'app, icone a tema e schermata di avvio. Regole in [DESIGN.md](DESIGN.md).

### Limiti e verifica
- Con l'app chiusa le notifiche possono tardare 15 minuti o più, mentre un invito scade dopo 10 (ADR 0028 di BackendBalilla).
- Su alcuni telefoni la vecchia icona può restare nella schermata Home fino al riavvio.
- Test unitari e flussi sul mock; da provare su telefoni fisici, in particolare notifiche e rifiuto di un invito.

## [0.5.3] - 2026-12-22

### Correzioni
- **Aggiornamenti dell'app Android:** l'APK si scarica in silenzio e l'installazione è un passo separato. Parte con «Aggiorna ora», oppure da sola dopo un minuto senza tocchi su una schermata senza attività; mai durante partite, inviti, moduli, finestre aperte, scaricamento dei temi o con l'app in secondo piano ([ADR 0024](docs/adr/0024-aggiornamenti-discreti.md)).
- **Dopo un rifiuto di Android** la stessa versione non viene riproposta da sola, e l'APK già scaricato non si riscarica.
- **Avviso più visibile:** barra con filetto di legno e segno sulla scheda Profilo, che resta anche dopo «Più tardi». Durante una partita non compare nulla. «Più tardi» ora vale anche per i controlli successivi e per gli avvisi di permesso ed errore.
- **Amichevoli:** partita in corso e risultati da inviare restano legati all'account che li ha segnati. Prima, cambiando account sullo stesso telefono, finivano nello storico dell'altro.
- **Amichevoli:** un risultato salvato durante un invio non viene più sovrascritto; con la memoria del telefono piena non compare più «salvato» se il servizio non l'ha ricevuto; un risultato rifiutato dal servizio lo dice, invece di restare «in attesa di rete».
- **Uscita dall'account:** il gettone delle notifiche di questo telefono viene revocato anche sul servizio.
- **Temi delle città:** lo scudetto fa da sfondo tenue a tutta l'app; la squadra A prende il colore principale della città e il suo «Gol» ha lo scudetto dietro la parola ([ADR 0023](docs/adr/0023-nomi-e-scudetti-delle-citta.md)).
- **Temi d'arte:** il fregio resta fisso in alto mentre si scorre. In Astratto i «Gol» sono più leggibili.
- **Pacchetti:** nell'app restano solo Tavoli e Atmosfere. I Migliori di Italia e Italia si scaricano dallo Shop; Astratto passa in Arte moderna v3 ([ADR 0022](docs/adr/0022-shop-tavolozze-e-pacchetti-scaricabili.md)).
- **Pacchetti nuovi:** l'app li cerca da sola all'accesso e quando torna in primo piano, al massimo ogni sei ore, e sempre a ogni ingresso nello Shop, e li segnala sulla scheda Shop. «Cerca nuovi pacchetti» controlla subito. I prossimi pacchetti non richiedono una release (ADR 0022).
- **Pacchetto Coro sintetico v1:** dodici temi con disegni originali e verticali, nove nella tecnica e nei colori di altrettanti video musicali e tre dal mondo delle voci sintetiche ([ADR 0025](docs/adr/0025-coro-sintetico.md)). Si scarica anche dalle app 0.5.1 e 0.5.2. I quadri sono sviluppati con three.js e perfect-freehand, usati solo per generare i pacchetti ([ADR 0026](docs/adr/0026-strumenti-per-i-disegni.md)).
- **Contratto e mock:** allineati contratto v1, tipi client e mock ai campi già restituiti per partite, inviti e notifiche; precisate la cache della bacheca e le regole del doppio. Il mock accetta la ripetizione della creazione con la durata iniziale anche dopo il cambio di scadenza del tavolo.
- **Build:** nuovo tentativo quando Maven Central risponde 429 e un solo APK per ogni push di una PR interna. La ricerca di segreti riconosce anche i gettoni `notify.`. `packs/branch.mjs` prepara il ramo `packs` senza togliere i file usati dalle app precedenti.

### Limiti e verifica
- Il passaggio da 0.5.2 a 0.5.3 usa ancora il vecchio comportamento degli aggiornamenti: le novità valgono dall'aggiornamento successivo.
- Il controllo di Google Play Protect su un APK nuovo dipende da Android e non si può disattivare dall'app. Compare solo quando l'installazione parte.
- Chi usava un tema uscito dall'app lo ritrova dopo il primo avvio con la rete; fino ad allora vede Tavolo.
- Le amichevoli già sul telefono passano, una sola volta, al primo account che le apre: le versioni precedenti non registravano di chi fossero.
- I gettoni delle notifiche creati fino alla 0.5.2 non si possono revocare dal telefono: lasciano il posto ai nuovi (massimo cinque per account).
- Un pacchetto appena pubblicato può comparire con cinque minuti di ritardo (cache di GitHub).
- Nessuna modifica al servizio. Test unitari e flussi sul mock; da provare su telefoni fisici, in particolare installazione, Play Protect, cambio di account e uscita con le notifiche attive.

## [0.5.2] - 2026-12-22

### Correzioni
- **Temi delle città:** si chiamano come la città e hanno ognuno uno scudetto originale, al posto dell'omino uguale per tutti ([ADR 0023](docs/adr/0023-nomi-e-scudetti-delle-citta.md)). Pacchetti Amarcord v2.
- **Temi d'arte:** il quadro diventa lo sfondo tenue di tutta l'app, con le scritte adattate per restare leggibili (ADR 0021). Pacchetto Arte antica v2.
- **Pacchetto Arte moderna v2:** Bauhaus ridisegnato come tessuto al telaio su fondo nero, perché somigliava ad Astratto. Non richiede una nuova versione dell'app.

### Limiti e verifica
- Gli scudetti Amarcord arrivano aggiornando i pacchetti dallo Shop. Le città con gli stessi colori restano simili nell'interfaccia.
- Nessuna modifica al servizio. Test unitari e flussi sul mock; da provare su telefoni fisici.

## [0.5.1] - 2026-12-22

### Correzioni
- **Shop:** i temi hanno una scheda propria. Si sceglie un tema intero oppure un colore per sfondo, accento e squadre, da qualunque pacchetto. Arte e Amarcord si scaricano a parte, con una versione loro ([ADR 0022](docs/adr/0022-shop-tavolozze-e-pacchetti-scaricabili.md)).
- **Contrasto:** ritoccati l'accento di Tavolo e le due squadre di Gesso, appena sotto soglia su alcuni fondi.
- **Amarcord Nord e Amarcord Centro-Sud:** trenta temi nei colori delle altre città viste in prima divisione dal 2000 ([ADR 0020](docs/adr/0020-pacchetti-di-temi-e-colori-delle-citta.md)).
- **Temi d'arte:** pacchetti Arte antica (Classico, Bizantino, Gotico, Rinascimento, Barocco, Neoclassico) e Arte moderna (Impressionismo, Liberty, Futurismo, Déco, Bauhaus, Surrealismo, Pop art, Pittura africana, Bozzetto), ognuno con fregio e quadro astratto disegnati per l'app ([ADR 0021](docs/adr/0021-temi-d-arte.md)).

### Limiti e verifica
- L'app Android scarica i pacchetti dal ramo `packs` di questa repository: pubblicato il 22/12/2026; senza rete lo Shop non mostra i pacchetti da scaricare.
- Tutti i pacchetti sono gratuiti; gli acquisti sono solo predisposti.
- Nessuna modifica al servizio. Test unitari e flussi sul mock; da provare su telefoni fisici.

## [0.5.0] - 2026-12-22

### Sintesi
Il telefono diventa il segnapunti del tavolo, con un «Gol» per lato. Un amico messo al tavolo riceve l'avviso e segna dal suo telefono, senza QR. Arrivano le squadre, i ruoli, l'andamento delle amichevoli e trentaquattro temi raccolti in pacchetti. Il numero 0.5.0 era di una release ritirata il 21/12/2026 e mai distribuita.

### Funzionalità
- **Temi a pacchetti:** Tavoli, Atmosfere, I Migliori di Italia e Italia, con venti temi nuovi nei colori delle città del calcio e l'omino con la maglia come simbolo ([ADR 0020](docs/adr/0020-pacchetti-di-temi-e-colori-delle-citta.md)).
- **Segnapunti a due lati** ([ADR 0019](docs/adr/0019-segnapunti-a-due-lati-squadre-allenamento.md)): nelle amichevoli e nelle partite tra amici ogni squadra ha il suo «Gol», con «Gira» per chi sta di fronte e schermo sempre acceso.
- **Partita con un amico senza QR:** l'amico riceve l'avviso, apre la partita e segna dal suo telefono. Il punteggio del creatore resta dopo un riavvio.
- **Avvisi nell'app** per richieste di amicizia, partite e inviti, senza cambiare schermata; controlli più fitti appena si chiude l'app; un avviso non va più perso se le notifiche erano spente.
- **Squadre** con nome modificabile, giocatori, ruoli e bilancio; **ruoli** attacco e difesa nel doppio e nelle amichevoli.
- **Amichevoli nello Storico** con andamento per stile e per ruolo; **stile da imparare** nel profilo.
- **Scheda in armonia con il tema:** colori, copertine e cornici ricavati dal tema in uso e otto abbinamenti pronti.
- **Tema Astratto:** carta crema, linee nere, blu ardesia e arancio, con anelli e righe ai margini dello schermo; anche come copertina della scheda ([ADR 0018](docs/adr/0018-temi-e-scheda-personalizzabile.md)).

### Correzioni
- **Richieste di amicizia:** con l'app aperta l'avviso arriva entro 20 secondi su qualunque schermata; prima compariva solo cambiando schermata.
- **Avvisi persi:** con le notifiche del telefono spente l'avviso non viene più segnato come mostrato.
- **Alias con spazi:** ammessi; più spazi di fila valgono uno solo.
- **Colori della scheda:** non stonano più con i temi.

### Limiti
- Richiede il servizio con la migrazione 0020 (BackendBalilla ADR 0030), sul pilota dal 22/12/2026.
- Senza un servizio di push Android può ritardare i controlli in background di 15 minuti o più.
- Test unitari, flussi sul mock e sul servizio locale; da provare su telefoni fisici (prova 28).

## [0.4.2] - 2026-12-22

### Correzioni
- **Temi dell'app:** Tavolo, Notte, Oceano, Legno, Neon, Bordeaux, Gesso (chiaro) e Automatico, più sei ispirati ai calcio balilla in vendita (Rovere grigio, Cremisi, Torneo, Azzurro estate, Bianco e argento, Faggio), scelti dal profilo e applicati subito ([ADR 0018](docs/adr/0018-temi-e-scheda-personalizzabile.md)).
- **Scheda più personale:** motto, titolo, cornice dell'avatar, copertina disegnata ed emblemi, scambiati al tavolo con la scheda.

### Limiti e verifica
- Solo app: nessuna modifica al servizio. La scelta del tema resta sul telefono; motto, titolo, cornice, copertina disegnata ed emblemi viaggiano con la scheda al tavolo e le app precedenti li ignorano.
- Contrasto del testo 4,5:1 verificato per ogni tema; test unitari, accessibilità e flussi sul mock. Da provare su telefoni fisici.

## [0.4.1] - 2026-12-22

### Correzioni
- **Notifica delle richieste di amicizia:** quando qualcuno ti chiede l'amicizia arriva «Richiesta di amicizia» anche con l'app chiusa; il tocco apre la scheda Amici (BackendBalilla ADR 0028, aggiunta del 22/12/2026).

### Limiti e verifica
- Stesso controllo in background delle partite da confermare: ritardo fino a 15 minuti, di più con il risparmio energetico di alcuni telefoni.
- Servizio aggiornato sul pilota il 22/12/2026. Test unitari e CI; da provare su telefoni fisici.

## [0.4.0] - 2026-12-21

### Sintesi
Interfaccia essenziale: i comandi principali sono subito in vista e i testi di spiegazione lasciano il posto a icone e a un breve tutorial al primo avvio. Chiude la serie 0.3.2–0.3.6 pubblicata lo stesso giorno. Le release 0.5.0 e 0.6.0 del 21/12/2026 sono state ritirate e rinumerate: l'app non era ancora distribuita.

### Funzionalità
- **Redesign essenziale** ([ADR 0017](docs/adr/0017-redesign-essenziale.md)): Gioca con riquadri e icone (Singolo, Doppio, QR, Amichevole) e alias con Elo in alto; nella partita in formazione prima gli inviti.
- **Tutorial** di sei schede al primo avvio dell'app, riapribile da «Come si gioca» in Profilo e Informazioni.

### Correzioni
- Meno testo da leggere su ogni schermata: restano etichette brevi e messaggi d'errore che dicono cosa fare.

### Limiti
- Nessuna modifica al servizio rispetto alla 0.3.6.
- Verificato con test automatici e controlli di accessibilità sul mock; da provare su telefoni fisici.

## [0.3.6] - 2026-12-21

### Novità
- **Notifica ad app chiusa:** «Partita firmata: confermi?» arriva entro circa 15 minuti, senza servizi Google; il tocco apre la partita (BackendBalilla ADR 0028).
- **Versione dell'app** inviata al servizio con le azioni di gioco (header `Balilla-App`), per contare i giocatori per versione senza telemetria continua (BackendBalilla ADR 0029).

### Correzioni
- Il controllo in background si ferma all'uscita dall'account e quando il gettone non vale più.

### Limiti e verifica
- Richiede BackendBalilla con le migrazioni 0018 e 0019: un servizio precedente rifiuta l'header della versione.
- Ritardo della notifica fino a 15 minuti, di più con il risparmio energetico di alcuni telefoni; permesso delle notifiche su Android 13 e successivi.

## [0.3.5] - 2026-12-21

### Novità
- **Amichevole** da Gioca: segna un solo telefono, nessuno firma, gli altri non servono registrati, nessun Elo.
- **Partita tra amici:** «Metti al tavolo» fa entrare subito un amico; il creatore segna per tutti e firma; gli amici trovano «Da confermare» e confermano entro 24 ore (BackendBalilla ADR 0027).

### Correzioni
- «Gol» a tutta larghezza, in fondo allo schermo e alto almeno 96 px, sempre fisso; «Autogol» e «Annulla» sopra, più piccoli ([ADR 0016](docs/adr/0016-amici-e-amichevoli.md)).

### Limiti e verifica
- Richiede BackendBalilla con la migrazione 0017.
- Una partita tra amici conta per l'Elo solo quando tutti hanno firmato lo stesso risultato.

## [0.3.4] - 2026-12-21

### Novità
- Scheda «Amici» nella barra in basso, con il numero delle richieste da accettare, la classifica degli amici e «Con chi hai giocato».

### Correzioni
- Testa a testa e schede degli altri si aprono dalla scheda Amici.

### Limiti e verifica
- Test automatici sul mock.

## [0.3.3] - 2026-12-21

### Novità
- Alias con un numero di quattro cifre (`Mario#0193`) e cambio alias una volta ogni 30 giorni ([ADR 0014](docs/adr/0014-profilo-personalizzato.md)).
- Scheda personalizzata: soprannome, avatar, colori, ruolo, mano, colpo preferito, foto e copertina; resta sul telefono e si scambia al tavolo ([ADR 0015](docs/adr/0015-schede-sui-telefoni.md)).

### Correzioni
- Bolla della foto rotonda e senza cornice; alias non ripetuto nella scheda.

### Limiti e verifica
- Richiede BackendBalilla con la migrazione 0016.

## [0.3.2] - 2026-12-21

### Novità
- Profili pubblici con privacy, amicizie, blocchi, preferiti, confronti e inviti nominativi senza QR ([ADR 0013](docs/adr/0013-social.md)).

### Correzioni
- Allineamento della PR #39 alla 0.3.1.

### Limiti e verifica
- Richiede BackendBalilla con la migrazione 0015.

## [0.3.1] - 2026-12-20

### Correzioni
- **Schermata partita adattabile** (segnalazioni da un telefono Huawei con testo di sistema grande):
  - tavolo, numeri e palline seguono altezza e larghezza dello schermo e il testo ingrandito, e «Gol», «Autogol» e «Annulla tocco» restano nella prima schermata;
  - titoli e pulsanti hanno un minimo e un massimo, i nomi lunghi si accorciano;
  - in orizzontale e sui tablet il tavolo sta a sinistra e i pulsanti a destra.
- **Android 15:** una fascia color panno sotto la barra di stato impedisce al contenuto di passarci sotto scorrendo.
- **Collegamento dei telefoni:**
  - mostrato subito sopra i pulsanti, una riga per telefono con nome e stato, senza «·» e senza aspetto da campo di testo;
  - «Gol» disattivato neutro e tratteggiato, non più color legno;
  - l'etichetta «la tua» non va più a capo.
- **Annulla la partita in corso**, anche da un collegamento nel segnapunti. Con una conferma che ne spiega l'effetto il server la annulla per tutti (`contest` su `pending`, contratto invariato), il tabellone si ferma su tutti i telefoni e l'Elo non cambia.
- **Dichiarazione a passi** ([ADR 0009](docs/adr/0009-commenti-giocatori.md), proposta):
  - una schermata a sé, una domanda per volta come un sondaggio, con barra di avanzamento e pulsanti «Avanti» e «Indietro»: prima i dati obbligatori (risultato, autogol con − e +), poi i facoltativi (problema del campo, un commento per giocatore, nel doppio prima il compagno e poi gli avversari), infine riepilogo e firma;
  - nella partita in diretta il segnapunti sparisce durante la dichiarazione, e dal primo passo si torna al campo;
  - tre commenti pronti per ogni giocatore: «Gran partita, complimenti!», «Partita corretta, alla prossima», «Poco fair play oggi».

- **Rifiniture grafiche:**
  - durante la partita non si ripete più l'elenco delle squadre, già nelle barre dei giocatori, e «Aggiorna» diventa un collegamento discreto;
  - riepilogo con il risultato in grande e, sugli schermi stretti, etichette sopra i valori;
  - «Contesta l'ultimo gol» su una riga, con il dettaglio del gol sotto;
  - nello storico, nelle partite chiuse e negli aggiornamenti testi al posto del separatore «·», e variazione di Elo colorata;
  - identificativo della build su una riga;
  - schede di accesso senza a capo.
- **In partita** (prova sul Huawei, 20/12/2026):
  - «Autogol», «Gol» e «Annulla» stanno in una barra fissa in basso, sempre visibile con qualunque dimensione del testo; durante il gioco la barra di navigazione si nasconde e si esce con la freccia in alto;
  - a partita vinta non si possono più segnare gol né aggiungerli con «Correggi»: resta solo l'annullamento dell'ultimo tocco;
  - al posto dei pulsanti compare «Vince la Squadra X» con il punteggio e un solo pulsante, «Chiudi e dichiara il risultato», che porta alla dichiarazione;
  - sugli altri telefoni la partita chiusa mostra «Partita chiusa» con il punteggio e il pulsante «Dichiara il risultato»;
  - all'inizio della partita la pagina torna in cima, sul campo, anche se l'autore era sceso al QR dell'invito;
  - sopra il campo non c'è più testo da leggere: stato, scadenza, annullamento e condivisione stanno sotto, in «Altre azioni»;
  - «Chiudi la partita ora», in «Altre azioni», chiude anche prima della vittoria (stop concordato), con una conferma perché ferma il segnapunti di tutti;
  - «Autogol» e «Annulla» non spezzano più la parola con il testo di sistema grande e hanno l'etichetta centrata;
  - testi più brevi su scadenza e dichiarazione.
- **Commenti sul telefono** (revisione Graphify):
  - oltre i 400 salvati si scartano prima quelli già inviati con la firma, mai prima di quelli esistenti solo sul telefono;
  - se il telefono rifiuta il salvataggio la firma prosegue, e un avviso lo dice nel riquadro della dichiarazione inviata.
  - un registro salvato rovinato viene ignorato e non blocca mai la firma;
  - un commento conta come inviato solo dopo la conferma della firma, anche dopo una risposta persa, mai se la firma viene annullata.
- Nel Profilo il collegamento della scheda Elo si chiama «Storico Elo», distinto da «Storico» nella barra.

### Limiti e verifica
- Il server accetta ancora un solo commento, obbligatorio, su un avversario. Parte il primo scritto, oppure «Nessun commento.», mostrato nel riepilogo. Gli altri restano sul telefono finché BackendBalilla non adotta la proposta dell'ADR 0009.
- La fascia sotto la barra di stato dipende da `env(safe-area-inset-top)`, passato da Capacitor 9: va verificata su Android 15 reale.
- Verifiche: typecheck, test unitari, E2E sul mock e screenshot a 360×760 con testo al 135%, a 360×640 e in orizzontale. Collaudo fisico: prova 24 di `docs/HUMAN_TESTING.md`.

## [0.3.0] - 2026-12-20

### Sintesi
Aggiornamento facoltativo per Android. Incorpora il segnapunti diretto, il tavolo e l’accesso rapido della demo 84. La precedente candidata 0.3.0 è stata distribuita come APK di prova; questa è la pubblicazione ufficiale rinumerata.

### Funzionalità
- Nel singolo e nel doppio il creatore gestisce il collegamento tra i telefoni. Per il doppio si può usare un QR comune. Il tabellone mostra gol, autogol, contestazioni e correzioni.
- Con i telefoni collegati si sospendono le letture periodiche della partita. L’app riutilizza le viste già caricate e rinnova la scadenza per attività negli ultimi cinque minuti.
- Accesso rapido e conferma con la chiave del telefono. Gli account esistenti possono attivare la funzione in Profilo con una passkey.

### Correzioni
- Riconnessione automatica e verifica dei tocchi in attesa. Il creatore vede quanti telefoni hanno ricevuto l’aggiornamento.
- Ridotte le richieste duplicate all’apertura del tavolo e durante la navigazione.

### Limiti
- Aggiornare tutti i telefoni per il nuovo segnapunti. Servono il permesso Dispositivi vicini e Internet per ingresso, negoziazione, eventuale ripristino, dichiarazioni e conferma.
- Conservare il codice di recupero. Con l’accesso rapido, chi ha il telefono sbloccato può confermare un risultato.
- Prove automatiche della demo anche in doppio. Restano da verificare quattro telefoni fisici contemporaneamente e l’installazione su ciascun modello Android.

## [0.2.7] - 2026-12-13
### Correzioni
- **#25 — Link e QR non aprono più il sito del server.** Decisione del proprietario del 13/12/2026: il sito del server del pilota non è pubblico e serve solo per `/v1` e `/.well-known`.
  - I link di invito, di nuovo dispositivo e di condivisione puntano al sito del progetto: `https://matiz311.github.io/FrontEndBalilla/invito/#token` (e `dispositivo/`, `condiviso/`). Il token resta nel frammento, che il browser non invia.
  - Le pagine del sito aprono l'app con un intent Android `balilla://invito?t=…`. Se l'app manca tornano alla pagina con `?app=0` e spiegano come installarla. La pagina di condivisione mostra la vista in sola lettura leggendo `GET /v1/shared` (BackendBalilla ADR 0021).
  - L'app riceve i link `balilla://invito`, `dispositivo` e `condiviso` (filtro intent in `AndroidManifest.xml`, `src/native/deep-link.ts`, test unitario). Lo scanner interno accetta sia i QR nuovi sia quelli delle versioni precedenti.
- Informativa privacy: alias, Elo e partite del giorno sono visibili a chiunque sul sito del progetto (classifica e partite di oggi).
- Contratto `/v1`: `GET /v1/public/board` (BackendBalilla ADR 0021), con il client `publicBoard()` e il mock. Serve al sito del progetto senza account.
- Dopo ogni release il workflow Publish avvia il workflow Site su `main`, che aggiorna il sito del progetto con le note e l'APK della nuova versione.
- Segnalazioni: i problemi segnalati nel collaudo si tracciano come issue con etichetta `segnalazione` (AGENTS.md). Le segnalazioni dalla 0.2.1 alla 0.2.6 sono registrate nelle issue #17-#24.

### Limiti e verifica
- Se il browser blocca l'apertura automatica dell'app, resta il pulsante «Apri in Balilla». Su iPhone e computer la pagina invita ad aprire il link dal telefono Android.
- Il sito del progetto non può dichiarare App Links (servirebbe `/.well-known` alla radice di `matiz311.github.io`): l'app si apre tramite l'intent e non direttamente dalla fotocamera.
- Da verificare sul telefono: QR inquadrato con la fotocamera con e senza l'app installata, scanner interno, link di nuovo dispositivo e di condivisione.

## [0.2.6] - 2026-12-13
### Correzioni
- **#6/#7 — Durata della partita** ([BackendBalilla ADR 0020](https://github.com/matiz311/BackendBalilla/pull/27)), decisione del proprietario del 13/12/2026:
  - **10 minuti** per completare la squadra;
  - nessun limite per giocare: la partita si chiude **30 minuti dopo l'ultima modifica**;
  - **15 minuti** per le altre firme dopo la prima.
- L'app segnala le modifiche con `POST /v1/matches/{id}/activity` (nuova route del contratto, con mock e test di contratto): apertura della partita e modifica del punteggio, al massimo una volta al minuto. Allo scadere sullo schermo la stessa richiesta fa chiudere subito la partita al server.
- **Storico:** le partite scadute e annullate, senza risultato, sono nascoste, con il pulsante «Mostra anche le partite scadute e annullate» (richiesta del proprietario del 13/12/2026).
- La scheda della partita spiega la scadenza della fase in corso. «Gioca» mostra le partite viste aperte e poi chiuse dal server (scadute, annullate, contestate o confermate), con «Ho capito». L'app ricorda quali partite ha visto aperte. La PWA lo tiene solo in memoria e non scrive nulla nel browser (test «nessun dato sensibile nelle cache»).

### Limiti e verifica
- L'avviso arriva quando un giocatore apre l'app, non come notifica push: servirebbe un servizio esterno (Firebase Cloud Messaging) da decidere.
- Senza punteggio in tempo reale l'attività è solo l'uso della partita nell'app. Una partita giocata senza toccare il telefono per più di 30 minuti viene chiusa.

## [0.2.5] - 2026-12-13
### Correzioni
- **#7 — Aggiornamenti e rete lenta o assente:**
  - controllo di `update.json` con timeout di 15 s;
  - download e installazione con timeout di 4 minuti e controllo che lo stato «in corso» non resti appeso;
  - errori di rete con banner «Riprova» e nuovo tentativo automatico dopo 1, 5, 15 e 30 minuti;
  - un controllo manuale riprova subito;
  - un errore non blocca più gli aggiornamenti successivi (PR #8).
- **#7 — Partita non iniziata:** «Annulla questa partita» per le partite `invited` e `paired`. Il server la chiude per tutti e revoca gli inviti ([BackendBalilla #25](https://github.com/matiz311/BackendBalilla/pull/25)).
- **#7 — QR perso:** «Mostra QR di invito» crea un nuovo invito anche se il precedente è ancora attivo, per esempio dopo un riavvio dell'app. Il messaggio di conflitto ora riguarda solo gli inviti di altri giocatori. Il mock sintetico segue le stesse regole.
- **Finestra della partita più breve:** l'app crea le partite con `ttlMs` di 30 minuti invece dei 60 predefiniti dal server (decisione del proprietario del 13/12/2026).
- Nell'app il banner di aggiornamento dice che si resta collegati, invece di chiedere di accedere di nuovo.

### Limiti e verifica
- Dal collaudo sul Samsung: l'aggiornamento alla 0.2.3 era rimasto fermo fino al riavvio dell'app, e una partita in attesa non si poteva chiudere né invitare di nuovo.
- I test end-to-end sul mock coprono nuovo QR e annullamento. Il comportamento con rete assente va verificato sul telefono.
- Una finestra di 30 minuti comprende inviti, partita e firme: va valutata con partite vere.

## [0.2.4] - 2026-12-13
### Correzioni
- **#7 — Doppio «Copia link»:** nella WebView di Android `navigator.share` non esiste, quindi `ShareButton` ripiegava su un secondo «Copia link» accanto a quello già presente nella partita e nello storico. Ora:
  - l'app usa la condivisione di Android (`@capacitor/share`, caricato solo nell'app);
  - la PWA usa Web Share dove disponibile;
  - senza condivisione resta un solo «Copia link» (PR #8).

### Limiti e verifica
- Segnalato dal collaudo sul Samsung (Android 17) con la 0.2.2. La condivisione di Android è da verificare sul telefono.

## [0.2.3] - 2026-12-13
### Correzioni
- **#3/#7 — Aggiornamento bloccato da una dichiarazione mai firmata:**
  - la bozza in memoria di una dichiarazione restava un'operazione critica anche dopo la scadenza della partita, quindi il banner mostrava «In attesa…» per sempre;
  - ora la bozza dura quanto la raccolta delle dichiarazioni (`expiresAt` della partita), scade da sola con un timer e si cancella appena la partita è firmata, scaduta, confermata o contestata;
  - lo stesso difetto valeva per la PWA;
  - ci sono test unitari su scadenza e timer (PR #8).

### Limiti e verifica
- Trovato sul Samsung (Android 17) con la 0.2.1: partita scaduta alle 04:47 con due bozze non firmate, aggiornamento alla 0.2.2 rimandato. Un'app ferma in quello stato si sblocca chiudendola del tutto e riaprendola.
- Prova del punteggio discordante in singolo ancora da eseguire con la firma corretta (0.2.2 o successive).

## [0.2.2] - 2026-12-13
### Correzioni
- **#7 — Accesso e firma con passkey nell'app:** le richieste di autenticazione al plugin nativo ora includono `mediation: 'optional'`. Senza questo campo `@capgo/capacitor-passkey` le trattava come registrazioni e falliva prima di aprire Android (`TypeError` su `rp.id`). Ne erano colpiti accesso, firma delle dichiarazioni, contestazioni e approvazione dei dispositivi. C'è un test di regressione con il costruttore di richieste del plugin (PR #8).
- **#7 — Diagnosi:** nell'app un errore imprevisto mostra nome e messaggio, per le segnalazioni dei tester.

### Limiti e verifica
- Su due telefoni reali (Samsung Android 17, Xiaomi Android 16) registrazione e creazione della partita riuscivano, mentre la firma falliva sempre. La correzione va verificata sugli stessi telefoni.
- `assetlinks.json` con `handle_all_urls` è pubblicato dal 13/12/2026: dopo la correzione la passkey si crea anche sullo Xiaomi.

## [0.2.1] - 2026-12-13
### Correzioni
- **#7 — Identità dell'app:** icona adattiva, icone classiche e schermata di avvio di Balilla al posto di quelle generiche di Capacitor (PR #8).
- **#7 — Passkey native:** gli errori del Credential Manager mostrano il codice DOM e il messaggio di Android, per esempio `UnknownError` o `NotAllowedError`, invece del generico «Operazione non riuscita». `NotFoundError` ha un messaggio dedicato (PR #8).
- **#7 — Release:** pubblicazione automatica dal ramo `release/app`, con tag `vX.Y.Z`, note tratte da questo file e verifica della chiave di firma rispetto ad `assetlinks.json` (decisione del proprietario del 13 dicembre 2026).

- **#7 — Passkey su Android:** `assetlinks.json` dichiara anche `delegate_permission/common.handle_all_urls`, come nell'esempio di Google per il Credential Manager. Su uno Xiaomi con il Gestore delle password di Google la registrazione falliva con `DataError: RP ID cannot be validated`. Il file è servito dal sito, quindi la correzione non richiede una nuova versione dell'app.

### Limiti e verifica
- La creazione di una passkey non va a buon fine su uno Xiaomi con Android 16 e Gestore delle password di Google. Con questa versione l'errore diventa leggibile, ma la causa non è ancora corretta.
- Il workflow Android compila e verifica la firma. Restano da collaudare sul telefono l'aggiornamento senza finestra da 0.2.0 a 0.2.1 e la riapertura dopo l'aggiornamento.
- APK firmato con la chiave del progetto, non distribuito tramite Google Play.

## [0.2.0] - 2026-12-13
### Sintesi
Prima versione dell'app Android. Lo stesso codice della PWA 0.1.0 è racchiuso con Capacitor in un'app firmata con la chiave del progetto. La sessione resta salvata e l'app si aggiorna da sola dalle release di FrontEndBalilla ([ADR 0004](docs/adr/0004-app-android.md)). Il contratto `/v1` non cambia. Il backend accetta l'origine delle passkey dell'app con `BALILLA_APP_ORIGINS` ([BackendBalilla #24](https://github.com/matiz311/BackendBalilla/pull/24)).

### Funzionalità
- Progetto Android `io.github.matiz311.balilla` (Capacitor 9, minSdk 26, targetSdk 37), con `versionCode` ricavato da SemVer (#7, PR #8).
- Passkey con il Credential Manager di Android (`@capgo/capacitor-passkey`) e `/.well-known/assetlinks.json` su `bou5p2d.pages.dev` (#7).
- Sessione persistente nell'archivio protetto dal Keystore. La passkey resta obbligatoria per accesso, firme e autorizzazioni (#7).
- Aggiornamento dall'app (#7):
  - legge `update.json` dell'ultima release;
  - verifica host, dimensione e SHA-256 dell'APK;
  - installa con `PackageInstaller` e `USER_ACTION_NOT_REQUIRED` fuori dalle operazioni critiche.
- Workflow Android con APK firmato come artefatto di ogni build (#7).

### Correzioni
- Un invito della propria partita, o di una partita già accettata, mostra «Sei già in questa partita» con il pulsante per aprirla, invece di «Invito scaduto, revocato o già usato». C'è un test end-to-end (#6).
- Il timeout delle chiamate API vale anche per i trasporti che ignorano `AbortSignal` (#7).

### Limiti
- Solo Android: iPhone è sospeso per mancanza di dispositivi Apple.
- Le passkey create sul sito non valgono nell'app. Bisogna registrarsi di nuovo o usare il codice di recupero.
- Collaudo reale su un Samsung con Android 17:
  - riusciti recupero, partita, invito e contestazione;
  - non verificati l'aggiornamento silenzioso e la fotocamera per i QR.

## [0.1.0] - 2026-12-12
### Sintesi
Prima versione, solo web: PWA installabile da browser, pubblicata sul pilota Cloudflare `bou5p2d.pages.dev` il 12 dicembre 2026. È l'ingresso pubblico `/v1` verso il Worker interno di BackendBalilla tramite Service Binding.

### Funzionalità
- Accesso con passkey, codice di recupero, associazione di un secondo dispositivo e profilo privato facoltativo cifrato sul server.
- Partite singole e doppie:
  - inviti QR per posto;
  - dichiarazione del risultato firmata con passkey;
  - contestazione e rilettura della propria dichiarazione dopo una risposta persa.
- Storico, variazioni Elo e classifica globale, con link in sola lettura revocabili.
- Aggiornamenti dall'app con service worker per build, `/version.json`, «Aggiorna ora» e «Più tardi», differimento durante le operazioni critiche ([ADR 0003](docs/adr/0003-aggiornamenti-in-app.md)).
- Pages Function per `/v1/*`, intestazioni di sicurezza e CSP. Contratto pubblico `contract/v1.json` e mock sintetico per la CI.

### Correzioni
- Nessuna: prima versione.

### Limiti
- Sessione solo in memoria: ricaricando la pagina si accede di nuovo.
- Privacy e condizioni d'uso sono bozze.
- Collaudo su due telefoni reali il 12 e 13 dicembre 2026: registrazione, partita e QR riusciti.
