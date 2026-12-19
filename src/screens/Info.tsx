import {native} from '../lib/platform';
import {Link, Screen} from '../components/ui';
import {VersionPanel} from '../components/Updates';
import {session} from '../lib/session';
import {useStore} from '../lib/store';

const back = () => ({name: session.get() ? 'profile' : 'access'} as const);

export function Info() {
  useStore(session);
  return (
    <Screen title="Informazioni" back={back()}>
      <div class="panel">
        <p>Balilla registra partite di calcio balilla 1 contro 1 e 2 contro 2. Ogni giocatore firma con una chiave del telefono o una passkey la dichiarazione del risultato. Il servizio registra il risultato quando le dichiarazioni concordano e aggiorna un unico Elo globale, che parte da 1000.</p>
        <p>L'app è una PWA: si installa dal browser e si aggiorna da sola, senza store.</p>
        <ul>
          <li><Link to={{name: 'privacy'}}>Informativa privacy</Link></li>
          <li><Link to={{name: 'terms'}}>Condizioni d'uso</Link></li>
        </ul>
      </div>
      <VersionPanel />
    </Screen>
  );
}

const DRAFT = 'Bozza in attesa di approvazione del titolare del servizio. Le regole su conservazione, testo libero e cancellazione dell’account sono ancora in definizione e verranno indicate qui prima dell’apertura al pubblico.';

export function Privacy() {
  return (
    <Screen title="Informativa privacy" back={{name: 'info'}}>
      <p class="notice" role="note">{DRAFT}</p>
      <div class="panel prose">
        <h2>Dati trattati</h2>
        <ul>
          <li><strong>Alias pubblico</strong>: visibile agli altri giocatori, nelle partite, nella classifica e nei link condivisi. Sul sito del progetto chiunque, anche senza app, vede la classifica (alias ed Elo) e le partite del giorno (alias, punteggio e variazione Elo).</li>
          <li><strong>Nome, cognome</strong> (facoltativi): visibili solo al titolare dell'account, conservati cifrati sul server.</li>
          <li><strong>Chiavi e passkey</strong>: il server conserva solo la chiave pubblica e i dati tecnici della credenziale. La chiave privata resta nel dispositivo o nel gestore di password.</li>
          <li><strong>Partite</strong>: roster, dichiarazioni firmate (punteggio, giocata dell'avversario, autogol, eventuale segnalazione del campo), esito, variazioni Elo e contestazioni.</li>
          <li><strong>Segnapunti in diretta</strong>. A partita completa i telefoni cercano un collegamento diretto. Il servizio scambia chiavi pubbliche temporanee e dati di connessione cifrati. Il servizio STUN di Cloudflare e i telefoni collegati possono vedere il tuo indirizzo di rete. I gol in diretta viaggiano solo tra i telefoni.</li>
          <li><strong>Dati tecnici</strong>: l'indirizzo IP fornito da Cloudflare serve a limitare le richieste. Token di sessione, inviti e link sono conservati sul server solo come impronte crittografiche.</li>
        </ul>
        <h2>Sul dispositivo</h2>
        <p>L'app non usa cookie né strumenti di analisi. {native ? 'Android conserva la sessione e il riferimento alla chiave del telefono. Con accesso rapido chi usa il telefono sbloccato può confermare risultati e associazioni senza PIN aggiuntivi.' : 'La sessione web termina alla chiusura o ricarica. Il service worker conserva solo i file dell’applicazione.'}</p>
        <h2>Link condivisi</h2>
        <p>Chi riceve un link vede in sola lettura la partita, lo storico o la classifica fino alla scadenza o alla revoca, che puoi fare da Profilo.</p>
        <h2>Infrastruttura</h2>
        <p>Il servizio è ospitato su Cloudflare (Pages, Workers e D1).</p>
      </div>
    </Screen>
  );
}

export function Terms() {
  return (
    <Screen title="Condizioni d'uso" back={{name: 'info'}}>
      <p class="notice" role="note">Bozza in attesa di approvazione del titolare del servizio.</p>
      <div class="panel prose">
        <ul>
          <li>Il servizio è in fase pilota, gratuito e senza garanzia di continuità. Dati e classifiche possono essere azzerati prima del rilascio stabile.</li>
          <li>Dichiara solo partite giocate realmente e risultati veritieri. La firma attesta la tua dichiarazione, non che la partita sia avvenuta.</li>
          <li>Il riconoscimento della giocata dell'avversario e la segnalazione del campo devono essere rispettosi. Non inserire dati personali di altre persone nel testo libero.</li>
          <li>Un risultato registrato può essere contestato da un partecipante. La contestazione annulla il risultato e l'Elo viene ricalcolato.</li>
          <li>Conserva il codice di recupero: senza dispositivi autorizzati, passkey o codice l'account non è recuperabile.</li>
        </ul>
      </div>
    </Screen>
  );
}
