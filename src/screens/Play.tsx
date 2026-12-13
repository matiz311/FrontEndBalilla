import {useCallback, useRef, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {isNetwork} from '../lib/errors';
import {parseToken} from '../lib/fragment';
import {authed, useResource} from '../lib/hooks';
import {requestId} from '../lib/ids';
import {navigate, tokens} from '../lib/router';
import {remaining, statusLabel} from '../lib/format';
import type {Format} from '../lib/types';
import {Busy, Link, Message, Screen, useAction, useNow, useRefreshOnResume} from '../components/ui';
import {Scanner} from '../components/Scanner';

const OPEN = new Set(['invited', 'paired', 'pending']);

export function Play() {
  const pendingId = useRef<{format: Format; id: string} | null>(null);
  const create = useAction(async (format: Format) => {
    // Same requestId after an uncertain outcome: the server returns the match already created.
    if (pendingId.current?.format !== format) pendingId.current = {format, id: requestId()};
    try {
      const {matchId} = await authed(t => api.createMatch(t, format, pendingId.current!.id));
      pendingId.current = null;
      navigate({name: 'match', matchId});
    } catch (e) {
      if (!isNetwork(e)) pendingId.current = null;
      throw e;
    }
  });

  const [scan, setScan] = useState(false);
  const [paste, setPaste] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);
  const openInvite = (text: string) => {
    const token = parseToken(text, 'pairing');
    if (!token) { setPasteError('Il testo non contiene un invito Balilla valido.'); return; }
    setPasteError(null); setScan(false);
    tokens.pairing.set(token);
    navigate({name: 'invite'});
  };

  const open = useResource(() => authed(t => api.myMatches(t, null, 20)), []);
  const refresh = useCallback(() => { open.reload(); }, [open.reload]);
  useRefreshOnResume(refresh);
  const now = useNow(5000);
  const openMatches = (open.data?.items ?? []).filter(m => OPEN.has(m.status) && m.expiresAt > now);

  return (
    <Screen title="Gioca">
      <div class="panel">
        <h2>Nuova partita</h2>
        <p>Crei la partita e inviti gli altri giocatori con un QR temporaneo.</p>
        <Message error={create.error} />
        <div class="row">
          <Busy busy={create.busy} class="primary" onClick={() => create.run('1v1')}>Singolo 1 contro 1</Busy>
          <Busy busy={create.busy} class="primary" onClick={() => create.run('2v2')}>Doppio 2 contro 2</Busy>
        </div>
      </div>

      <div class="panel">
        <h2>Unisciti a una partita</h2>
        {scan ? <Scanner onResult={openInvite} onClose={() => setScan(false)} /> :
          <button type="button" class="primary" onClick={() => setScan(true)}>Scansiona QR</button>}
        <form onSubmit={e => { e.preventDefault(); openInvite(paste); }}>
          <label for="paste">Oppure incolla l'invito</label>
          <input id="paste" value={paste} onInput={e => setPaste(e.currentTarget.value)} autoComplete="off" autoCapitalize="off" spellcheck={false} />
          {pasteError && <p class="error" role="alert">{pasteError}</p>}
          <button type="submit" class="secondary" disabled={!paste.trim()}>Apri invito</button>
        </form>
      </div>

      <div class="panel">
        <h2>Partite aperte</h2>
        <Message error={open.error} />
        {open.loading && !open.data && <p role="status">Caricamento…</p>}
        {open.data && !openMatches.length && <p>Nessuna partita aperta.</p>}
        <ul class="list">
          {openMatches.map(m => (
            <li key={m.matchId}>
              <Link to={{name: 'match', matchId: m.matchId}} class="item">
                <span>{m.format === '1v1' ? 'Singolo' : 'Doppio'} · {statusLabel[m.status]}</span>
                <small>Scade tra {remaining(m.expiresAt, now)}</small>
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" class="secondary" onClick={refresh}>Aggiorna</button>
      </div>
    </Screen>
  );
}
