import {useEffect, useState} from 'preact/hooks';
import {teamLabel} from '../lib/format';
import {gameState, stateText} from '../lib/game';
import type {Team} from '../lib/types';
import {Goals, Rod, Tens} from './LiveScore';

// One phone keeps the score for the whole table (owner, 21/12/2026): the friendly match, and the friends' match where the
// creator scores for everybody and signs first (BackendBalilla ADR 0027). The taps stay on this phone until the end, so a
// restart of the app does not lose them.
export interface SoloTap {team: Team; at: number}
export interface SoloState {taps: SoloTap[]; startedAt: number}

const KEY = 'balilla.solo.';
export function readSolo(id: string): SoloState | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY + id) ?? 'null') as SoloState | null;
    return v && Array.isArray(v.taps) && Number.isSafeInteger(v.startedAt) ? v : null;
  } catch { return null; }
}
export function writeSolo(id: string, v: SoloState | null) {
  try { if (v) localStorage.setItem(KEY + id, JSON.stringify(v)); else localStorage.removeItem(KEY + id); } catch { /* storage full or off */ }
}
export const soloScore = (taps: SoloTap[]): [number, number] =>
  [taps.filter(t => t.team === 'A').length, taps.filter(t => t.team === 'B').length];

const other = (t: Team): Team => t === 'A' ? 'B' : 'A';

export function SoloScoreboard({id, mine, names, closeLabel, onTap, onClose}: {
  id: string; mine: Team; names: Record<Team, string>; closeLabel: string;
  onTap?: () => void; onClose: (score: [number, number], startedAt: number) => void;
}) {
  const [state, set] = useState<SoloState>(() => readSolo(id) ?? {taps: [], startedAt: Date.now()});
  useEffect(() => { writeSolo(id, state); }, [id, state]);
  useEffect(() => {
    document.body.classList.add('in-game');
    return () => document.body.classList.remove('in-game');
  }, []);
  const [a, b] = soloScore(state.taps);
  const value = (t: Team) => t === 'A' ? a : b;
  const theirs = other(mine);
  const game = gameState(a, b);
  const finished = game.kind === 'won';
  const said = finished ? null : stateText(game, teamLabel);
  const chip = finished ? 'Finita' : game.kind === 'deuce' || game.kind === 'advantage' ? 'Ai vantaggi' : null;
  const last = state.taps.at(-1);
  const tap = (team: Team) => {
    if (finished || value(team) >= 99) return;
    navigator.vibrate?.(40);
    set(s => ({...s, taps: [...s.taps, {team, at: Date.now()}]}));
    onTap?.();
  };
  const undo = () => {
    if (!last) return;
    navigator.vibrate?.([20, 40, 20]);
    set(s => ({...s, taps: s.taps.slice(0, -1)}));
  };
  const [confirming, setConfirming] = useState(false);
  const close = () => onClose([a, b], state.startedAt);

  return (
    <section class="live" aria-labelledby="solo-title">
      <h2 id="solo-title" class="sr-only">Segnapunti</h2>
      <div class="table-side">
        <p class="board-name solo-name">{names[theirs]}</p>
        <div class="table-board" role="group" aria-label="Punteggio">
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
        <p class="board-name solo-name">{names[mine]}</p>
      </div>
      <div class="controls-side">
        <p class="sr-only" aria-live="polite">{names.A} {a}, {names.B} {b}</p>
        {said && <p class={`game-state${'leader' in game ? ` team-${game.leader}` : ''}`} role="status">{said}</p>}
        {!finished && (confirming ? (
          <div class="confirm" role="group" aria-label="Chiudi la partita">
            <p class="hint">Chiudi sul {a} – {b}?</p>
            <div class="goal-row">
              <button type="button" class="secondary" onClick={() => setConfirming(false)}>No, continua</button>
              <button type="button" class="primary" onClick={close}>Sì, chiudi</button>
            </div>
          </div>
        ) : <button type="button" class="link" onClick={() => setConfirming(true)}>Chiudi la partita ora</button>)}
      </div>
      <div class={`goal-dock${finished ? ' finished' : ''}`} role="group" aria-label={finished ? 'Fine partita' : 'Segna'}>
        {finished && 'leader' in game ? (
          <div class="end-card">
            <p class="end-title"><strong class={`team-${game.leader === 'A' ? 'a' : 'b'}-text`}>Vince {names[game.leader]}</strong>
              <span class="num end-score">{a} – {b}</span></p>
            <button type="button" class="primary" onClick={close}>{closeLabel}</button>
            <button type="button" class="link" onClick={undo}>Annulla l’ultimo gol</button>
          </div>
        ) : (
          <div class="dock-row">
            <div class="dock-side">
              <button type="button" class="undo" disabled={!last} onClick={undo}
                aria-label={last ? `Annulla l’ultimo gol (${names[last.team]})` : 'Annulla l’ultimo gol'}>
                Annulla<span class="goal-sub">{last ? `−1 ${last.team}` : '—'}</span>
              </button>
              <button type="button" class={`goal-small team-${theirs}`} onClick={() => tap(theirs)} aria-label={`Gol per ${names[theirs]}`}>
                Gol {theirs}<span class="goal-sub">{names[theirs]}</span>
              </button>
            </div>
            <button type="button" class={`goal team-${mine}`} onClick={() => tap(mine)} aria-label="Gol per la tua squadra">Gol</button>
          </div>
        )}
      </div>
    </section>
  );
}
