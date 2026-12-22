import {critical} from '../lib/critical';
import {dateTime} from '../lib/format';
import {installed} from '../lib/release';
import {session} from '../lib/session';
import {useStore} from '../lib/store';
import {native} from '../lib/platform';
import {route} from '../lib/router';
import {apply, check, dismiss, grantPermission, pending, updates} from '../lib/updates';
import {Icon} from './icons';

const criticalLabel: Record<string, string> = {
  partita: 'la partita in corso', dichiarazione: 'la dichiarazione da firmare', firma: 'la firma', passkey: "l'operazione con la passkey",
  richiesta: 'una richiesta in corso', invito: "l'invito aperto", trasferimento: "l'associazione del dispositivo", 'codice di recupero': 'il salvataggio del codice di recupero',
  amichevole: "l'amichevole", pacchetto: 'lo scaricamento dei temi', 'modifica profilo': 'la modifica del profilo',
};
const describe = (labels: string[]) => labels.map(l => criticalLabel[l] ?? l).join(', ');

/** Global banner: shown only when the new build is ready (or reachable by reload without a service worker). */
export function UpdateBanner() {
  const u = useStore(updates);
  const labels = useStore(critical);
  const signedIn = !!useStore(session);
  const here = useStore(route).name;

  // Android app (ADR 0024): nothing over a match, not even a mandatory update. It comes back when the match is left.
  if (native && labels.length > 0 && ['match', 'friendly', 'invite'].includes(here)) return null;

  if (u.appliedElsewhere) {
    return <div class="update-banner" role="status">Nuova versione attivata in un'altra scheda. Questa pagina si ricaricherà al termine di {describe(labels) || "dell'operazione"}.</div>;
  }
  if (u.status === 'installing' && u.available) {
    return <div class="update-banner" role="status">Aggiornamento alla versione {u.available.version} in corso: Balilla si riavvia da sola. Se compare Play Protect, attendi la fine del controllo.</div>;
  }
  const hidden = u.dismissed && !u.mandatory;
  if (u.status === 'error' && u.failure && u.available && u.kind && !hidden) {
    return (
      <div class="update-banner call" role="alert">
        <p><Icon name="update" /><strong>Aggiornamento alla versione {u.available.version}</strong><br />{u.failure}</p>
        <div class="row">
          <button type="button" class="primary" onClick={() => apply()}>Riprova</button>
          {!u.mandatory && <button type="button" class="secondary" onClick={dismiss}>Più tardi</button>}
        </div>
      </div>
    );
  }
  if (u.status === 'permission' && u.available && !hidden) {
    return (
      <div class="update-banner call" role="alert">
        <p><Icon name="update" /><strong>Aggiornamento disponibile:</strong> versione {u.available.version}. Per installarlo in automatico, consenti a Balilla di installare app (serve una volta sola).</p>
        <div class="row">
          <button type="button" class="primary" onClick={() => grantPermission()}>Consenti</button>
          {!u.mandatory && <button type="button" class="secondary" onClick={dismiss}>Più tardi</button>}
        </div>
      </div>
    );
  }
  if (u.justUpdated) {
    return (
      <div class="update-banner done" role="status">
        Balilla è aggiornata alla versione {u.justUpdated}.
        <button type="button" class="link" onClick={() => updates.set({...updates.get(), justUpdated: null})}>Chiudi</button>
      </div>
    );
  }
  const ready = u.status === 'ready' || (u.status === 'unsupported' && !!u.kind);
  if (!ready || !u.available || hidden) return null;
  const target = u.available.version;
  return (
    <div class={u.mandatory ? 'update-banner call mandatory' : 'update-banner call'} role={u.mandatory ? 'alert' : 'status'} aria-live="polite">
      <p>
        <Icon name="update" /><strong>{u.mandatory ? 'Aggiornamento necessario' : u.kind === 'rollback' ? 'Versione ripristinata disponibile' : 'Aggiornamento disponibile'}</strong>
        {' '}alla versione {target}{u.kind === 'rollback' ? ' (ritorno alla versione precedente)' : ''}.
        {u.mandatory && <> {u.available.mandatoryReason ?? 'Questa versione non è più compatibile con il servizio.'}</>}
      </p>
      {u.deferred
        ? <p>L'aggiornamento verrà applicato al termine di {describe(labels) || "dell'operazione in corso"}.</p>
        : signedIn && <p class="hint">{import.meta.env.VITE_NATIVE === '1'
          ? 'Si installa da sola quando l’app è ferma. Resti collegato.'
          : "L'app si ricarica: dovrai accedere di nuovo con la passkey. Le partite restano salvate sul server."}</p>}
      <div class="row">
        <button type="button" class="primary" disabled={u.deferred} onClick={() => apply()}>{u.deferred ? 'In attesa…' : 'Aggiorna ora'}</button>
        {!u.mandatory && <button type="button" class="secondary" onClick={dismiss}>Più tardi</button>}
      </div>
    </div>
  );
}

const statusText = (s: ReturnType<typeof updates.get>): string => {
  switch (s.status) {
    case 'checking': return 'Verifica in corso…';
    case 'current': return 'Stai usando la versione più recente.';
    case 'downloading': return `Scaricamento della versione ${s.available?.version ?? ''} in corso…`;
    case 'ready': return `Versione ${s.available?.version ?? ''} pronta per l'installazione.`;
    case 'offline': return 'Sei offline: impossibile verificare gli aggiornamenti.';
    case 'error': return s.kind ? `Versione ${s.available?.version ?? ''} da installare.` : 'Verifica non riuscita. Riprova più tardi.';
    case 'installing': return `Installazione della versione ${s.available?.version ?? ''} in corso…`;
    case 'permission': return 'Per aggiornarsi da sola, Balilla deve poter installare app: tocca «Consenti».';
    case 'unsupported': return s.kind ? `Versione ${s.available?.version ?? ''} disponibile: ricarica la pagina per usarla.` : 'Aggiornamenti automatici non disponibili in questo browser o in sviluppo.';
    default: return 'Verifica non ancora eseguita.';
  }
};

/** Installed and available versions, manual check and public changelog (Profile and Info). */
export function VersionPanel() {
  const u = useStore(updates);
  const notes = u.available?.changelog ?? [];
  return (
    <div class="panel">
      <h2>Versione e aggiornamenti</h2>
      <dl class="facts">
        <dt>Installata</dt><dd>{installed.version} <small class="mono build-id" title={installed.buildId}>{installed.buildId}</small></dd>
        <dt>Disponibile</dt><dd>{u.available ? <>{u.available.version} <small class="mono build-id" title={u.available.buildId}>{u.available.buildId}</small></> : '—'}</dd>
        <dt>Ultimo controllo</dt><dd>{u.lastCheck ? dateTime(u.lastCheck) : '—'}</dd>
      </dl>
      <p role="status">{statusText(u)}</p>
      {u.failure && <p class="error" role="alert">{u.failure}</p>}
      <div class="row">
        <button type="button" class="secondary" disabled={u.status === 'checking'} aria-busy={u.status === 'checking'} onClick={() => check({manual: true})}>Controlla aggiornamenti</button>
        {(u.status === 'ready' || (u.status === 'unsupported' && u.kind)) && <button type="button" class="primary" onClick={() => apply()}>Aggiorna ora</button>}
        {u.status === 'error' && u.kind && <button type="button" class="primary" onClick={() => apply()}>Riprova</button>}
        {u.status === 'permission' && <button type="button" class="primary" onClick={() => grantPermission()}>Consenti</button>}
      </div>
      {notes.length > 0 && (
        <details>
          <summary>Novità delle versioni</summary>
          {notes.map(r => (
            <section key={r.version}>
              <h3>{r.version}{r.date ? ` — ${r.date}` : ''}</h3>
              <ul>{r.items.map((i, k) => <li key={k}>{i}</li>)}</ul>
            </section>
          ))}
        </details>
      )}
    </div>
  );
}

/** Mark on the Profile tab until the update is installed, also after «Più tardi». */
export function UpdateMark() {
  return pending(useStore(updates)) ? <span class="tab-count" aria-label=", aggiornamento da installare">1</span> : null;
}
