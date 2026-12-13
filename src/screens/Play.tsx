import {useCallback, useRef, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {isNetwork} from '../lib/errors';
import {parseToken} from '../lib/fragment';
import {authed, useResource} from '../lib/hooks';
import {requestId} from '../lib/ids';
import {navigate, tokens} from '../lib/router';
import {remaining, statusLabel} from '../lib/format';
import type {Format, MatchStatus, MatchSummary} from '../lib/types';
import {Busy, Link, Message, Screen, useAction, useNow, useRefreshOnResume} from '../components/ui';
import {Scanner} from '../components/Scanner';

const OPEN = new Set(['invited', 'paired', 'pending']);
const SEEN_KEY = 'balilla.openMatches';
const CLOSED: Partial<Record<MatchStatus, string>> = {
  expired: 'si è chiusa senza tutte le firme in tempo. L’Elo resta invariato.',
  cancelled: 'è stata annullata: gli altri giocatori non sono entrati in tempo, oppure qualcuno l’ha annullata.',
  contested: 'è contestata: le dichiarazioni non coincidono. L’Elo resta invariato.',
  confirmed: 'è confermata: il risultato è registrato e l’Elo è aggiornato.',
  voided: 'è stata annullata dopo la conferma: storico e classifica sono stati ricalcolati.',
};
// The app keeps the list across restarts; the PWA stores nothing in the browser (only in memory, as for the session).
let memorySeen: Record<string, string> = {};
const persistent = import.meta.env.VITE_NATIVE === '1';
const readSeen = (): Record<string, string> => {
  if (!persistent) return {...memorySeen};
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}') as Record<string, string>; } catch { return {}; }
};
const writeSeen = (v: Record<string, string>) => {
  if (!persistent) { memorySeen = {...v}; return; }
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(v)); } catch { /* storage unavailable */ }
};

/**
 * Notices for the matches seen open on this device that the server has closed since (expired for inactivity,
 * cancelled, contested, confirmed): every player learns it at the next opening of Gioca (BackendBalilla ADR 0020).
 */
function ClosedNotices({items}: {items: MatchSummary[]}) {
  const [, force] = useState(0);
  const seen = readSeen();
  let changed = false;
  for (const m of items) if (OPEN.has(m.status) && seen[m.matchId] !== m.status) { seen[m.matchId] = m.status; changed = true; }
  if (changed) writeSeen(seen);
  const closed = items.filter(m => seen[m.matchId] && !OPEN.has(m.status) && CLOSED[m.status]);
  if (!closed.length) return null;
  const dismiss = (id: string) => { const s = readSeen(); delete s[id]; writeSeen(s); force(x => x + 1); };
  return (
    <div class="panel" role="status">
      <h2>Partite chiuse</h2>
      <ul class="list">
        {closed.map(m => (
          <li key={m.matchId}>
            <Link to={{name: 'match', matchId: m.matchId}} class="item">
              <span>{m.format === '1v1' ? 'Singolo' : 'Doppio'} · {statusLabel[m.status]}</span>
              <small>La partita {CLOSED[m.status]}</small>
            </Link>
            <button type="button" class="link" onClick={() => dismiss(m.matchId)}>Ho capito</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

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
      {open.data && <ClosedNotices items={open.data.items} />}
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
