# ADR 0026 · Strumenti per i disegni dei pacchetti

- Stato: **accettata**. Data: 22/12/2026. Origine: richiesta del proprietario (trovare repository pubbliche per disegnare meglio, integrarle e ridisegnare il pacchetto Coro sintetico).

## Decisione

| Risorsa | Licenza | Uso |
|---|---|---|
| [MengTo/Skills](https://github.com/MengTo/Skills), cartella `agent-skills/illustration` | MIT | Guida al mestiere: contorni in più tratti, colore sfalsato, ombre a tratteggio. Si legge, nessun codice copiato |
| [perfect-freehand](https://github.com/steveruizok/perfect-freehand) | MIT | Tratti di pennello che si gonfiano e si assottigliano |
| [Rough.js](https://github.com/rough-stuff/rough), con points-on-path | MIT | Tratteggio a mano |
| [SVGO](https://github.com/svg/svgo) | MIT | Alleggerisce i disegni |

- Sono **dipendenze di sviluppo**: lavorano solo quando si generano i pacchetti (`npm run packs`). L'app non le contiene e non pesa di più; riceve SVG già finiti, controllati come prima.
- Gli attrezzi stanno in `packs/src/ink.tsx`: `Ink` (contorno), `brush` (tratto), `Hatch` (tratteggio), `dry` (pennello asciutto), `splash` (gocce), `Toon` (colore, ombra, tratteggio e contorno insieme). Tutto è ripetibile: stesso sorgente, stesso file.
- SVGO **non accorcia i colori in nomi** (`red`): l'app legge i `#rrggbb` del quadro per garantire il contrasto delle scritte. Si applica solo al Coro sintetico, per non cambiare i pacchetti già pubblicati.
- Limiti dell'app da rispettare: 90 KB a disegno, 600 KB a pacchetto. I tratti perdono i punti superflui prima di essere scritti.

## Scartate

- d3-delaunay: facce low-poly quasi uguali alle nostre. Trianglify: GPL-3.0. p5.brush: pensato per immagini ad alta risoluzione, non per SVG leggeri. svg-creator-skill: sfumature e ombre, contro le tinte piatte di DESIGN.md.

## Limiti

- Rough.js non ha versioni nuove dal 2023: il codice usato è poco e sostituibile.
- `npm audit` segnala SVGO come rischio medio per una sua dipendenza (`css-what`). Elabora solo i nostri disegni, mai file di altri.
