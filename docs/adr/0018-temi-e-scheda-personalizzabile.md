# ADR 0018 · Temi dell'app e scheda più personalizzabile

- Stato: **proposta**. Data: 22/12/2026. Origine: richiesta del proprietario («rendi il profilo molto personalizzabile ed anche i temi dell'app»).
- Riferimenti consultati: guide sul design delle pagine profilo (personalizzazione con limiti chiari, pochi elementi ben visibili), Material 3 sui temi a token e sul colore dinamico, profili dei giochi competitivi (cornici, titoli, emblemi, banner).

## Temi

- Tredici temi più «Automatico». «Automatico» segue il telefono: Gesso se è chiaro, Tavolo se è scuro.
  - Tavolo (predefinito), Notte, Oceano, Legno, Neon, Bordeaux e Gesso (chiaro).
  - Ispirati ai calcio balilla in vendita (richiesta del proprietario del 22/12/2026), con nomi descrittivi e senza marchi: **Rovere grigio** (mobile in rovere grigio dei tavoli da casa), **Cremisi** (mobile rosso cremisi dei tavoli da torneo, aste cromate), **Torneo** (mobile nero opaco, omini gialli e neri, palline rosa), **Azzurro estate** (mobile azzurro da esterno su vetro verde), **Bianco e argento** (chiaro, mobile bianco e accessori argento), **Faggio** (chiaro, faggio naturale con campo verde e omini rossi e blu).
  - **Astratto** (richiesta del proprietario del 22/12/2026, da un poster in stile cubista): carta color crema, linee nere, blu ardesia e arancio bruciato. Unico tema con un disegno di fondo: anelli concentrici, una linea verticale e righe in basso, a tinte piatte, ai margini e mai dietro il testo; pannelli con bordo nero. Stesso disegno come copertina della scheda («Astratto»).
  - Un tema può cambiare anche i colori delle due squadre, come gli omini dei tavoli (gialli e neri in Torneo), sempre con il contrasto richiesto.
- Un tema sostituisce gli stessi token di `styles.css` (`src/lib/theme.ts`): nessuna schermata ha colori propri da adattare. Si applica prima del primo disegno, anche alla barra di stato (`theme-color`).
- Ogni tema rispetta il contrasto 4,5:1 del testo su sfondi e pannelli: `tests/unit/theme.test.ts` lo verifica per ogni coppia di token usata dal testo.
- La scelta resta sul telefono, non va al servizio.

## Scheda

Campi nuovi della scheda locale (ADR 0015), scambiata al tavolo come prima:
- **motto** (una riga, 80 caratteri), **titolo** da un elenco (Bomber, Muro, Regista, Mago della rullata, Cecchino, Capitano, Matricola, Veterano, Leggenda del bar), **cornice** dell'avatar (dorata, argentata, bronzea, di legno, luminosa, del colore della scheda), **copertina disegnata** quando non c'è una foto (righe, pois, campo, sfumato, carbonio, onde), fino a tre **emblemi** tra le icone dell'app.
- Niente immagini nuove: cornici e copertine sono CSS, quindi la scheda resta piccola sul collegamento tra telefoni.
- Compatibilità: i campi sono facoltativi. Una scheda di un'app precedente li riceve vuoti; un campo non valido torna al valore predefinito senza scartare la scheda. Le app precedenti ignorano i campi nuovi.
- Titoli ed emblemi sono scelti dal giocatore, non premi: nessuna statistica li assegna.

## Fuori da questo ADR

Bio lunghe, link esterni e foto in alta risoluzione (servirebbero spazio sul servizio e moderazione), temi creati dal giocatore con colori liberi (il contrasto non sarebbe garantito).
