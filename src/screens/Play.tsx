import {FriendInbox} from '../components/Social';
import {beforeInvite} from '../lib/match-traffic';
import {myProfile, myMatches, myHistory, invalidateMatches, forgetViews} from '../lib/views';
import {useCallback, useRef, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {isNetwork} from '../lib/errors';
import {parseToken, tableSeats} from '../lib/fragment';
import {authed, useResource} from '../lib/hooks';
import {requestId} from '../lib/ids';
import {navigate, tokens} from '../lib/router';
import {dateTime, elo, eloDelta, remaining, statusLabel} from '../lib/format';
import type {Format, HistoryItem, MatchStatus, MatchSummary, PublicParticipant} from '../lib/types';
import {Busy, Link, Message, Screen, useAction, useNow, useRefreshOnResume} from '../components/ui';
import {Scanner} from '../components/Scanner';
import {Icon} from '../components/icons';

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
              <span>{m.format === '1v1' ? 'Singolo' : 'Doppio'}, {statusLabel[m.status].toLowerCase()}</span>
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
      invalidateMatches();
      beforeInvite.set(matchId);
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
    const token = tableSeats(text) ? text.trim() : parseToken(text, 'pairing');
    if (!token) { setPasteError('Il testo non contiene un invito Balilla valido.'); return; }
    setPasteError(null); setScan(false);
    tokens.pairing.set(token);
    navigate({name: 'invite'});
  };

  const open = useResource(() => authed(myMatches), []);
  const now = useNow(5000);
  const openMatches = (open.data?.items ?? []).filter(m => OPEN.has(m.status) && m.expiresAt > now);

  const profile = useResource(() => authed(myProfile), []);
  const recent = useResource(() => authed(myHistory), []);
  const refreshAll = useCallback(() => { open.reload(); recent.reload(); }, [open.reload, recent.reload]);
  useRefreshOnResume(refreshAll);
  const rated = recent.data?.items.find(h => !h.voided);

  return (
    <Screen title="Gioca">
      {profile.data && (
        <p class="hint" style="margin-top: -0.5rem">
          Ciao {profile.data.alias}. {rated ? <>Elo {elo(rated.afterMilli)} <span class={rated.deltaMilli < 0 ? 'delta-down' : 'delta-up'}>{eloDelta(rated.deltaMilli)} nell’ultima partita</span></> : 'Elo iniziale 1000.'}
        </p>
      )}
      {open.data && <ClosedNotices items={open.data.items} />}
      {open.data && <ToConfirm items={open.data.items} now={now} />}
      <FriendInbox/>
      <Message error={create.error} />
      <div class="big-actions">
        <Busy busy={create.busy} class="primary" onClick={() => create.run('1v1')}>
          Singolo <span class="sub">1 contro 1</span></Busy>
        <Busy busy={create.busy} class="primary" onClick={() => create.run('2v2')}>
          Doppio <span class="sub">2 contro 2</span></Busy>
      </div>
      <p class="hint">Crei la partita e inviti gli altri con un QR, oppure metti al tavolo i tuoi amici senza QR.</p>
      <Link to={{name: 'friendly'}} class="button secondary">Amichevole <span class="sub">senza Elo, senza firme degli altri</span></Link>

      {scan ? <div class="panel"><Scanner onResult={openInvite} onClose={() => setScan(false)} /></div> :
        <button type="button" class="wood" onClick={() => setScan(true)}><Icon name="scan" />Entra con un QR di invito</button>}
      <form onSubmit={e => { e.preventDefault(); openInvite(paste); }}>
        <label for="paste">Oppure incolla l'invito</label>
        <div class="row" style="flex-wrap: nowrap">
          <input id="paste" value={paste} onInput={e => setPaste(e.currentTarget.value)} autoComplete="off" autoCapitalize="off" spellcheck={false} style="flex: 1" />
          <button type="submit" class="secondary" disabled={!paste.trim()} style="flex: none; width: auto; min-width: 0; margin: 0">Apri invito</button>
        </div>
        {pasteError && <p class="error" role="alert">{pasteError}</p>}
      </form>

      <h2 class="section-title">In corso</h2>
      <Message error={open.error} />
      <div class="group">
        {open.loading && !open.data && <p class="group-empty" role="status">Caricamento…</p>}
        {open.data && !openMatches.length && <p class="group-empty">Nessuna partita aperta. Creane una qui sopra.</p>}
        <ul class="list">
          {openMatches.map(m => (
            <li key={m.matchId}>
              <Link to={{name: 'match', matchId: m.matchId}} class="group-row">
                <div class="grow">
                  <div class="title">{m.format === '1v1' ? 'Singolo' : 'Doppio'}{against(m.participants, m.team)}</div>
                  <div class="sub">{statusLabel[m.status]}</div>
                </div>
                <span class="clock num" aria-label={`Scade tra ${remaining(m.expiresAt, now)}`}>{remaining(m.expiresAt, now)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <button type="button" class="link" onClick={() => { forgetViews(); refreshAll(); profile.reload(); }}>Aggiorna</button>

      {recent.data && recent.data.items.length > 0 && (
        <>
          <h2 class="section-title">Ultime partite</h2>
          <div class="group">
            <ul class="list">
              {recent.data.items.slice(0, 3).map(h => <li key={h.eventSeq}><RecentRow h={h} /></li>)}
            </ul>
          </div>
          <Link to={{name: 'history'}} class="button secondary">Tutto lo storico</Link>
        </>
      )}
    </Screen>
  );
}

/**
 * Friends' matches signed by their creator and waiting for my signature (BackendBalilla ADR 0027): the notice comes
 * up at every opening of Gioca and on return to the app; there is no push with the app closed (owner, 21/12/2026).
 */
function ToConfirm({items, now}: {items: MatchSummary[]; now: number}) {
  const waiting = items.filter(m => m.toConfirm && m.status === 'pending' && m.expiresAt > now);
  if (!waiting.length) return null;
  return (
    <div class="panel notice" role="alert">
      <h2>Da confermare</h2>
      <ul class="list">
        {waiting.map(m => (
          <li key={m.matchId}>
            <Link to={{name: 'match', matchId: m.matchId}} class="group-row">
              <div class="grow">
                <div class="title">{m.format === '1v1' ? 'Singolo' : 'Doppio'}{against(m.participants, m.team)}</div>
                <div class="sub">È stata firmata: confermi il risultato? Hai tempo fino alle {dateTime(m.expiresAt)}.</div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function against(ps: PublicParticipant[], team: 'A' | 'B'): string {
  const names = ps.filter(p => p.team !== team).map(p => p.alias ?? 'Giocatore');
  return names.length ? ` contro ${names.join(' e ')}` : '';
}

function RecentRow({h}: {h: HistoryItem}) {
  const mine = h.score ? (h.team === 'A' ? h.score[0] : h.score[1]) : 0;
  const theirs = h.score ? (h.team === 'A' ? h.score[1] : h.score[0]) : 0;
  const won = mine > theirs;
  return (
    <div class="group-row" style="min-height: 56px">
      {h.voided ? <span class="result-badge" style="background: var(--muted)" aria-label="Annullata">–</span>
        : <span class={`result-badge ${won ? 'win' : 'loss'}`} aria-label={won ? 'Vittoria' : 'Sconfitta'}>{won ? 'V' : 'S'}</span>}
      <div class="grow">
        <div>{against(h.participants, h.team).trim() || 'Partita'}{h.score ? `, ${mine} a ${theirs}` : ''}</div>
        <div class="sub">{h.voided ? 'Annullata, Elo non applicato' : dateTime(h.decidedAt)}</div>
      </div>
      {!h.voided && <span class={`num ${h.deltaMilli < 0 ? 'delta-down' : 'delta-up'}`}>{eloDelta(h.deltaMilli)}</span>}
    </div>
  );
}
