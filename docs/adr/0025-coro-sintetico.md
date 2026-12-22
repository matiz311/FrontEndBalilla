# ADR 0025 · Pacchetto Coro sintetico

- Stato: **proposta**. Data: 22/12/2026. Origine: richiesta del proprietario (temi dai video di VIDEOMANCER con Kasane Teto, in un gruppo che raccolga tutto il mondo Vocaloid e i suoi autori).

- **Un solo pacchetto, `coro`**, scaricabile dallo Shop. I prossimi temi di questo mondo entrano qui, alzando `version`; un pacchetto ne contiene al massimo 60.
- **Da tre video di VIDEOMANCER**, visti per intero: Straordinari («Seven Dollars»: senape di giorno, blu di notte, magenta, oggetti ritagliati come adesivi), Pista da ballo («Remember To Breathe»: una discoteca dove ogni luce è di un colore acido), Burocrazia celeste («Paperwork»: pergamena e inchiostro bruno sotto lo spazio nero). Ne riprendono la tavolozza, il tono e le facce tagliate del low-poly, non le scene: la composizione e gli oggetti sono nostri.
- **Da altri sei video**, visti per intero anche questi:
  - In diretta («孤独サイコ (Psycho Mode)», TAK): pois corallo e blu, microfono e messaggi di chi trasmette da solo.
  - Piccioni («BIRDBRAIN», Jamie Paige e OK Glass): cielo, rami, parco di città, rosso e ocra.
  - Cuore di silicio («Machine Love», Jamie Paige): uno schermo acceso nel buio, i cavi diventano rose.
  - Panetteria («おちゃめ機能», versione di ろん): rosa salmone e pane.
  - Quindici minuti (video amatoriale per «ROT FOR CLOUT», Jamie Paige): rosso pieno, inchiostro bianco e nero.
  - Bosco di mezzanotte («Thousand Nights», Levia, VIDEOMANCER e Fox Rush): luna, abeti neri, braci.
- **Dal mondo in generale:** Spartito digitale (l'editor di una voce), Palco (le luci del pubblico), Interferenza (un segnale disturbato).
- **Mai** personaggi, anche solo accennati (capelli, costumi, accessori), fotogrammi, copertine, loghi, testi delle canzoni. **Mai** nomi di personaggi, autori o brani nelle etichette dei temi (test).
- **Nome:** «Coro sintetico», ispirato alle voci create al computer. Il proprietario ha scartato «VOCALOID», che è un marchio di Yamaha.
- **Ogni quadro usa la tecnica del suo video** (richiesta del proprietario del 22/12/2026), non uno stile unico: low-poly e adesivi, luce che si spegne a gradini, pergamena dipinta; pop con contorni blu e colori fuori registro; fondo fitto come una foto con cartoni ritagliati; pixel a un bit, matita rossa e rose piene; linea sottile da anime con scarabocchi bianchi; inchiostro su rosso puro; sagome e nebbia. Si riprende il modo di disegnare, mai un'inquadratura o un personaggio.
- I quadri sono in `packs/src/choir.tsx`, disegnati con gli strumenti dell'[ADR 0026](0026-strumenti-per-i-disegni.md).
- **Quadri verticali**, 180 × 390 come lo schermo di un telefono: dietro la pagina si vedono interi, non una fetta (richiesta del proprietario del 22/12/2026). Lo Shop ne mostra la fascia centrale, quindi il soggetto passa anche da lì.
- Solo dati: nessuna modifica all'app o al servizio. Funziona dall'app 0.5.1; dalla 0.5.2 il quadro fa da sfondo.
