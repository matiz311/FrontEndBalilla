# ADR 0021 · Temi d'arte

- Stato: **proposta**. Data: 22/12/2026. Origine: richiesta del proprietario (temi per corrente artistica, dal classico al surrealismo, dopo Astratto).

## Due pacchetti

- **Arte antica:** Classico, Bizantino, Gotico, Rinascimento, Barocco, Neoclassico.
- **Arte moderna:** Impressionismo, Liberty, Futurismo, Astratto (prima in Atmosfere), Déco, Bauhaus, Surrealismo, Pop art.

## Disegni

- Ogni tema ha una palette, un **fregio** sotto la barra di stato e un **quadro** in fondo alla pagina. Il soggetto è sempre l'omino del calcio balilla, visto da quella corrente.
- Sono disegni originali in SVG (`src/components/ThemeArt.tsx`), costruiti sui tratti della corrente. Nessuna opera esistente è riprodotta o imitata, nessuna immagine da scaricare.
- Tinte piatte, come chiede DESIGN.md. Il disegno occupa uno spazio suo e **non sta mai dietro il testo**. In partita sparisce.
- Astratto perde i cerchi e le righe di sfondo, che finivano sotto i pulsanti, e riceve il suo quadro.
- Contrasto come gli altri temi: 4,5:1 per testi e «Gol», 3:1 per squadre e aste (test). La scelta resta sul telefono.
