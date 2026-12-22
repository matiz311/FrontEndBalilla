import {useEffect, useMemo, useState} from 'preact/hooks';
import {teamLabel} from '../lib/format';
import {abacus, gameState, stateText} from '../lib/game';
import {Icon} from './icons';
import {disputeStatus, lastDisputable, lastUndoable, openDisputes, ownGoalsOf, type Goal} from '../lib/p2p/board';
import {recordMatch} from '../lib/p2p/dispute-log';
import {p2pSupported} from '../lib/p2p/link';
import {connect} from '../lib/p2p/connect';
import {liveSessions, type LiveSession} from '../lib/p2p/session';
import type {MatchDetail, Team} from '../lib/types';
import type {Board} from '../lib/p2p/board';
import {cardById, myCard, onCards, rememberCard} from '../lib/cards';
import {Badge} from './PlayerCard';
import {DuelBoard} from './Duel';
import {lineupOf, roleAt, roleText} from '../lib/teams';

const BOARD = 'balilla.board.';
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
  // Friends' match (ADR 0019): the creator's phone may be the only one at the table, so its board is kept across a restart.
  const keepId = match?.kind === 'friends' && session?.role === 'hub' ? match.matchId : null;
  const finishedHere = !!match && (match.status !== 'pending' || match.submittedByMe);
  useEffect(() => {
    if (!session || !keepId) return;
    const key = BOARD + keepId;
    if (finishedHere) { try { localStorage.removeItem(key); } catch { /* storage off */ } return; }
    try { session.restore(JSON.parse(localStorage.getItem(key) ?? 'null')); } catch { /* nothing saved */ }
    let seq = -1;
    const save = () => {
      if (session.board.seq === seq) return;
      seq = session.board.seq;
      try { localStorage.setItem(key, JSON.stringify(session.board.goals)); } catch { /* storage full or off */ }
    };
    return session.subscribe(save);
  }, [session, keepId, finishedHere]);
  // Player cards (ADR 0015): this phone's card goes to the table; the cards received stay on the phone for later.
  useEffect(() => {
    if (!session || !me) return;
    const send = () => session.setCard(myCard(me));
    send();
    return onCards(send);
  }, [session, me]);
  useEffect(() => {
    if (!session || !match) return;
    const kept = new Map<string, number>();
    const keep = () => {
      for (const [playerId, card] of session.receivedCards()) {
        const p = match.participants.find(x => x.playerId === playerId);
        if (!p?.alias || kept.get(playerId) === card.rev) continue;
        kept.set(playerId, card.rev);
        rememberCard(playerId, p.alias, p.tag, card);
      }
    };
    keep();
    return session.subscribe(keep);
  }, [session, match?.matchId, match?.participants.length]);
  useEffect(() => {
    if (!session) return;
    const check = () => { if (!document.hidden) session.checkDelivery(); };
    const timer = setInterval(check, 4000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [session]);
  return session;
}

function AutoLink({session, peer, alias}: {session: LiveSession; peer: string; alias: string}) {
  const [notice, setNotice] = useState({text: 'Collegamento automatico…', detail: ''});
  useEffect(() => connect(session, peer, (text, detail) => setNotice({text, detail})), [session, peer]);
  return <li class="off">
    <Icon name="signal" />
    <span class="peer-text" role="status">
      <span class="peer-name">Collegamento con {alias}</span>
      <span class="peer-state">{notice.text || 'Mi collego…'}</span>
      {notice.detail && <details>
        <summary>Dettagli collegamento</summary>
        <span style="white-space:pre-line">{notice.detail}</span>
      </details>}
    </span>
  </li>;
}

/**
 * Scoreboard kept on the phones of the table and synchronised over direct links (ADR 0006): no server sees it.
 * «Gol!» scores for this player's team, «Autogol» for the other team and counts as this player's own goal. The
 * author's phone also works alone (one phone at the table); the others score once linked to it.
 */
export function LiveScoreboard({match, session, onClosed}: {match: MatchDetail; session: LiveSession; onClosed?: () => void}) {
  const snap = session.snapshot();
  const {board} = snap;
  const mine = match.team, theirs = other(mine);
  const linked = session.role === 'hub' || snap.hubOnline;
  const closed = board.locked || match.status !== 'pending' || match.submittedByMe;
  const waiting = !closed && !linked && board.seq === 0;
  const total = match.participants.length - 1;
  const status = session.role === 'guest'
    ? snap.hubOnline ? 'Punteggio ricevuto' : waiting ? 'In attesa del punteggio' : 'Ultimo punteggio ricevuto, collegamento interrotto'
    : snap.peers.length ? `Punteggio ricevuto da ${snap.confirmed} su ${total}` : 'Punteggio solo su questo telefono';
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
  };
  const tap = (team: Team, delta: 1 | -1, ownGoal: boolean) => done(session.tap(team, delta, ownGoal), delta);

  const aliasOf = (id: string) => match.participants.find(p => p.playerId === id)?.alias ?? 'Giocatore';
  const disputed = openDisputes(board);
  const toDecide = disputed.filter(g => g.by === session.me);
  useEffect(() => { recordMatch(match.matchId, board, aliasOf); }, [board.disputes.length, board.seq]);
  const goalText = (g: Goal) => `+1 ${teamLabel(g.team)}${g.ownGoal ? ', autogol' : ''} di ${aliasOf(g.by)}`;
  // Phones still to link, shown right above the goal buttons: that is where a player looks when a goal cannot be scored.
  const toLink = match.participants.filter(p => p.playerId !== session.me && (session.role === 'hub' || p === author) &&
    !(session.role === 'hub' ? snap.peers.includes(p.playerId) : snap.hubOnline));
  const state = gameState(board.a, board.b);
  // A won game stops new goals: only an undo of a mistaken tap can reopen it (owner, 20/12/2026).
  const finished = state.kind === 'won';
  const canScore = canTap && !finished;
  const said = closed || finished ? null : stateText(state, teamLabel);
  const disputable = canTap && !finished ? lastDisputable(board, session.me, match.team) : null;
  // While playing, the scoring bar sits fixed at the bottom like a chess app's: the navigation bar steps aside.
  useEffect(() => {
    document.body.classList.toggle('in-game', !closed);
    return () => document.body.classList.remove('in-game');
  }, [closed]);
  const closeAndDeclare = () => { session.lock(); session.hint(); onClosed?.(); };
  const undoLabel = last ? `Annulla il mio ultimo tocco (${last.ownGoal ? 'autogol' : `${last.delta > 0 ? '+1' : '−1'} ${last.team}`})` : 'Annulla il mio ultimo tocco';
  // Short subtitles in the narrow bar; the buttons' accessible names keep the full words.
  const undoSub = last ? (last.ownGoal ? 'autogol' : `${last.delta > 0 ? '+1' : '−1'} ${last.team}`) : '—';
  const chip = state.kind === 'won' ? 'Finita' : state.kind === 'deuce' || state.kind === 'advantage' ? 'Ai vantaggi' : null;
  const leaderTeam = 'leader' in state ? state.leader : null;
  // Friends' match on the creator's phone: both halves score, until a player of the other team links and scores alone.
  const duel = match.kind === 'friends' && session.role === 'hub' && !closed;
  const linkedThere = match.participants.filter(p => p.team === theirs && snap.peers.includes(p.playerId));
  const sideName = (t: Team) => lineupOf(match.lineups, t).name || match.participants.filter(p => p.team === t).map(p => p.playerId === session.me ? 'Tu' : p.alias ?? 'Giocatore').join(' e ');
  const sideDetail = (t: Team) => match.format === '2v2' ? rolesLine(match, t, session.me) : null;

  return (
    <section class={`live${closed ? ' locked' : ''}`} aria-labelledby="live-title">
      <h2 id="live-title" class="sr-only">Segnapunti</h2>
      {!closed && !duel && <p class={`hint sync sync-${session.connected ? 'live' : 'idle'}`} role="status">
        <strong>{status}</strong>
      </p>}
      {duel ? <DuelBoard chip={chip}
        theirs={{team: theirs, name: sideName(theirs), detail: sideDetail(theirs), value: value(theirs), label: `Gol per ${sideName(theirs)}`,
          onGoal: canScore ? () => tap(theirs, 1, false) : null,
          elsewhere: linkedThere.length ? `Segna ${linkedThere.map(p => p.alias ?? 'l’avversario').join(' o ')}` : null}}
        mine={{team: mine, name: sideName(mine), detail: sideDetail(mine), value: value(mine), label: 'Gol per la tua squadra', onGoal: canScore ? () => tap(mine, 1, false) : null}}
        undo={{label: undoLabel, sub: undoSub, run: canTap && last ? () => done(session.undo(), -1) : null}} />
      : <div class="table-side">
      <TeamBar match={match} team={theirs} me={session.me} session={session} />
      <div class="table-board" role="group" aria-label="Punteggio in diretta">
        <div class="board-half">
          <Goals team={theirs} value={waiting ? null : value(theirs)} />
          <Tens team={theirs} value={value(theirs)} />
          <Rod team={theirs} value={value(theirs)} />
        </div>
        <div class="board-mid" aria-hidden="true">{chip ? <span class="chip">{chip}</span> : <span class="ball" />}</div>
        <div class="board-half">
          <Rod team={mine} value={value(mine)} />
          <Tens team={mine} value={value(mine)} />
          <Goals team={mine} value={waiting ? null : value(mine)} />
        </div>
      </div>
      <TeamBar match={match} team={mine} me={session.me} session={session} />
      </div>}
      <div class="controls-side">
      {!waiting && <p class="sr-only" aria-live="polite">{teamLabel('A')} {board.a}, {teamLabel('B')} {board.b}</p>}
      {said && <p class={`game-state${leaderTeam ? ` team-${leaderTeam}` : ''}`} role="status">{said}</p>}

      {!closed && match.expiresAt > Date.now() && toLink.length > 0 && <ul class="peers" aria-label="Collegamento dei telefoni">
        {toLink.map(p => <AutoLink key={p.playerId} session={session} peer={p.playerId} alias={aliasOf(p.playerId)} />)}
      </ul>}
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
        match.status === 'pending' && !match.submittedByMe ? (
          <div class="end-card closed-card" role="status">
            <p class="end-title"><strong>Partita chiusa</strong><span class="num end-score">{board.a} – {board.b}</span></p>
            <button type="button" class="primary" onClick={() => onClosed?.()}>Dichiara il risultato</button>
          </div>
        ) : <p class="hint" role="status">Il segnapunti è fermo sul {board.a} – {board.b}.</p>
      ) : (
        <>
          {(!duel || finished) && <div class={`goal-dock${finished ? ' finished' : ''}`} role="group" aria-label={finished ? 'Fine partita' : 'Segna'}>
            {finished && 'leader' in state ? (
              <div class="end-card">
                <p class="end-title"><strong class={`team-${state.leader === 'A' ? 'a' : 'b'}-text`}>Vince la {teamLabel(state.leader)}</strong>
                  <span class="num end-score">{board.a} – {board.b}</span></p>
                <button type="button" class="primary" disabled={!canTap || disputed.length > 0} onClick={closeAndDeclare}>Chiudi e dichiara il risultato</button>
                {disputed.length > 0 && <p class="hint" style="margin: 0">Prima va deciso il gol contestato.</p>}
                <button type="button" class="link" disabled={!canTap || !last} aria-label={undoLabel} onClick={() => done(session.undo(), -1)}>Annulla l’ultimo tocco</button>
              </div>
            ) : (
              /* «Gol» spans the whole width at the very bottom edge, tall enough to find with the thumb without looking
                 (owner, 21/12/2026); «Autogol» and «Annulla» sit above it, smaller, so a blind tap never hits them. */
              <div class="dock-row">
                <div class="dock-side">
                  <button type="button" class={`own-goal team-${theirs}`} disabled={!canScore}
                    aria-label={`Autogol: un gol alla ${teamLabel(theirs)}`} onClick={() => tap(theirs, 1, true)}>
                    Autogol<span class="goal-sub">+1 {theirs}</span>
                  </button>
                  <button type="button" class="undo" disabled={!canTap || !last} aria-label={undoLabel}
                    onClick={() => done(session.undo(), -1)}>
                    Annulla<span class="goal-sub">{undoSub}</span>
                  </button>
                </div>
                <button type="button" class={`goal team-${mine}`} disabled={!canScore}
                  aria-label={`Gol per la ${teamLabel(mine)}`} onClick={() => tap(mine, 1, false)}>Gol</button>
              </div>
            )}
          </div>}
          {disputable && (
            <button type="button" class="link dispute-link" onClick={() => done(session.dispute(disputable.id), 1)}>
              <span class="main">Contesta l’ultimo gol</span><span class="goal-sub">{goalText(disputable)}</span></button>
          )}
          <button type="button" class="link" onClick={() => {
            const target = document.getElementById('annulla-title');
            target?.scrollIntoView({block: 'center'}); target?.focus();
          }}>Annulla la partita</button>
          <details class="fix">
            <summary>Correggi il punteggio</summary>
            <div class="fix-grid">
              {(['A', 'B'] as const).map(team => (
                <div key={team} class={`team-${team}`}>
                  <span>{teamLabel(team)}</span>
                  <button type="button" class="secondary" disabled={!canTap || value(team) === 0}
                    aria-label={`Togli un gol alla ${teamLabel(team)}`} onClick={() => tap(team, -1, false)}>−1</button>
                  <button type="button" class="secondary" disabled={!canScore || value(team) === 99}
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
            : 'Puoi già segnare su questo telefono.'
          : snap.hubOnline ? 'Collegamento diretto con il telefono dell’autore, senza server.' : `Potrai segnare appena questo telefono è collegato a quello di ${author?.alias ?? 'chi ha creato la partita'}.`}
      </p>
      {session.connected && snap.transport && <details class="hint"><summary>Dettagli collegamento</summary>{snap.transport}</details>}
      </div>
    </section>
  );
}

/** One team at the table, like a player bar in a chess app: the opponents above the board, your team below. */
function TeamBar({match, team, me, session}: {match: MatchDetail; team: Team; me: string; session?: LiveSession}) {
  const players = match.participants.filter(p => p.team === team);
  const lineup = lineupOf(match.lineups, team);
  const names = players.map(p => p.playerId === me ? `${p.alias ?? 'Tu'} (tu)` : p.alias ?? 'Giocatore').join(' e ') || '—';
  const roles = match.format === '2v2' ? rolesLine(match, team, me) : null;
  const initial = (players[0]?.alias ?? teamLabel(team).slice(-1)).slice(0, 1);
  // Each player's card when this phone has it (own, received now, or remembered); the team letter otherwise.
  const cards = players.map(p => ({p, card: p.playerId === me ? myCard(me) : session?.cardOf(p.playerId) ?? cardById(p.playerId)?.card}));
  const shown = cards.filter(c => c.card && (c.card.rev || c.p.playerId !== me));
  return (
    <div class="group-row" style="padding-inline: 0">
      {shown.length ? <span class={`team-badges team-${team}`}>{shown.map(({p, card}) => <Badge key={p.playerId} card={card!} alias={p.alias ?? '?'} size={40} />)}</span>
        : <span class={`avatar team-${team}`} aria-hidden="true">{initial}</span>}
      <div class="grow">
        <div class="title ellipsis">{names}</div>
        <div class="sub ellipsis">{lineup.name || teamLabel(team)}{team === match.team ? ', la tua' : ''}{roles ? `. ${roles}` : ''}</div>
      </div>
    </div>
  );
}

/** «Attacco Luca, difesa Sara», once someone has said who attacks. */
export function rolesLine(match: MatchDetail, team: Team, me: string): string | null {
  const l = lineupOf(match.lineups, team);
  const parts = (['attack', 'defence'] as const).flatMap(role => {
    const p = match.participants.find(x => x.team === team && roleAt(l, x.slot) === role);
    return p ? [`${roleText[role].toLowerCase()} ${p.playerId === me ? 'tu' : p.alias ?? 'giocatore'}`] : [];
  });
  return parts.length ? parts.join(', ').replace(/^./, c => c.toUpperCase()) : null;
}

export function Goals({team, value}: {team: Team; value: number | null}) {
  return (
    <div class={`board-team team-${team}`}>
      {/* The key restarts the animation on every change, also those made on the other phones. */}
      <output key={`${team}${value}`} class="board-goals" aria-label={`Gol ${teamLabel(team)}`}>{value ?? '–'}</output>
    </div>
  );
}

/** The bead counter of a real table: scored beads slide to the right; every ten collapse into a «10» block. */
export function Rod({team, value}: {team: Team; value: number}) {
  const {scored, free} = abacus(value);
  return (
    <div class="rod" aria-hidden="true">
      {Array.from({length: free}, (_, i) => <span key={`f${i}`} class="bead" />)}
      <span class="gap" />
      {Array.from({length: scored}, (_, i) => <span key={`s${i}`} class={`bead team-${team}`} />)}
    </div>
  );
}

export function Tens({team, value}: {team: Team; value: number}) {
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
