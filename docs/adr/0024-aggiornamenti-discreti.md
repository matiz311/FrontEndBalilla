# ADR 0024 — Aggiornamenti Android che non interrompono

Stato: accettata il 22 dicembre 2026, su richiesta del proprietario. Modifica il punto 6 dell'[ADR 0004](0004-app-android.md).

## Contesto

L'app installava ogni nuova versione appena la trovava. Con un APK mai visto, Google Play Protect apre una schermata di analisi, che compariva quindi senza preavviso. Bastava inoltre una breve pausa tra due operazioni perché l'installazione partisse.

## Decisione

1. **Due passi.** `download` scarica e verifica l'APK in silenzio; `install` lo verifica di nuovo e lo consegna ad Android.
2. **Quando si installa.** Con «Aggiorna ora», oppure da sola se la versione è annunciata da almeno un minuto e per un minuto nessuno ha toccato l'app, che è in primo piano su una schermata senza attività. Partite, inviti, moduli, finestre, fotocamera e operazioni critiche la fermano. Un «Aggiorna ora» toccato durante un'attività vale appena finisce.
3. **Un solo tentativo automatico per versione.** Se Android o la persona rifiutano, si riprova solo con un tocco.
4. **Avviso.** Barra evidente e segno sulla scheda Profilo fino all'installazione. Nulla sopra una partita, nemmeno per un aggiornamento obbligatorio.
5. **Play Protect non si aggira.** Il controllo appartiene ad Android.

## Alternative per ridurre i controlli di Play Protect

- **Meno APK:** raggruppare più modifiche nella stessa release.
- **Aggiornare solo la parte web,** con pacchetti firmati, senza un nuovo APK. Introduce codice scaricato fuori dall'installatore di Android: richiede un ADR sulla sicurezza.
- **Google Play,** anche solo come test chiuso: comporta un account sviluppatore e un cambio di distribuzione.

## Conseguenze

Un telefono può restare più a lungo su una versione precedente. Il passaggio alla 0.5.3 segue ancora il comportamento della versione installata.
