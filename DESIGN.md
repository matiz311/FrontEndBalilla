# DESIGN.md — Balilla, variante Tavolo

Sistema di design dell'app (PWA e Android). Vale per persone e agenti: chi cambia l'interfaccia segue questo file, come `AGENTS.md` per il codice. Il formato segue la convenzione DESIGN.md di Google Labs. I valori sono in `src/styles.css`. Le fonti consultate (skill di design, font, icone) sono in [docs/RISORSE_ESTERNE.md](docs/RISORSE_ESTERNE.md).

## Standard

Decisione del proprietario del 22/12/2026: questo file e [docs/RISORSE_ESTERNE.md](docs/RISORSE_ESTERNE.md) sono lo standard obbligatorio per **ogni** lavoro sul frontend, di persone e di agenti AI, in qualunque sessione. Lo scopo è un'interfaccia che non abbia l'aspetto tipico di quelle generate. Una regola si cambia solo qui, con un ADR, non in una singola schermata.

### Da evitare

- Sfumature, vetro smerigliato, bagliori e ombre decorative; il viola-blu «da startup». Vale per l'interfaccia, non per i [quadri nello stile dei video](#quadri-nello-stile-dei-video).
- Più di un colore d'accento: il legno è l'unico, azzurro e corallo sono solo delle squadre.
- Griglie di schede tutte uguali con icona, titolo e frase; titoloni che spiegano l'app.
- Emoji, icone di pacchetti esterni, illustrazioni generiche: solo `src/components/icons.tsx`.
- Testi che spiegano, etichette in maiuscolo spaziato, punti elenco decorativi.
- Animazioni che non rispondono a un'azione; colori o misure scritti fuori dai token di `src/styles.css` e `src/lib/theme.ts`.

### Da fare

- Partire dall'oggetto vero: il tavolo, il pallottoliere, i colori dei calcio balilla in vendita.
- Un solo elemento di carattere per schermata, il resto sobrio.
- Contrasto 4,5:1 e aree di tocco da 48 px verificati dai test; prova sul telefono con testo grande.

## Idea

L'app è il tavolo di calcio balilla. Il panno verde è il fondo, il gesso è l'inchiostro e l'azione principale, il legno è l'unico accento. Azzurro e corallo appartengono alle due squadre e a nient'altro. Il riferimento di struttura è un'app di scacchi come Chess.com o Lichess: giocatori sopra e sotto il tavolo, Elo sempre visibile, pulsanti grandi, navigazione in basso.

Il punto forte è uno solo: il **pallottoliere** del segnapunti. Il resto resta sobrio.

## Colori

| Token | Valore | Uso |
|---|---|---|
| `--ground` | `#0c3324` | fondo dell'app, barra di stato |
| `--felt` | `#0f5132` | gruppi, pannelli, tavolo |
| `--felt-alt` | `#0e4a2e` | righe alterne della classifica |
| `--felt-deep` | `#0a2b1e` | barra di navigazione, campi di testo |
| `--line` / `--line-strong` | `#1d6a47` / `#2c7a55` | filetti, bordi dei pulsanti secondari, palline libere |
| `--chalk` | `#e9efe6` | testo, pulsanti principali, riga «tu» in classifica |
| `--muted` | `#b9cbbf` | testo secondario (5,4:1 sul panno) |
| `--wood` / `--wood-text` | `#b07a45` / `#deae7b` | asta del pallottoliere, scheda attiva, pulsante QR |
| `--team-a` / `--team-b` | `#7db7f5` / `#f59a7b` | numeri grandi, palline, pulsante «Gol», avatar |
| `--team-a-text` / `--team-b-text` | `#a9d0f9` / `#f9bba3` | colori di squadra come testo piccolo (≥ 4,5:1) |
| `--up` / `--down` | `#a6e3bd` / `#f5b39a` | variazioni di Elo, vittoria e sconfitta |

Un solo tema: il panno è l'identità, non una modalità scura. Mai fondo nero, gradienti o ombre decorative.

## Tipografia

- **Big Shoulders Display 800**: solo numeri e punteggi (tabellone, Elo, classifica, punteggio della dichiarazione), con cifre tabellari.
- **Atkinson Hyperlegible 400/700**: tutto il resto. Titoli in grassetto, in maiuscolo solo la prima lettera. Niente etichette in maiuscolo spaziato.
- I font sono serviti dall'app (`src/fonts/`, licenza SIL OFL): la CSP ammette solo risorse dello stesso dominio.

## Forme e spazi

- Raggi diversi secondo il livello: 4–5 px per orologio, avatar, chip e tavolo; 10 px per i controlli; 12 px per i gruppi.
- Elenchi raggruppati: un blocco con filetti tra le righe, non una scheda per ogni riga.
- Elementi toccabili da almeno 48×48 px, a 8 px di distanza (Material 3). Il test `mobile.spec.ts` controlla 44 px come minimo assoluto.
- Margini laterali di 16 px. Il contenuto rispetta le aree sicure (`env(safe-area-inset-*)`).

## Componenti

- **Pulsante principale**: gesso pieno con testo color panno. Uno per schermata, oppure due affiancati quando sono alternative (Singolo e Doppio).
- **Pulsante secondario**: bordo `--line-strong`, fondo trasparente. **Legno** (bordo 2 px `--wood`) solo per entrare con un QR.
- **Barra di navigazione**: 6 destinazioni con icona e testo; la scheda attiva ha il filetto di legno. Su schermi larghi passa in alto.
- **Icone**: solo quelle di `src/components/icons.tsx` (griglia 24, tratto 2 px). Niente emoji.
- **Barra giocatore**: avatar quadrato con l'iniziale nel colore della squadra, alias, squadra.
- **Avviso di aggiornamento** ([ADR 0024](docs/adr/0024-aggiornamenti-discreti.md)): fondo `--notice-bg`, filetto di legno, una sola azione principale. Dopo «Più tardi» resta il segno sulla scheda Profilo. Mai sopra una partita.
- **Orologio**: chip da 4 px con testo tabellare.

## Logo

La B di Balilla vista dall'alto: la stecca con la boccola di gesso e due giocatori, uno azzurro e uno corallo, cioè le due squadre. Disegno originale, su fondo panno `#0f5132`.

- Si genera con `npm run icons` (`tools/icons.py`): i file non si ritoccano a mano.
- **Completo**, con la stecca da bordo a bordo: icone dell'app e della PWA. **Compatto**, senza stecca: testata del sito e favicon da 32 e 48 px. **16 px**: versione allineata ai pixel.
- **Monocromo**: solo per le icone a tema di Android, colorate dal telefono.

## Pallottoliere

- Ogni squadra ha un'asta di legno con 10 palline. I gol segnati scivolano a destra nel colore della squadra, quelle libere restano color `--line-strong`.
- Ogni 10 gol le palline si compattano in un blocco «10» e l'asta riparte. Blocchi e palline si leggono a colpo d'occhio a qualunque punteggio.
- Gli avversari stanno sopra, la tua squadra sotto. I numeri grandi stanno ai bordi, le aste verso il centro.
- Sulla linea di metà campo c'è la pallina, sostituita da un chip «Ai vantaggi» o «Finita».
- Stato della partita sotto il tavolo: «Palla partita», «Ai vantaggi», «Vantaggio», «Vince». Si gioca a 10; dal 9 pari vince chi va avanti di 2 (`src/lib/game.ts`). È solo una guida: la dichiarazione accetta ogni risultato che accetta il server.

### Segnapunti a due lati

Quando un solo telefono segna per il tavolo ([ADR 0019](docs/adr/0019-segnapunti-a-due-lati-squadre-allenamento.md)): due metà identiche per misura e peso, «Gol» sui bordi esterni nel colore della squadra, numeri e aste verso il centro, comandi comuni nella striscia di mezzo. A partita vinta i due «Gol» lasciano il posto a una sola azione.

## Sito vetrina

Decisioni del proprietario del 24/12/2026. Vale per `site/`.

- Il protagonista sono gli **omini** sulla stecca, con lo stesso disegno in apertura e in «Come si gioca». **Niente segnapunti né pallottoliere** sul sito: solo i risultati finali del giorno e la classifica, dalla bacheca pubblica.
- «Scegli il tavolo» ricolora tutte le pagine con sei temi dell'app. I token hanno nomi e valori di `src/lib/theme.ts`: `tests/unit/site.test.ts` li confronta e controlla il contrasto.
- Le stecche scorrono solo con il mouse o con il dito, mai da sole; ferme con «Riduci animazioni».
- Titoli in Big Shoulders Display 800, testo in Atkinson Hyperlegible. Script e stili solo in file: la CSP non ammette codice nella pagina.

## Scheda e temi

I temi d'arte ([ADR 0021](docs/adr/0021-temi-d-arte.md)) hanno un fregio e un quadro propri: disegni originali a tinte piatte. Il fregio resta fisso in alto mentre si scorre. In questi temi il quadro, e nei temi delle città lo scudetto, fa da sfondo a tutta la pagina, tenue al 20%, e le scritte si adattano per restare a 4,5:1. Riquadri e barra restano pieni. Sul segnapunti a due lati non c'è.

I quadri nuovi sono verticali, 180 × 390. Quelli del Coro sintetico seguono uno stile a parte: [Quadri nello stile dei video](#quadri-nello-stile-dei-video).

I temi si scelgono nello Shop ([ADR 0022](docs/adr/0022-shop-tavolozze-e-pacchetti-scaricabili.md)): elenco verticale, un pacchetto aperto alla volta, niente file orizzontali da scorrere. Un colore scelto per una parte passa sempre da `src/lib/compose.ts`, che ne garantisce il contrasto.

I temi stanno in pacchetti ([ADR 0020](docs/adr/0020-pacchetti-di-temi-e-colori-delle-citta.md)). Quelli delle città hanno il nome della città e uno scudetto nostro (`packs/src/crest.ts`, [ADR 0023](docs/adr/0023-nomi-e-scudetti-delle-citta.md)): mai stemmi, animali, nomi o monogrammi dei club, mai stemmi comunali.

Una scelta del giocatore è una tinta, mai un colore fisso: le tonalità si calcolano dal tema in `src/lib/palette.ts`. Copertine e cornici usano solo `--card`, `--card-soft`, `--card-mid` e i token del tema. Prima gli abbinamenti pronti, poi le singole scelte.

## Quadri nello stile dei video

Stile approvato dal proprietario il 22/12/2026, dopo una versione a pennello («troppo sporca») e una a forme nette («troppo nitida»). È il riferimento per ogni tema nato da un video ([ADR 0025](docs/adr/0025-coro-sintetico.md), [ADR 0026](docs/adr/0026-strumenti-per-i-disegni.md)). Gli altri temi d'arte restano a tinte piatte.

**L'obiettivo è la resa del video, non il suo soggetto:** come è illuminato, dipinto, stampato o filmato. Prima di disegnare si guardano i fotogrammi e si annotano luce, materia, grana, profondità, bordi e colori.

| Tema | Tecnica |
|---|---|
| Straordinari | Modelli low-poly dipinti a mano su tinta piena, bordi dipinti con frange di colore |
| Pista da ballo | Una luce acida per zona che muore nel nero, fasci morbidi, sagome sfocate |
| Burocrazia celeste | Tempera low-poly su pergamena macchiata, strappo sul cielo stellato |
| Spartito digitale | Schermo ripreso da vicino: pixel visibili, poca profondità di campo |
| Palco | Fasci di luce nel fumo, luci del pubblico sfocate in primo piano |
| Interferenza | Tubo catodico: righe, canali sfasati, strisce di disturbo |
| In diretta | Stampa pop satura, pois, contorni blu, righe da schermo |
| Piccioni | Sfondo realistico leggermente sfocato, personaggi piatti a contorno spesso |
| Cuore di silicio | Foto al buio: lampade arancio e verde sul muro ruvido, schermo acceso, primo piano sfocato |
| Panetteria | Cartone a linea sottile, ombre morbide, scarabocchi chiari sul fondo |
| Quindici minuti | Rosso puro, inchiostro nero, grigio acquerellato |
| Bosco di mezzanotte | Sagome a strati nella nebbia, luna calda, braci, bordi scuri |

- **Una tecnica per quadro**, riconoscibile a colpo d'occhio. Mai lo stesso filtro su tutti.
- Grana, sfocatura e frange di colore stanno dove le avrebbe il video. Se sporcano il soggetto, sono troppe.
- Pochi oggetti grandi e spazio vuoto. Il soggetto sta nella fascia centrale, l'unica visibile nello Shop.
- Solo scene nostre: mai personaggi, fotogrammi, titoli, testi o loghi. I nomi dei temi non citano brani, autori o marchi.
- Si lavora con `packs/render/` e gli strumenti elencati in [Risorse esterne](docs/RISORSE_ESTERNE.md#disegni-dei-temi). Prima di consegnare si guarda ogni quadro intero, nel riquadro dello Shop e come sfondo.

## Testi

Dal 21/12/2026 ([ADR 0017](docs/adr/0017-redesign-essenziale.md)): **niente testi che spiegano**. Le spiegazioni vivono nel tutorial iniziale (`src/components/Tutorial.tsx`). Sullo schermo restano solo etichette, stati, scadenze, errori e avvertenze di sicurezza, in una riga. Le azioni principali sono riquadri con icona.

Italiano semplice, frasi brevi, verbi che dicono cosa succede: «Crea la partita», «Entra con un QR di invito», «Chiudi il segnapunti», «Confermo il gol». Niente «·» per separare informazioni: due righe o una virgola. Gli errori dicono cosa è successo e cosa fare.

## Movimento

Solo in risposta a un'azione: il numero che cambia, il pulsante premuto. Con «Riduci animazioni» attivo le animazioni si fermano.

## Verifica

- `npm run test:e2e` comprende i controlli automatici di accessibilità (axe) e dei bersagli tattili.
- Prima di ogni release: screenshot sul telefono con testo ingrandito al 130% e TalkBack (prova 19 di `docs/HUMAN_TESTING.md`).
