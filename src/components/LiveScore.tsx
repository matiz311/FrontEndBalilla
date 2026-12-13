import {useState} from 'preact/hooks';
import {api, ApiError} from '../lib/api';
import {isConflict, isNetwork} from '../lib/errors';
import {teamLabel} from '../lib/format';
import {authed} from '../lib/hooks';
import {afterTap, myTaps, otherTeam, tapLanded, type Tap} from '../lib/live';
import type {SyncState} from '../lib/match-sync';
import {activeToken} from '../lib/session';
import type {MatchDetail, ScoreChanged, Team} from '../lib/types';

const clock = new Intl.DateTimeFormat('it-IT', {hour: '2-digit', minute: '2-digit', second: '2-digit'});

function syncText(state: SyncState, syncedAt: number | null): string {
  if (state === 'offline') return 'Sei offline: il punteggio si riallinea al ritorno della rete.';
  if (state === 'slowed') return 'Connessione instabile: riprovo più lentamente.';
  return syncedAt ? `In diretta su tutti i telefoni · ${clock.format(syncedAt)}` : 'In diretta su tutti i telefoni';
}

/**
 * Shared scoreboard of a pending match (BackendBalilla ADR 0022). Each tap is one +1 or −1 on the revision shown,
 * sent once: after a conflict or a lost answer the view re-reads the match and the player decides whether to tap again.
 * «Autogol» gives the goal to the other team and counts it among this player's own goals for the declaration.
 */
export function LiveScoreboard({match, online, state, syncedAt, onScored, onReread}: {
  match: MatchDetail; online: boolean; state: SyncState; syncedAt: number | null;
  onScored: (r: ScoreChanged) => void; onReread: () => Promise<MatchDetail | null>;
}) {
  const live = match.live!;
  const mine = match.team, theirs = otherTeam(mine);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{text: string; error: boolean} | null>(null);
  const [, force] = useState(0);
  const taps = myTaps.list(match.matchId);
  const ownGoals = myTaps.ownGoals(match.matchId);
  const expired = match.expiresAt <= Date.now();
  const closed = live.locked || expired || match.status !== 'pending';
  const disabled = busy || !online || closed;

  async function send(tap: Tap, undo: boolean) {
    if (disabled || !afterTap(live, tap)) return;
    setBusy(true); setNote(null);
    const before = live;
    try {
      const r = await authed(t => api.score(t, match.matchId, tap.team, tap.delta, before.revision));
      onScored(r);
      if (undo) myTaps.pop(match.matchId); else myTaps.push(match.matchId, tap);
      navigator.vibrate?.(tap.delta > 0 ? 40 : [20, 40, 20]);
    } catch (e) {
      if (isNetwork(e) && activeToken()) {
        // Lost answer: the re-read says whether the tap was applied. Never sent again automatically.
        const fresh = await onReread().catch(() => null);
        if (fresh && tapLanded(before, tap, fresh.live)) {
          if (undo) myTaps.pop(match.matchId); else myTaps.push(match.matchId, tap);
          setNote({text: 'Connessione instabile, ma il tocco risulta registrato.', error: false});
        } else setNote({text: 'Tocco non registrato per un problema di rete. Controlla il punteggio e ripeti se serve.', error: true});
      } else if (isConflict(e)) {
        void onReread();
        setNote({text: 'Il punteggio era appena cambiato su un altro telefono: controllalo e ripeti il tocco se serve.', error: true});
      } else if (e instanceof ApiError && e.status === 429) {
        setNote({text: 'Troppe richieste dalla stessa rete. Attendi qualche secondo e ripeti il tocco.', error: true});
      } else {
        void onReread();
        setNote({text: 'Tocco non registrato. Riprova tra poco.', error: true});
      }
    } finally {
      setBusy(false); force(x => x + 1);
    }
  }

  const last = taps[taps.length - 1];
  const undoLast = () => last && send({team: last.team, delta: last.delta === 1 ? -1 : 1, ownGoal: last.ownGoal}, true);
  const value = (team: Team) => team === 'A' ? live.a : live.b;

  return (
    <section class={`panel live${closed ? ' locked' : ''}`} aria-labelledby="live-title">
      <h2 id="live-title">Segnapunti</h2>
      <div class="board" role="group" aria-label="Punteggio in diretta">
        {(['A', 'B'] as const).map(team => (
          <div key={team} class={`board-team team-${team}${team === mine ? ' mine' : ''}`}>
            <span class="board-name">{teamLabel(team)}{team === mine && <span class="badge">la tua</span>}</span>
            {/* The key restarts the animation on every change, also those made on the other phones. */}
            <output key={`${team}${value(team)}`} class="board-goals" aria-label={`Gol ${teamLabel(team)}`}>{value(team)}</output>
          </div>
        ))}
        <span class="board-sep" aria-hidden="true">–</span>
      </div>
      <p class="sr-only" aria-live="polite">{teamLabel('A')} {live.a}, {teamLabel('B')} {live.b}</p>

      {closed ? (
        <p class="info" role="status">{live.locked
          ? `Un giocatore ha firmato: il segnapunti è fermo sul ${live.a} – ${live.b}.`
          : 'Il tempo della partita è scaduto: il segnapunti è fermo.'}</p>
      ) : (
        <>
          <div class="goal-pad">
            <button type="button" class={`goal team-${mine}`} disabled={disabled} aria-busy={busy}
              aria-label={`Gol per la ${teamLabel(mine)}`} onClick={() => send({team: mine, delta: 1, ownGoal: false}, false)}>
              <span class="goal-icon" aria-hidden="true">⚽</span>
              <span class="goal-main">Gol!</span>
              <span class="goal-sub">+1 {teamLabel(mine)}</span>
            </button>
            <button type="button" class={`own-goal team-${theirs}`} disabled={disabled} aria-busy={busy}
              aria-label={`Autogol: un gol alla ${teamLabel(theirs)}`} onClick={() => send({team: theirs, delta: 1, ownGoal: true}, false)}>
              <span class="goal-icon" aria-hidden="true">↩</span>
              <span class="goal-main">Autogol</span>
              <span class="goal-sub">+1 {teamLabel(theirs)}</span>
            </button>
          </div>
          <button type="button" class="secondary undo" disabled={disabled || !last}
            onClick={() => undoLast()}>{last ? `Annulla il mio ultimo tocco (${last.ownGoal ? 'autogol' : `gol ${last.team}`})` : 'Annulla il mio ultimo tocco'}</button>
          <details class="fix">
            <summary>Correggi il punteggio</summary>
            <p class="hint">Per un gol segnato per errore da un altro telefono o non segnato da nessuno.</p>
            <div class="fix-grid">
              {(['A', 'B'] as const).map(team => (
                <div key={team} class={`team-${team}`}>
                  <span>{teamLabel(team)}</span>
                  <button type="button" class="secondary" disabled={disabled || value(team) === 0}
                    aria-label={`Togli un gol alla ${teamLabel(team)}`} onClick={() => send({team, delta: -1, ownGoal: false}, false)}>−1</button>
                  <button type="button" class="secondary" disabled={disabled || value(team) === 99}
                    aria-label={`Aggiungi un gol alla ${teamLabel(team)}`} onClick={() => send({team, delta: 1, ownGoal: false}, false)}>+1</button>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      {note && <p class={note.error ? 'error' : 'info'} role={note.error ? 'alert' : 'status'}>{note.text}</p>}
      <p class={`hint sync sync-${state}`}>{ownGoals > 0 && `I tuoi autogol: ${ownGoals} (privati, vanno nella tua dichiarazione). `}{syncText(state, syncedAt)}</p>
    </section>
  );
}
