# ADR 0022 · Shop, tavolozze e pacchetti scaricabili

- Stato: **accettata**. Data: 22/12/2026. Origine: richiesta del proprietario (temi fuori dal profilo, in una scheda propria tipo «shop», gestiti come le tavolozze di Warframe, scaricabili a parte dall'app e forse acquistabili).

## Shop

- Sesta voce della barra in basso. Il profilo tiene solo un collegamento. I pacchetti sono un elenco verticale: se ne apre uno alla volta, senza menù orizzontali.
- «Cosa vuoi cambiare?»: tema intero, oppure sfondo, accento, squadra A, squadra B. Per una parte sola ogni pacchetto mostra i suoi colori come tavolozza, e si possono mescolare pacchetti diversi.
- Il colore scelto è una richiesta: `src/lib/compose.ts` lo schiarisce o scurisce finché resta leggibile (4,5:1 testi e «Gol», 3:1 squadre e aste) e non tocca le parti non cambiate, salvo che cambi lo sfondo. Se le due squadre si somigliano, lo Shop lo dice.
- Scegliere un tema intero azzera i colori propri. Tutto resta sul telefono.

## Pacchetti scaricabili

- Nell'app: **solo Tavoli e Atmosfere** (dalla 0.5.3, richiesta del proprietario). Da scaricare: I Migliori di Italia, Italia, Arte antica, Arte moderna, Amarcord Nord, Amarcord Centro-Sud, Coro sintetico.
- Sorgenti in `packs/src`. `npm run packs` genera `public/packs/catalog-2.json` e un file per pacchetto con l'impronta nel nome. Un pacchetto ha una **versione sua**, slegata da quella dell'app.
- La PWA li legge da `/packs`. L'app Android li legge dal ramo `packs` di questa repository (`VITE_PACKS_URL`) e non li contiene. Il ramo è pubblicato dal 22/12/2026. Se non è raggiungibile, lo Shop lo dice e il resto funziona.
- Un pacchetto è solo dati. Prima di installarlo l'app controlla SHA-256, formato, token ammessi e limiti. I disegni SVG si mostrano solo come immagini, quindi non eseguono codice. Un file rovinato non si installa.
- Rimosso il pacchetto in uso, l'app torna a un tema suo.

- Chi usava un tema uscito dall'app (le venti città e Astratto, ora in Arte moderna) lo riceve da solo: al primo avvio con la rete l'app ne scarica il pacchetto (`restoreMoved`). Fino ad allora vede Tavolo.
- **`catalog-2.json`:** le app 0.5.1 e 0.5.2 hanno già quei temi e rifiuterebbero i pacchetti nuovi. Continuano a leggere `catalog.json`: sul ramo `packs` quel file e i suoi pacchetti non si cancellano. Riceve solo i pacchetti che anche quelle app possono installare, oggi Coro sintetico.
- **Pubblicazione:** `node packs/branch.mjs <cartella del ramo packs>` copia i file, aggiorna i due cataloghi e non toglie nulla. Il ramo va aggiornato **prima** della release.

## Pacchetti nuovi senza una release

- Un pacchetto nuovo **non richiede mai una release dell'app** (richiesta del proprietario del 22/12/2026): basta pubblicarlo sul ramo `packs`. Le app dalla 0.5.1 lo trovano alla prima apertura dello Shop dopo l'avvio.
- Dalla 0.5.3 l'app cerca anche da sola: all'accesso e quando torna in primo piano, al massimo ogni sei ore. **A ogni ingresso nello Shop controlla sempre**, senza limiti, anche quando si torna nell'app lasciata sullo Shop. Le novità hanno un numero sulla scheda Shop e la scritta «Nuovo»; **Cerca nuovi pacchetti** controlla subito. La prima volta non si annuncia nulla.
- È novità un pacchetto mai mostrato, o la versione successiva di uno installato. L'elenco dei pacchetti già visti resta sul telefono (`balilla.packs.seen`). Niente si scarica senza un tocco.
- GitHub tiene in cache il catalogo per cinque minuti: un pacchetto appena pubblicato può tardare di altrettanto.
- Serve una release solo se un pacchetto usa qualcosa che l'app non sa ancora mostrare (un campo o un formato nuovo).

## Acquisti

- Solo predisposti: il catalogo ha `access: free | premium`. Oggi tutto è `free`; un `premium` non si installa.
- Un file statico pubblico non si può proteggere. Per vendere servono: consegna dal servizio dopo la verifica dell'acquisto, un sistema di pagamento conforme alle regole del canale di distribuzione, rimborsi e condizioni di vendita. Serviranno un ADR e un contratto con il backend.
- I colori delle città non usano marchi (ADR 0020); venderli chiede comunque un parere legale prima.
