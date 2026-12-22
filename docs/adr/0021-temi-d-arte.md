# ADR 0021 · Temi d'arte

- Stato: **proposta**. Data: 22/12/2026. Origine: richiesta del proprietario (temi per corrente artistica, dal classico al surrealismo, dopo Astratto).

## Due pacchetti

- **Arte antica:** Classico, Bizantino, Gotico, Rinascimento, Barocco, Neoclassico.
- **Arte moderna:** Impressionismo, Liberty, Futurismo, Déco, Bauhaus, Surrealismo, Pop art, Pittura africana, Bozzetto. Astratto è in Arte moderna dalla 0.5.3 (prima in Atmosfere, dentro l'app).
- I due pacchetti si scaricano dallo Shop ([ADR 0022](0022-shop-tavolozze-e-pacchetti-scaricabili.md)).
- **Pittura africana** e **Bozzetto** partono da due immagini indicate dal proprietario: ne riprendono i colori e il modo di disegnare (bande fitte di segni, nero spesso, pennellata su rosso e giallo; matita ripassata, grigi a secco, piani di colore tagliati), non i soggetti.

## Disegni

- Ogni tema ha una palette, un **fregio** sotto la barra di stato e un **quadro** in fondo alla pagina. I quadri sono **astratti**: nessun volto e nessuna figura, solo i colori, i segni e la fittezza di dettaglio di quella corrente (decisione del proprietario del 22/12/2026; prima il soggetto era l'omino). Fa eccezione Bozzetto, che con lo stesso tratto abbozza tavolo, stecche e pallina.
- Sono disegni originali in SVG (`packs/src/drawings.tsx`), costruiti sui tratti della corrente. Nessuna opera esistente è riprodotta o imitata, nessuna fotografia.
- Tinte piatte, come chiede DESIGN.md. Il disegno occupa uno spazio suo e **non sta mai dietro il testo** (regola superata, vedi in fondo). In partita sparisce.
- Astratto perde i cerchi e le righe di sfondo, che finivano sotto i pulsanti, e riceve il suo quadro.
- Le irregolarità (tessere, pennellate, matita) vengono da un caso ripetibile: ogni build produce lo stesso disegno.
- Contrasto come gli altri temi: 4,5:1 per testi e «Gol», 3:1 per squadre e aste (test). La scelta resta sul telefono.
- **Bauhaus e Astratto** si somigliavano (anelli, griglie, fondo crema). Astratto resta com'è, perché nasce dal poster del proprietario. Bauhaus passa ai tessuti al telaio: fondo nero, fili nei colori primari, nessuna curva (Arte moderna v2).

## Aggiornamento: il quadro come sfondo

Richiesta del proprietario del 22/12/2026. Solo per i temi d'arte, il quadro non sta più in fondo alla pagina: diventa lo sfondo di tutta l'app, fisso e tenue (20%). Riquadri, campi e barra di navigazione restano pieni.

- Si vede un ingrandimento del quadro, non una ripetizione; `focus` dice quale parte inquadrare.
- Le scritte che poggiano sullo sfondo (testo, testo tenue, link, squadre) si schiariscono o scuriscono finché leggono a 4,5:1 sul colore peggiore del disegno (`overBackdrop` in `src/lib/compose.ts`, test su tutti i sedici temi).
- Durante il segnapunti a due lati lo sfondo sparisce; sparisce anche con «contrasto elevato» del telefono.
