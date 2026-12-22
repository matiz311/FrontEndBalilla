# ADR 0026 · Strumenti per i disegni dei pacchetti

- Stato: **accettata**. Data: 22/12/2026. Origine: richieste del proprietario: trovare repository pubbliche per disegnare meglio, integrarle, e rendere i temi del Coro sintetico **nello stile dei video di partenza**.

## Decisione

Lo stile dei video sta in luce, materia, grana, profondità e stampa. Un SVG a tinte piatte non lo può dare: i quadri del Coro sintetico si **sviluppano come immagini** e viaggiano dentro il pacchetto.

| Risorsa | Licenza | Uso |
|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) | MIT | Modelli low-poly dipinti, luci, ombre e materiali delle scene |
| [perfect-freehand](https://github.com/steveruizok/perfect-freehand) | MIT | Tratti a inchiostro che si assottigliano |
| [MengTo/Skills](https://github.com/MengTo/Skills), cartella `agent-skills/illustration` | MIT | Guida al mestiere. Si legge, nessun codice copiato |

- **Come si fa:** le scene stanno in `packs/render/scenes.js`, gli attrezzi (pittura, bagliore, sfocatura, grana, frange di colore, vignettatura, carta) in `packs/render/kit.js`. `npm run packs:render [tema …]` le sviluppa in Chromium, a 1080 × 2340, e salva in `packs/art/` un WebP da 540 × 1170 di 35 KB al massimo.
- `packs/art/colours.json` elenca i colori di ogni immagine. Il pacchetto li dichiara nell'SVG, perché l'app li legge per garantire il contrasto delle scritte a 4,5:1.
- **Il formato dei pacchetti non cambia:** ogni quadro resta un SVG, con l'immagine incorporata. Nessun file caricato da fuori, nessuna nuova versione dell'app.
- `npm run packs` non sviluppa le scene: usa le immagini salvate, così la stessa sorgente dà sempre lo stesso file. Lo sviluppo può variare di poco tra computer diversi, quindi le immagini si salvano nel repository.
- Sono **dipendenze di sviluppo**: l'app non le contiene.
- Limiti dell'app: 90 KB a quadro, 600 KB a pacchetto. Il più pesante è 47 KB; il pacchetto 525 KB. **Il Coro sintetico è quasi pieno:** un altro tema ci sta, dal successivo serve un secondo pacchetto o immagini più leggere.
- Stile approvato dal proprietario il 22/12/2026: [DESIGN.md](../../DESIGN.md#quadri-nello-stile-dei-video).

## Provate e scartate

- Disegni vettoriali a pennello, giudicati troppo sporchi, poi a forme nette, giudicati troppo nitidi e lontani dai video. Con loro escono Rough.js, points-on-path e SVGO.
- d3-delaunay: facce low-poly quasi uguali alle nostre. Trianglify: GPL-3.0. p5.brush: bastano gli attrezzi di `kit.js`.
