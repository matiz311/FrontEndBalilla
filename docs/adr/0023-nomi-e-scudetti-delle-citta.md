# ADR 0023 · Nomi e scudetti delle città

- Stato: **accettata**. Data: 22/12/2026. Origine: richiesta del proprietario, dopo aver notato temi troppo simili. Sostituisce i nomi e il simbolo dell'[ADR 0020](0020-pacchetti-di-temi-e-colori-delle-citta.md).

- **Nome:** quello della città. Dove le squadre sono due si aggiungono i colori («Milano rossonera», «Genova blu»); la Diga distingue la seconda di Verona. Mai il nome di un club o di un campionato (test).
- **Simbolo:** uno scudetto nostro al posto dell'omino, nello Shop e in alto a destra in ogni schermata. Sei forme e cinque impianti disegnati in `packs/src/crest.ts`; al centro un monumento o una cosa del luogo.
- **Mai** l'emblema, l'animale, il monogramma o la disposizione dello stemma di un club, neppure quando è anche simbolo della città: niente lupa, toro, giglio, aquila, biscione, grifone, elefante, leone. **Mai** gli stemmi comunali: il loro uso va autorizzato dal comune.
- I colori dei temi non cambiano. Città con gli stessi colori restano vicine nell'interfaccia; nome e scudetto le distinguono.
- Il campo `crest` del pacchetto è facoltativo: l'app 0.5.1 lo ignora e mostra i nomi nuovi con l'omino, la 0.5.2 mostra gli scudetti. I pacchetti Amarcord passano alla versione 2.

## Aggiornamento: la squadra A veste la città (0.5.3)

Richiesta del proprietario del 22/12/2026.

- Lo scudetto fa da sfondo tenue (20%) a tutta l'app, come i quadri dei temi d'arte, con le stesse regole di leggibilità.
- La squadra A prende il **colore principale** della città: il primo colore deciso che si stacca dal campo, altrimenti bianco o nero. Il suo «Gol» ha quel colore vero e lo scudetto dietro la parola, visibile quanto la scritta permette (4,5:1 sul colore peggiore). Se il colore si confonde con il fondo, il pulsante ha un bordo.
- Su aste, omini e testi lo stesso colore si schiarisce o scurisce quanto basta. Se la squadra B gli somiglia, cambia la B.
- Un colore scelto dal giocatore nello Shop vince su quello della città. Tutto si calcola in `cityLook` (`src/lib/compose.ts`), quindi vale anche per pacchetti già scaricati.
