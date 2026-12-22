# ADR 0026 · Strumenti per i disegni dei pacchetti

- Stato: **accettata**. Data: 22/12/2026. Origine: richiesta del proprietario (trovare repository pubbliche per disegnare meglio, integrarle e ridisegnare il pacchetto Coro sintetico).

## Decisione

| Risorsa | Licenza | Uso |
|---|---|---|
| [MengTo/Skills](https://github.com/MengTo/Skills), cartella `agent-skills/illustration` | MIT | Guida al mestiere: pesi della linea, un solo oggetto principale, pochi colori, regole dei contorni. Si legge, nessun codice copiato |
| [perfect-freehand](https://github.com/steveruizok/perfect-freehand) | MIT | I pochi tratti che si assottigliano: rami, accenti |
| [points-on-path](https://github.com/pshihn/points-on-path) | MIT | Trasforma una curva in punti, per il tratto a larghezza variabile |
| [SVGO](https://github.com/svg/svgo) | MIT | Alleggerisce i disegni |

- Sono **dipendenze di sviluppo**: lavorano solo quando si generano i pacchetti (`npm run packs`). L'app non le contiene e non pesa di più; riceve SVG già finiti, controllati come prima.
- **Pulizia prima di tutto** (richiesta del proprietario del 22/12/2026, dopo una prima versione a pennello giudicata troppo sporca): forme nette, contorno continuo e uniforme, una sola ombra piatta, pochi oggetti grandi e spazio vuoto. Niente tratteggi, schizzi, pennellate secche, contorni spezzati o colori fuori registro.
- Gli attrezzi stanno in `packs/src/ink.tsx`: `Toon` (colore, ombra e contorno), `Line` (linea), `sweep` (tratto che si assottiglia). Tutto è ripetibile: stesso sorgente, stesso file.
- SVGO **non accorcia i colori in nomi** (`red`): l'app legge i `#rrggbb` del quadro per garantire il contrasto delle scritte. Si applica solo al Coro sintetico, per non cambiare i pacchetti già pubblicati.
- Limiti dell'app da rispettare: 90 KB a disegno, 600 KB a pacchetto. I quadri puliti ne usano molto meno: il più pesante circa 24 KB.

## Scartate

- Rough.js: tratteggio a mano, provato e tolto perché sporcava i disegni. d3-delaunay: facce low-poly quasi uguali alle nostre. Trianglify: GPL-3.0. p5.brush: pensato per immagini ad alta risoluzione, non per SVG leggeri. svg-creator-skill: sfumature e ombre, contro le tinte piatte di DESIGN.md.

## Limiti

- `npm audit` segnala SVGO come rischio medio per una sua dipendenza (`css-what`). Elabora solo i nostri disegni, mai file di altri.
