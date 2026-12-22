# ADR 0017 · Redesign essenziale e tutorial iniziale

- Stato: **proposta**.
- Data: 21/12/2026. Origine: richiesta del proprietario dello stesso giorno: azioni principali subito visibili, niente testi che spiegano, un piccolo tutorial al primo avvio.

## Decisione

- **Meno testo.** Via i paragrafi esplicativi da Gioca, Partita, Dichiarazione, Profilo, Amici, Classifica, Amichevole e accesso. Restano: etichette brevi, stati («In attesa dei giocatori», «Risultato confermato»), scadenze, errori (cosa è successo e cosa fare, in breve) e le avvertenze di sicurezza essenziali (codice di recupero), accorciate.
- **Gioca grafica.** In alto alias ed Elo in grande. Due riquadri grandi con icona: Singolo e Doppio. Sotto due riquadri: QR (legno) e Amichevole. Campo «Incolla un invito» su una riga.
- **Partita in formazione.** Prima gli inviti (QR, amici), poi la formazione delle squadre.
- **Tutorial.** Sei schede a scorrimento (crea la partita, QR, amici al tavolo, Gol, firma, amichevole): icona grande, titolo, una riga. «Salta», «Avanti», «Inizia», punti di avanzamento. Si apre da solo al primo avvio dell'app Android, dopo l'accesso, e una volta chiuso non torna (`localStorage`). La PWA non salva nulla nel browser: lì si apre solo da Profilo → «Come si gioca» o da Informazioni.

## Accessibilità

Il tutorial è un `dialog` modale con nome, chiudibile con Esc; ogni scheda ha il numero e il titolo. I controlli con sola icona hanno un nome accessibile (QR: «Entra con un QR di invito»; il campo invito: «Oppure incolla l'invito»). Bersagli tattili ≥ 48 px. Test axe invariati e superati.

## Limiti

Non cambia il contratto API né il backend. Da provare su telefono con testo ingrandito e TalkBack (prova 19 di `docs/HUMAN_TESTING.md`).
