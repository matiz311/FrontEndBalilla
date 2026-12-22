# ADR 0023 · Nomi e scudetti delle città

- Stato: **accettata**. Data: 22/12/2026. Origine: richiesta del proprietario, dopo aver notato temi troppo simili. Sostituisce i nomi e il simbolo dell'[ADR 0020](0020-pacchetti-di-temi-e-colori-delle-citta.md).

- **Nome:** quello della città. Dove le squadre sono due si aggiungono i colori («Milano rossonera», «Genova blu»); la Diga distingue la seconda di Verona. Mai il nome di un club o di un campionato (test).
- **Simbolo:** uno scudetto nostro al posto dell'omino, nello Shop e in alto a destra in ogni schermata. Sei forme e cinque impianti disegnati in `src/lib/crest.ts`; al centro un monumento o una cosa del luogo.
- **Mai** l'emblema, l'animale, il monogramma o la disposizione dello stemma di un club, neppure quando è anche simbolo della città: niente lupa, toro, giglio, aquila, biscione, grifone, elefante, leone. **Mai** gli stemmi comunali: il loro uso va autorizzato dal comune.
- I colori dei temi non cambiano. Città con gli stessi colori restano vicine nell'interfaccia; nome e scudetto le distinguono.
- Il campo `crest` del pacchetto è facoltativo: l'app 0.5.1 lo ignora e mostra i nomi nuovi con l'omino, la 0.5.2 mostra gli scudetti. I pacchetti Amarcord passano alla versione 2.
