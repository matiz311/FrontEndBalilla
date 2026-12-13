# Richieste al backend e gate di compatibilità

Decisione del proprietario, 13 dicembre 2026 (#12).

- Claude lavora sul frontend. Se la correzione richiede un cambiamento server (route, risposta, semantica, autenticazione, persistenza, scadenze), non modificare direttamente il backend. Segnalare nella PR pubblica con il marcatore `[backend-required]`, comportamento atteso, riproduzione sintetica e modifica richiesta al contratto. Nessun dato personale, log privato o credenziale.
- Un broker esterno all'ambiente CI pubblico controlla i candidati, segnala il requisito su entrambe le code di lavoro e pubblica il commit status `backend/compatibility`. Pending = attesa review, failure = dipendenza da valutare, success = approvazione indipendente dello SHA esatto. Non simulare il successo via mock e non rimuovere il gate.
- Il rilevamento dei diff è conservativo: anche una modifica di semantica senza cambiamento di contratto deve essere dichiarata. Il mock non dimostra compatibilità con il server effettivo.
- Dopo il primo stato emesso dal broker, il proprietario deve aggiungere `backend/compatibility` come required status check sul ruleset main. Verificare anche la sorgente del check. La firma/pubblicazione è bloccata se manca l'approvazione per lo SHA di release, è negativa, più vecchia di 6 ore o di identità diversa da quella configurata.
- Dopo merge si ottiene un nuovo SHA: prima di promuoverlo su release/app richiedere review per quel candidato. Le versioni già pubblicate non vengono riscritte.
- La CI ordinaria continua a compilare e testare, senza segreti backend. Questo non è un gate attivo finché la PR non è integrata, la sorgente del check non è configurata e il broker non è operativo. Le credenziali condivise non distinguono gli agenti: separare identità e permessi.

Riferimenti: https://docs.github.com/en/rest/commits/statuses ; https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks
