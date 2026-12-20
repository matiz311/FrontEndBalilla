import {native, phoneIdentity} from '../lib/platform';
import {useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {session, sessionEnd} from '../lib/session';
import {useStore} from '../lib/store';
import {createPasskey, passkeysSupported, usePasskey} from '../lib/webauthn';
import {Busy, Copy, Link, Message, Screen, useAction} from '../components/ui';
import type {DeviceKey, Session} from '../lib/types';

type Mode = 'login' | 'signup' | 'recovery';

/** Access with passkey: login, signup and recovery. `onDone` continues the flow that required access (for example an invite). */
export function Access({onDone, title = 'Accedi a Balilla'}: {onDone: () => void; title?: string}) {
  const [mode, setMode] = useState<Mode>('login');
  const [recoveryCode, setRecoveryCode] = useState<{code: string; session: Session} | null>(null);
  const ended = useStore(sessionEnd);

  if (recoveryCode) {
    return <RecoveryCodePanel code={recoveryCode.code} onContinue={() => { session.set(recoveryCode.session); onDone(); }} />;
  }
  return (
    <Screen title={title}>
      {ended === 'expired' && <p class="notice" role="status">La sessione è scaduta o è stata chiusa. Accedi di nuovo per continuare.</p>}
      {!passkeysSupported() && <p class="error" role="alert">Questo browser non supporta le passkey. Usa Chrome su Android o Safari su iPhone aggiornati.</p>}
      <div class="tabs" role="tablist" aria-label="Modalità di accesso">
        {([['login', 'Accedi'], ['signup', 'Crea account'], ['recovery', 'Recupera']] as const).map(([m, label]) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} class={mode === m ? 'tab active' : 'tab'} onClick={() => setMode(m)}>{label}</button>
        ))}
      </div>
      {mode === 'login' && <Login onDone={s => { session.set(s); onDone(); }} />}
      {mode === 'signup' && <Signup onDone={({recoveryCode, ...s}) => setRecoveryCode({code: recoveryCode, session: s})} />}
      {mode === 'recovery' && <Recovery onDone={({recoveryCode, ...s}) => setRecoveryCode({code: recoveryCode, session: s})} />}
      <p class="hint">Per usare l'account su un nuovo telefono, apri <strong>Profilo → Associa un dispositivo</strong> su quello già collegato e inquadra il QR.</p>
      <p class="hint"><Link to={{name: 'info'}}>Informazioni, privacy e condizioni d'uso</Link></p>
    </Screen>
  );
}

function Login({onDone}: {onDone: (s: Session) => void}) {
  const [device, setDevice] = useState<DeviceKey | null>(null);
  useEffect(() => {
    if (native) void phoneIdentity().then(m => m.remembered()).then(setDevice);
  }, []);
  const {run, busy, error} = useAction(async (local = false) => {
    if (native && local && device) return onDone(await (await phoneIdentity()).login(device));
    const options = await api.loginOptions();
    const response = await usePasskey(options);
    onDone(await api.loginVerify(response));
  });
  return (
    <div class="panel">
      {device
        ? <Busy busy={busy} class="primary" onClick={() => run(true)}>Accedi da questo telefono</Busy>
        : <p>{native ? 'Hai già un account con passkey? Accedi e attiva l’accesso rapido dal Profilo.' : 'Accedi con la passkey salvata su questo dispositivo o nel tuo gestore di password.'}</p>}
      <Message error={error} />
      <Busy busy={busy} class={device ? "secondary" : "primary"} onClick={() => run()}>Accedi con passkey</Busy>
    </div>
  );
}

function Signup({onDone}: {onDone: (r: Session & {recoveryCode: string}) => void}) {
  const [alias, setAlias] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const {run, busy, error} = useAction(async () => {
    const options = await api.signupOptions(alias.trim());
    const identity = native ? await phoneIdentity() : null;
    const local = await identity?.enroll(options, 'signup');
    const response = local ? local.response : await createPasskey(options);
    const profile: {firstName?: string; lastName?: string} = {};
    if (firstName.trim()) profile.firstName = firstName.trim();
    if (lastName.trim()) profile.lastName = lastName.trim();
    const result = await api.signupVerify(response, Object.keys(profile).length ? profile : undefined);
    onDone(identity && local ? identity.attach(result, local.device) : result);
  });
  const aliasOk = alias.trim().length >= 3 && alias.trim().length <= 32;
  return (
    <form class="panel" onSubmit={e => { e.preventDefault(); if (aliasOk) run(); }}>
      <label for="alias">Alias pubblico</label>
      <input id="alias" value={alias} onInput={e => setAlias(e.currentTarget.value)} minLength={3} maxLength={32} required autoComplete="username" aria-describedby="alias-hint" />
      <p id="alias-hint" class="hint">Visibile agli altri giocatori e in classifica. Da 3 a 32 caratteri.</p>
      <fieldset>
        <legend>Profilo privato (facoltativo)</legend>
        <p class="hint">Nome e cognome restano visibili solo a te e sono cifrati sul server.</p>
        <label for="first">Nome</label>
        <input id="first" value={firstName} onInput={e => setFirstName(e.currentTarget.value)} maxLength={100} autoComplete="given-name" />
        <label for="last">Cognome</label>
        <input id="last" value={lastName} onInput={e => setLastName(e.currentTarget.value)} maxLength={100} autoComplete="family-name" />
      </fieldset>
      <Message error={error} />
      {native && <p class="hint">Chi usa questo telefono sbloccato può accedere e confermare i risultati. Conserva il codice di recupero anche fuori dal telefono.</p>}
      <Busy busy={busy} class="primary" type="submit" disabled={!aliasOk}>{native ? 'Crea account' : 'Crea passkey e account'}</Busy>
    </form>
  );
}

function Recovery({onDone}: {onDone: (r: Session & {recoveryCode: string}) => void}) {
  const [code, setCode] = useState('');
  const {run, busy, error} = useAction(async () => {
    const recoveryCode = code.trim();
    const options = await api.recoveryOptions(recoveryCode);
    const identity = native ? await phoneIdentity() : null;
    const local = await identity?.enroll(options, 'recover');
    const response = local ? local.response : await createPasskey(options);
    const result = await api.recoveryVerify(recoveryCode, response);
    onDone(identity && local ? identity.attach(result, local.device) : result);
  });
  return (
    <form class="panel" onSubmit={e => { e.preventDefault(); if (code.trim()) run(); }}>
      <p>Il recupero abilita questo dispositivo, revoca tutte le chiavi precedenti e chiude le sessioni aperte. Riceverai un nuovo codice.</p>
      <label for="recovery">Codice di recupero</label>
      <input id="recovery" value={code} onInput={e => setCode(e.currentTarget.value)} autoComplete="off" autoCapitalize="off" spellcheck={false} required />
      <Message error={error} />
      <Busy busy={busy} class="primary" type="submit" disabled={!code.trim()}>Recupera account</Busy>
    </form>
  );
}

/** Shown once after signup and recovery: the code is not stored by the app and cannot be shown again. */
export function RecoveryCodePanel({code, onContinue}: {code: string; onContinue: () => void}) {
  const [saved, setSaved] = useState(false);
  useCritical(true, 'codice di recupero');
  return (
    <Screen title="Codice di recupero">
      <div class="panel">
        <p>Conserva questo codice in un luogo sicuro, per esempio nel gestore di password. Serve se perdi l’accesso, anche dopo aver disinstallato l’app. Non verrà mostrato di nuovo.</p>
        <code class="secret" aria-label="Codice di recupero">{code}</code>
        <Copy text={code} label="Copia codice" />
        <label class="check">
          <input type="checkbox" checked={saved} onChange={e => setSaved(e.currentTarget.checked)} />
          Ho salvato il codice di recupero
        </label>
        <button type="button" class="primary" disabled={!saved} onClick={onContinue}>Continua</button>
      </div>
    </Screen>
  );
}
