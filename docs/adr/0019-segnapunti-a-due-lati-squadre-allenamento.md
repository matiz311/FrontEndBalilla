# ADR 0019 · Segnapunti a due lati, avvisi, squadre, allenamento e colori armonizzati

- Stato: **proposta**, insieme a BackendBalilla ADR 0030 (migrazione 0020). Data: 22/12/2026. Origine: richieste del proprietario dello stesso giorno.

## Il telefono come segnapunti

Quando un telefono segna per tutti (amichevole, partita tra amici) lo schermo si divide in due metà uguali, una per squadra, ognuna con il proprio «Gol» sul bordo esterno. In mezzo «Annulla», lo stato e «Gira», che capovolge la metà degli avversari per chi sta dall'altra parte del tavolo. In orizzontale le metà stanno a sinistra e a destra. Lo schermo resta acceso dove il telefono lo permette. Sostituisce, per questi due casi, il «Gol» unico dell'[ADR 0016](0016-amici-e-amichevoli.md); le partite con QR, dove ognuno ha il suo telefono, non cambiano.

## Partita con un amico, senza QR

- L'amico messo al tavolo riceve l'avviso «ha iniziato una partita con te»; toccandolo apre la partita e segna i suoi gol. I telefoni si collegano come nelle partite con QR ([ADR 0006](0006-segnapunti-peer-to-peer.md)).
- Finché nessun avversario è collegato il creatore segna per entrambi; appena uno si collega, la sua metà diventa «Segna …», così un gol non si conta due volte.
- Il punteggio del creatore si salva sul telefono e torna dopo un riavvio. Firme ed Elo come prima.

## Avvisi

- **Ad app aperta:** un controllo ogni 20 secondi, solo in primo piano e mai durante una partita. Richieste, partite e inviti compaiono in una barra in alto, una volta sola; mai sopra un segnapunti.
- **Ad app chiusa:** oltre al controllo ogni 15 minuti, quattro controlli a 1, 3, 6 e 10 minuti da quando si lascia l'app.
- Con le notifiche spente nel telefono il controllo non segna più nulla come già mostrato (prima l'avviso andava perso per sempre) e Amici propone di attivarle.
- Resta il limite dell'ADR 0028 di BackendBalilla: senza un servizio di push Android può ritardare i controlli, e chi non ha aperto una versione dalla 0.4.0 in poi non riceve nulla.

## Squadre e ruoli

- Schermata `/squadre`, da Amici: nome modificabile, uno o due giocatori (tu, un amico, un nome libero), chi attacca, bilancio.
- Nel doppio «Chi attacca?» compare in cima finché non si è scelto o segnato il primo gol, poi sta sotto «Altre azioni». Una squadra salvata porta con sé nome e ruoli.

## Allenamento

- «Stile che vuoi imparare» nel profilo, con otto stili pronti o parole proprie; si vede sulla scheda ed è proposto a ogni amichevole.
- Storico, «Amichevoli»: giocate, vinte, gol fatti e subiti, ultime dieci, divisione per stile e per ruolo. Calcolo sul telefono, nessun effetto sull'Elo.

## Colori della scheda

Il contrasto tra personalizzazioni e temi nasceva da colori fissi: nove colori, copertine e cornici uguali su quattordici temi. Ora un colore della scheda è una **tinta** e il tema ne decide luminosità e forza (`src/lib/palette.ts`, spazio OKLCH). Copertine disegnate e cornici usano solo quelle tonalità; i metalli restano metalli, senza bagliori. Otto **abbinamenti pronti** vengono prima delle singole scelte, raccolte in «Componi il tuo». Le schede già salvate restano valide: cambiano solo le tonalità. Il test verifica ogni colore su ogni tema: 4,5:1 per l'iniziale, 3:1 per lo stacco dal pannello.

## Compatibilità

Va pubblicato prima il servizio. Con il servizio precedente l'app non mostra squadre né avvisi di partita; un'amichevole con ruoli o stile resta sul telefono finché il servizio non la accetta. Le app precedenti ignorano i campi nuovi: un amico con una versione vecchia conferma il risultato come prima.
