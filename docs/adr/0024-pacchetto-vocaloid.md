# ADR 0024 · Pacchetto VOCALOID

- Stato: **proposta**. Data: 22/12/2026. Origine: richiesta del proprietario (temi dai video di VIDEOMANCER con Kasane Teto, in un gruppo che raccolga tutto il mondo Vocaloid e i suoi autori).

- **Un solo pacchetto, `vocaloid`**, scaricabile dallo Shop. I prossimi temi di questo mondo entrano qui, alzando `version`; un pacchetto ne contiene al massimo 60.
- **Da tre video di VIDEOMANCER**, visti per intero: Straordinari («Seven Dollars»: senape di giorno, blu di notte, magenta, oggetti ritagliati come adesivi), Pista da ballo («Remember To Breathe»: una discoteca dove ogni luce è di un colore acido), Burocrazia celeste («Paperwork»: pergamena e inchiostro bruno sotto lo spazio nero). Ne riprendono la tavolozza, il tono e le facce tagliate del low-poly, non le scene: la composizione e gli oggetti sono nostri.
- **Dal mondo in generale:** Spartito digitale (l'editor di una voce), Palco (le luci del pubblico), Interferenza (un segnale disturbato).
- **Mai** personaggi, anche solo accennati (capelli, costumi, accessori), fotogrammi, copertine, loghi, testi delle canzoni. **Mai** nomi di personaggi, autori o brani nelle etichette dei temi (test).
- **Il nome del pacchetto è un marchio di Yamaha.** È stato scelto dal proprietario; se serve un nome neutro basta cambiare `label` in `packs/src/index.ts` e alzare `version`, senza toccare l'app. Kasane Teto, a rigore, non è un Vocaloid (UTAU e Synthesizer V): qui il nome indica il genere.
- Solo dati: nessuna modifica all'app o al servizio. Funziona dall'app 0.5.1; dalla 0.5.2 il quadro fa da sfondo.
