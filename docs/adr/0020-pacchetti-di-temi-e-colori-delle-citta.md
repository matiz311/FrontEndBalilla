# ADR 0020 · Pacchetti di temi e colori delle città del calcio

- Stato: **proposta**. Data: 22/12/2026. Origine: richiesta del proprietario (temi con i colori delle squadre italiane più famose, raccolti in pacchetti selezionabili).

## Pacchetti

I temi diventano 34, troppi per un elenco solo. In «Tema dell'app» si apre un pacchetto alla volta: **Tavoli**, **Atmosfere**, **I Migliori di Italia**, **Italia**. «Automatico» resta fuori, in cima. All'apertura è già scelto il pacchetto del tema in uso. Ogni tema sta in un solo pacchetto (test).

## Colori delle città

- **I Migliori di Italia:** Vesuvio azzurro, Mole bianconera, Navigli nerazzurri, Duomo rossonero, Due Torri rossoblù, Colosseo giallorosso.
- **Italia:** Tevere biancoceleste, Ponte Vecchio viola, Città Alta nerazzurra, Cuore granata, Lanterna rossoblù, Isola rossoblù, Friuli bianconero, Ducato gialloblù, Salento giallorosso, Ceramica neroverde, Lario azzurro, Villa Reale biancorossa, Laguna arancioverde, Ciociaria giallazzurra.
- Elenco delle venti città fornito dal proprietario il 22/12/2026. A ogni cambio di stagione si aggiungono i colori nuovi; i temi già usciti restano, perché qualcuno può averli scelti.
- **Amarcord Nord** (14) e **Amarcord Centro-Sud** (16): le altre città viste in prima divisione dal 2000-01, richieste dal proprietario il 22/12/2026. Nord: Ghirlandina, Arena, Diga, Franciacorta, Torrazzo, Palladio, Trebbia, Portici, Cupola, Sile, Romagna, Castello, Porto Antico, Golfo. Centro-Sud: Conero, Travertino, Lungomare, Sannio, Etna, Capo Colonna, Vetro, Terrazza, Stretto, Conca d'Oro, Umbria, Adriatico, Torre, Aspromonte, Costiera, Crete. Elenco verificato il 22/12/2026 su [Wikipedia, Serie A](https://en.wikipedia.org/wiki/Serie_A): cinquanta squadre in tutto.
- I nomi richiamano un luogo della città e i colori (richiesta del proprietario), mai la squadra; evitati anche i soprannomi legati a stemmi o mascotte.
- **Niente stemmi, nomi di club o mascotte:** sono marchi registrati e l'app è pubblica. Vale la regola dell'[ADR 0018](0018-temi-e-scheda-personalizzabile.md): nomi descrittivi, nessun marchio. Un test controlla le etichette. Per usarli serve la licenza dei club.
- Il **simbolo** è nostro: l'omino del calcio balilla con la maglia nei colori del tema (`src/components/TableMan.tsx`), nel selettore e in alto a destra in ogni schermata.
- Con questi temi cambiano anche i colori delle due squadre, dei «Gol» e delle aste. Il test chiede 4,5:1 per i testi e per «Gol», 3:1 per squadre e aste sul campo.

La scelta resta sul telefono. Nessuna modifica al servizio.

## Aggiornamento

Con l'[ADR 0022](0022-shop-tavolozze-e-pacchetti-scaricabili.md) i temi passano dal profilo allo Shop e i due pacchetti Amarcord diventano scaricabili.

Con l'[ADR 0023](0023-nomi-e-scudetti-delle-citta.md) i temi prendono il nome della città e uno scudetto originale al posto dell'omino.
