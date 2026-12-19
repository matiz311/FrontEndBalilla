import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {teamLabel} from '../lib/format';
import {abacus, gameState, stateText} from '../lib/game';
import {disputeStatus, lastDisputable, lastUndoable, openDisputes, ownGoalsOf, type Goal} from '../lib/p2p/board';
import {recordMatch} from '../lib/p2p/dispute-log';
import {answerOffer, createOffer, p2pSupported, type Link} from '../lib/p2p/link';
import {CodeError, P2P_PREFIX} from '../lib/p2p/sdp';
import {liveSessions, type LiveSession} from '../lib/p2p/session';
import type {MatchDetail, Team} from '../lib/types';
import type {Board} from '../lib/p2p/board';
import {QrCode} from './QrCode';
import {Scanner} from './Scanner';

const other = (t: Team): Team => t === 'A' ? 'B' : 'A';
const authorOf = (m: MatchDetail) => m.participants.find(p => p.team === 'A' && p.slot === 0);

/** The live session of the match on this phone: hub on the author's phone, guest on the others. */
export function useLiveSession(match: MatchDetail | null, me: string | null): LiveSession | null {
  const [, force] = useState(0);
  const author = match ? authorOf(match)?.playerId : undefined;
  const session = useMemo(() => {
    if (!match || !me || !author || match.status !== 'pending' || !p2pSupported()) return liveSessions.get(match?.matchId ?? '') ?? null;
    return liveSessions.ensure(match.matchId, me, author === me ? 'hub' : 'guest');
  }, [match?.matchId, match?.status, me, author]);
  useEffect(() => { session?.setRoster(match?.participants.map(p => ({playerId: p.playerId, team: p.team})) ?? []); }, [session, match?.participants.length]);
  useEffect(() => session?.subscribe(() => force(x => x + 1)), [session]);
  return session;
}

function linkError(e: unknown): string {
  if (e instanceof CodeError) return e.reason === 'match' ? 'Questo QR è di un’altra partita.'
    : e.reason === 'kind' ? 'Non è il QR di questo passaggio: inquadra quello mostrato ora dall’altro telefono.'
    : 'QR o codice non riconosciuto.';
  return 'Collegamento non riuscito. Riprova.';
}
const NETWORK_HINT = 'I telefoni devono essere sulla stessa Wi‑Fi, oppure uno collegato all’hotspot dell’altro. Non serve internet.';

/** A QR to show, with its text for who cannot scan it (and for the automated tests). */
function CodeQr({code, label}: {code: string; label: string}) {
  return (
    <>
      <QrCode value={code} label={label} />
      <details class="code-fallback">
        <summary>Non riesci a inquadrare? Usa il codice</summary>
        <textarea readOnly aria-label="Codice da copiare" value={code} onFocus={e => e.currentTarget.select()} />
      </details>
    </>
  );
}

/** Reads the other phone's QR, or its code pasted by hand. */
function CodeReader({id, label, onCode}: {id: string; label: string; onCode: (code: string) => void}) {
  const [scan, setScan] = useState(false);
  const [text, setText] = useState('');
  return (
    <div class="code-reader">
      {scan ? <Scanner label={label} onResult={t => { setScan(false); onCode(t); }} onClose={() => setScan(false)} />
        : <button type="button" class="primary" onClick={() => setScan(true)}>{label}</button>}
      <details class="code-fallback">
        <summary>Oppure incolla il codice</summary>
        <label for={id}>Codice dell’altro telefono</label>
        <textarea id={id} value={text} onInput={e => setText(e.currentTarget.value)} />
        <button type="button" class="secondary" disabled={!text.trim().startsWith(P2P_PREFIX)} onClick={() => onCode(text)}>Usa il codice</button>
      </details>
    </div>
  );
}

type Offer = {code: string; link: Link; accept(answer: string): Promise<void>};

/** Author's phone: one QR at a time; whoever scans it and gets the answer scanned is linked. */
function HubLinker({match, session}: {match: MatchDetail; session: LiveSession}) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<Offer | null>(null);
  current.current = offer;
  // Leaving the view drops an offer nobody has used yet (a linked phone keeps its link).
  useEffect(() => () => { if (current.current && !current.current.link.open) current.current.link.close(); }, []);
  const snap = session.snapshot();
  const others = match.participants.filter(p => p.playerId !== session.me);
  const missing = others.filter(p => !snap.peers.includes(p.playerId));

  async function start() {
    setBusy(true); setError(null);
    try {
      const o = await createOffer(match.matchId);
      session.addGuest(o.link);
      const onClose = o.link.onClose;
      o.link.onClose = () => {
        onClose?.();
        if (current.current === o) { setOffer(null); setError(`Collegamento non riuscito. ${NETWORK_HINT}`); }
      };
      o.link.onOpen = () => { if (current.current === o) setOffer(null); };
      setOffer(o);
    } catch { setError(`Impossibile preparare il collegamento. ${NETWORK_HINT}`); }
    finally { setBusy(false); }
  }
  async function accept(answer: string) {
    if (!offer) return;
    setError(null);
    try { await offer.accept(answer); } catch (e) { setError(linkError(e)); }
  }
  function cancel() { const o = offer; setOffer(null); o?.link.close(); }

  return (
    <div class="linker">
      <ul class="peers">
        {others.map(p => {
          const on = snap.peers.includes(p.playerId);
          return <li key={p.playerId} class={on ? 'on' : 'off'}>{p.alias ?? 'Giocatore'}: {on ? 'collegato' : 'non collegato'}</li>;
        })}
      </ul>
      {!missing.length ? null : offer ? (
        <div class="link-step">
          <p><strong>1.</strong> Fai inquadrare questo QR all’altro telefono, dal suo segnapunti.</p>
          <CodeQr code={offer.code} label="QR del segnapunti da far inquadrare" />
          <p><strong>2.</strong> Poi inquadra il QR di risposta che compare sull’altro telefono.</p>
          <CodeReader id="p2p-answer" label="Inquadra la risposta" onCode={c => void accept(c)} />
          <button type="button" class="secondary" onClick={cancel}>Annulla</button>
        </div>
      ) : (
        <button type="button" class="primary" disabled={busy} aria-busy={busy} onClick={() => void start()}>
          {busy ? 'Preparo il QR…' : snap.peers.length ? 'Collega un altro telefono' : 'Collega i telefoni'}</button>
      )}
      {error && <p class="error" role="alert">{error}</p>}
    </div>
  );
}

/** Other phones: scan the author's QR, show the answer, wait for it to be scanned. */
function GuestLinker({match, session, hubAlias}: {match: MatchDetail; session: LiveSession; hubAlias: string}) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function use(code: string) {
    setError(null);
    try {
      const r = await answerOffer(code, match.matchId);
      session.setHub(r.link);
      const onClose = r.link.onClose;
      r.link.onClose = () => { onClose?.(); setAnswer(null); setError(`Collegamento caduto o non riuscito. ${NETWORK_HINT}`); };
      setAnswer(r.code);
    } catch (e) { setError(linkError(e)); }
  }
  return (
    <div class="linker">
      {answer ? (
        <div class="link-step">
          <p>Fai inquadrare questo QR al telefono di <strong>{hubAlias}</strong>.</p>
          <CodeQr code={answer} label="QR di risposta da far inquadrare" />
          <p class="hint" role="status">In attesa del collegamento…</p>
        </div>
      ) : (
        <>
          <p>Sul telefono di <strong>{hubAlias}</strong> tocca «Collega i telefoni», poi inquadra il suo QR.</p>
          <CodeReader id="p2p-offer" label="Inquadra il QR del segnapunti" onCode={c => void use(c)} />
        </>
      )}
      {error && <p class="error" role="alert">{error}</p>}
    </div>
  );
}

/**
 * Scoreboard kept on the phones of the table and synchronised over direct links (ADR 0006): no server sees it.
 * «Gol!» scores for this player's team, «Autogol» for the other team and counts as this player's own goal. The
 * author's phone also works alone (one phone at the table); the others score once linked to it.
 */
export function LiveScoreboard({match, session, onTap}: {match: MatchDetail; session: LiveSession; onTap: () => void}) {
  const snap = session.snapshot();
  const {board} = snap;
  const mine = match.team, theirs = other(mine);
  const linked = session.role === 'hub' || snap.hubOnline;
  const closed = board.locked || match.status !== 'pending' || match.submittedByMe;
  const canTap = linked && !closed && !snap.pending;
  const last = lastUndoable(board, session.me);
  const ownGoals = ownGoalsOf(board, session.me);
  const [note, setNote] = useState<string | null>(null);
  const author = authorOf(match);
  const value = (t: Team) => t === 'A' ? board.a : board.b;

  const done = (ok: boolean, delta: 1 | -1) => {
    if (!ok) { setNote(board.locked ? 'Il segnapunti è fermo.' : snap.hubOnline || session.role === 'hub' ? 'Tocco non valido.' : 'Tocco non inviato: il collegamento è caduto.'); return; }
    setNote(null);
    navigator.vibrate?.(delta > 0 ? 40 : [20, 40, 20]);
    onTap();
  };
  const tap = (team: Team, delta: 1 | -1, ownGoal: boolean) => done(session.tap(team, delta, ownGoal), delta);

  const aliasOf = (id: string) => match.participants.find(p => p.playerId === id)?.alias ?? 'Giocatore';
  const disputed = openDisputes(board);
  const toDecide = disputed.filter(g => g.by === session.me);
  const disputable = canTap ? lastDisputable(board, session.me, match.team) : null;
  useEffect(() => { recordMatch(match.matchId, board, aliasOf); }, [board.disputes.length, board.seq]);
  const goalText = (g: Goal) => `+1 ${teamLabel(g.team)}${g.ownGoal ? ', autogol' : ''} di ${aliasOf(g.by)}`;
  const state = gameState(board.a, board.b);
  const said = closed ? null : stateText(state, teamLabel);
  const chip = state.kind === 'won' ? 'Finita' : state.kind === 'deuce' || state.kind === 'advantage' ? 'Ai vantaggi' : null;
  const leaderTeam = 'leader' in state ? state.leader : null;

  return (
    <section class={`live${closed ? ' locked' : ''}`} aria-labelledby="live-title">
      <h2 id="live-title" class="sr-only">Segnapunti</h2>
      <TeamBar match={match} team={theirs} me={session.me} />
      <div class="table-board" role="group" aria-label="Punteggio in diretta">
        <div class="board-half">
          <Goals team={theirs} value={value(theirs)} />
          <Tens team={theirs} value={value(theirs)} />
          <Rod team={theirs} value={value(theirs)} />
        </div>
        <div class="board-mid" aria-hidden="true">{chip ? <span class="chip">{chip}</span> : <span class="ball" />}</div>
        <div class="board-half">
          <Rod team={mine} value={value(mine)} />
          <Tens team={mine} value={value(mine)} />
          <Goals team={mine} value={value(mine)} />
        </div>
      </div>
      <TeamBar match={match} team={mine} me={session.me} />
      <p class="sr-only" aria-live="polite">{teamLabel('A')} {board.a}, {teamLabel('B')} {board.b}</p>
      {said && <p class={`game-state${leaderTeam ? ` team-${leaderTeam}` : ''}`} role="status">{said}</p>}

      {toDecide.map(g => (
        <div key={g.id} class="notice" role="alert" style="margin-bottom: 0.75rem">
          <p style="margin: 0 0 0.5rem"><strong>{aliasOf(board.disputes.find(d => d.goal === g.id && d.kind === 'dispute')!.by)} contesta il tuo gol</strong> ({goalText(g)}). Decidi tu.</p>
          <div class="goal-row">
            <button type="button" class="primary" onClick={() => done(session.keep(g.id), 1)}>Confermo il gol</button>
            <button type="button" onClick={() => done(session.cancelDisputed(g.id), -1)}>Annullo il gol</button>
          </div>
        </div>
      ))}
      {disputed.filter(g => g.by !== session.me).map(g => (
        <p key={g.id} class="info" role="status">Gol contestato ({goalText(g)}): decide {aliasOf(g.by)}.</p>
      ))}
      {closed ? (
        <p class="info" role="status">{`Il segnapunti è fermo sul ${board.a} – ${board.b}. Ora ognuno dichiara il risultato e firma: serve l’accordo di tutti.`}</p>
      ) : (
        <>
          <div class="goal-pad">
            <button type="button" class={`goal team-${mine}`} disabled={!canTap}
              aria-label={`Gol per la ${teamLabel(mine)}`} onClick={() => tap(mine, 1, false)}>Gol</button>
            <div class="goal-row">
              <button type="button" class={`own-goal team-${theirs}`} disabled={!canTap}
                aria-label={`Autogol: un gol alla ${teamLabel(theirs)}`} onClick={() => tap(theirs, 1, true)}>
                Autogol<span class="goal-sub">+1 {teamLabel(theirs)}</span>
              </button>
              <button type="button" class="undo" disabled={!canTap || !last}
                aria-label={last ? `Annulla il mio ultimo tocco (${last.ownGoal ? 'autogol' : `${last.delta > 0 ? '+1' : '−1'} ${last.team}`})` : 'Annulla il mio ultimo tocco'}
                onClick={() => done(session.undo(), -1)}>
                Annulla tocco<span class="goal-sub">{last ? (last.ownGoal ? 'il tuo autogol' : `${last.delta > 0 ? '+1' : '−1'} ${teamLabel(last.team)}`) : 'nessun tocco'}</span>
              </button>
            </div>
          </div>
          {state.kind === 'won' && (
            <button type="button" class="primary" disabled={!canTap || disputed.length > 0}
              onClick={() => { session.lock(); session.hint(); onTap(); }}>Chiudi il segnapunti</button>
          )}
          {disputable && (
            <button type="button" class="link" onClick={() => done(session.dispute(disputable.id), 1)}>
              Contesta l’ultimo gol ({goalText(disputable)})</button>
          )}
          <details class="fix">
            <summary>Correggi il punteggio</summary>
            <p class="hint">Per un gol segnato per errore o non segnato da nessuno.</p>
            <div class="fix-grid">
              {(['A', 'B'] as const).map(team => (
                <div key={team} class={`team-${team}`}>
                  <span>{teamLabel(team)}</span>
                  <button type="button" class="secondary" disabled={!canTap || value(team) === 0}
                    aria-label={`Togli un gol alla ${teamLabel(team)}`} onClick={() => tap(team, -1, false)}>−1</button>
                  <button type="button" class="secondary" disabled={!canTap || value(team) === 99}
                    aria-label={`Aggiungi un gol alla ${teamLabel(team)}`} onClick={() => tap(team, 1, false)}>+1</button>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      <GoalLog board={board} canDispute={canTap} me={session.me} myTeam={match.team} text={goalText}
        onDispute={id => done(session.dispute(id), 1)} />
      {snap.pending && (
        <div class="info" role="status">
          {linked ? 'In attesa di conferma dell’ultimo tocco…' : 'Ultimo tocco non ancora confermato: ricollega il telefono per verificarlo.'}
          {linked
            ? <button type="button" class="secondary" onClick={() => session.reconnectPending()}>Ricollega per verificare</button>
            : <button type="button" class="secondary" onClick={() => session.abandonPending()}>Verifica e correggi manualmente</button>}
        </div>
      )}
      {snap.deliveryNotice && <p class="info" role="status">{snap.deliveryNotice}</p>}
      {note && <p class="error" role="alert">{note}</p>}
      <p class={`hint sync sync-${session.connected ? 'live' : 'idle'}`}>
        {ownGoals > 0 && `I tuoi autogol: ${ownGoals} (privati, vanno nella tua dichiarazione). `}
        {session.role === 'hub'
          ? snap.peers.length
            ? `Collegamento diretto con ${snap.peers.length} ${snap.peers.length === 1 ? 'telefono' : 'telefoni'}, senza server.`
            : 'Segnapunti su questo telefono. Collega gli altri per vederlo anche sui loro.'
          : snap.hubOnline ? 'Collegamento diretto con il telefono dell’autore, senza server.' : 'Non collegato: collega questo telefono per segnare.'}
      </p>
      {!closed && (session.role === 'hub'
        ? <HubLinker match={match} session={session} />
        : !snap.hubOnline && <GuestLinker match={match} session={session} hubAlias={author?.alias ?? 'chi ha creato la partita'} />)}
    </section>
  );
}

/** One team at the table, like a player bar in a chess app: the opponents above the board, your team below. */
function TeamBar({match, team, me}: {match: MatchDetail; team: Team; me: string}) {
  const players = match.participants.filter(p => p.team === team);
  const names = players.map(p => p.playerId === me ? `${p.alias ?? 'Tu'} (tu)` : p.alias ?? 'Giocatore').join(' e ') || '—';
  const initial = (players[0]?.alias ?? teamLabel(team).slice(-1)).slice(0, 1);
  return (
    <div class="group-row" style="padding-inline: 0">
      <span class={`avatar team-${team}`} aria-hidden="true">{initial}</span>
      <div class="grow">
        <div class="title">{names}</div>
        <div class="sub">{teamLabel(team)}{team === match.team ? ', la tua' : ''}</div>
      </div>
    </div>
  );
}

function Goals({team, value}: {team: Team; value: number}) {
  return (
    <div class={`board-team team-${team}`}>
      {/* The key restarts the animation on every change, also those made on the other phones. */}
      <output key={`${team}${value}`} class="board-goals" aria-label={`Gol ${teamLabel(team)}`}>{value}</output>
    </div>
  );
}

/** The bead counter of a real table: scored beads slide to the right; every ten collapse into a «10» block. */
function Rod({team, value}: {team: Team; value: number}) {
  const {scored, free} = abacus(value);
  return (
    <div class="rod" aria-hidden="true">
      {Array.from({length: free}, (_, i) => <span key={`f${i}`} class="bead" />)}
      <span class="gap" />
      {Array.from({length: scored}, (_, i) => <span key={`s${i}`} class={`bead team-${team}`} />)}
    </div>
  );
}

function Tens({team, value}: {team: Team; value: number}) {
  const {tens} = abacus(value);
  if (!tens) return null;
  return (
    <div class="tens" aria-hidden="true">
      {Array.from({length: tens}, (_, i) => <span key={i} class={`ten team-${team}`}>10</span>)}
    </div>
  );
}

const STATUS: Record<'open' | 'kept' | 'annulled', string> = {open: 'contestato', kept: 'contestato, confermato', annulled: 'contestato, annullato'};

/** Every goal of the match, newest first, with its dispute state; a goal of the other team can be disputed from here. */
function GoalLog({board, canDispute, me, myTeam, text, onDispute}: {board: Board; canDispute: boolean; me: string; myTeam: Team;
  text: (g: Goal) => string; onDispute: (id: string) => void}) {
  const goals = board.goals.filter(g => !g.undo && g.delta === 1).reverse();
  if (!goals.length) return null;
  return (
    <details class="fix">
      <summary>Gol della partita ({goals.length})</summary>
      <ul class="list">
        {goals.map(g => {
          const st = disputeStatus(board, g.id);
          const gone = board.goals.some(x => x.undo === g.id);
          const can = canDispute && !st && !gone && g.by !== me && g.team !== myTeam;
          return (
            <li key={g.id} class="group-row" style="padding-inline: 0; min-height: 52px">
              <span class="grow" style={gone ? 'text-decoration: line-through' : undefined}>{text(g)}
                {st && <span class="sub">, {STATUS[st]}</span>}</span>
              {can && <button type="button" style="width: auto; margin: 0" onClick={() => onDispute(g.id)}>Contesta</button>}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
