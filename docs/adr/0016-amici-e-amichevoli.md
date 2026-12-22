# ADR 0016 · «Gol» fisso e grande, amichevoli e partite tra amici

- Stato: **proposta**, da rivedere insieme a BackendBalilla ([ADR 0027](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0027-partite-tra-amici-e-amichevoli.md)).
- Data: 21/12/2026. Origine: richieste del proprietario dello stesso giorno.

## «Gol»

Il pulsante occupa tutta la larghezza, in fondo allo schermo, alto almeno 96 px (fino a 168 px sugli schermi alti), sempre fisso durante la partita. «Autogol» e «Annulla» stanno sopra, più bassi, così un tocco alla cieca col pollice trova solo «Gol». Il segnapunti di un solo telefono usa la stessa barra: sopra «Gol» della squadra avversaria, a bordo colorato.

## Amichevole

Schermata `/amichevole`, da Gioca. Un telefono segna per tutti, nessuno firma, gli altri non servono registrati, nessun Elo. Nomi degli altri facoltativi. La partita in corso e i risultati non ancora inviati restano sul telefono e si reinviano a ogni apertura; il risultato si salva sul servizio (decisione del proprietario: «anche sul server») e si può eliminare.

## Partita tra amici

- Nella partita in formazione, «Gioca con gli amici, senza QR» → «Metti al tavolo»: l'amico entra subito, senza accettare. Resta possibile l'invito da accettare.
- Il creatore può segnare per tutti e firmare per primo. Dalla 0.5.0 anche gli amici collegati possono segnare dal proprio telefono.
- Gli amici trovano «Da confermare» in Gioca (all'apertura e al rientro nell'app) e, nella partita, «Confermi il risultato?» con il punteggio firmato dal creatore: una firma, come sempre. Possono cambiare il risultato: tutti devono firmare. Nel doppio, dopo la quarta firma, bastano tre punteggi uguali per confermare. Nel singolo servono due punteggi uguali.
- 24 ore per firmare dopo la prima firma.
- Notifica ad app chiusa (richiesta del proprietario, stesso giorno): dopo l'accesso l'app ottiene un gettone di sola lettura e il plugin nativo `BalillaNotify` pianifica con WorkManager un controllo ogni 15 minuti con rete. Ogni partita nuova da confermare diventa una notifica «Partita firmata: confermi?»; il tocco apre la partita (`balilla://partita?id=…`). Su Android 13 e successivi l'app chiede il permesso delle notifiche. All'uscita il controllo si ferma. Niente Firebase: non serve un progetto Google e funziona anche sui Huawei senza servizi Google ([ADR 0028 di BackendBalilla](https://github.com/matiz311/BackendBalilla/blob/main/docs/adr/0028-notifiche-senza-servizi-terzi.md)). Ritardo fino a 15 minuti; il risparmio energetico di alcuni telefoni può allungarlo.

## Contratto

`contract/v1.json` e [API](../API.md): `POST /v1/social/seat`, `POST /v1/friendly`, `GET /v1/me/friendly`, `POST /v1/friendly/delete`; campi additivi `kind`, `proposal`, `toConfirm`.
