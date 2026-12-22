import type {ComponentChildren} from 'preact';
import {useEffect, useState} from 'preact/hooks';
import type {Team} from '../lib/types';
import {Icon} from './icons';
import {Goals, Rod, Tens} from './LiveScore';

// The phone as the table's scoreboard (owner, 22/12/2026; ADR 0019): the screen is split in two equal halves, one per
// team, each with its own «Gol» at the outer edge, for whoever stands on that side of the table. The strip in the middle
// holds what belongs to both. In landscape the halves sit left and right.
export interface DuelSide {
  team: Team; name: string; detail?: string | null; value: number;
  /** Accessible name of the button. */ label: string;
  onGoal: (() => void) | null;
  /** Shown instead of the button when this side scores from its own phone. */ elsewhere?: string | null;
}
const FLIP = 'balilla.duel.flip';
const readFlip = () => { try { return localStorage.getItem(FLIP) === '1'; } catch { return false; } };

export function DuelBoard({theirs, mine, chip, undo, children}: {
  theirs: DuelSide; mine: DuelSide; chip: string | null;
  undo: {label: string; sub: string; run: (() => void) | null}; children?: ComponentChildren;
}) {
  // Facing players read their half the right way up: the choice stays on this phone.
  const [flip, setFlip] = useState(readFlip);
  const turn = () => { const v = !flip; setFlip(v); try { localStorage.setItem(FLIP, v ? '1' : '0'); } catch { /* storage off */ } };
  useEffect(() => {
    document.body.classList.add('in-duel');
    window.scrollTo(0, 0);
    // A scoreboard that goes dark is no scoreboard: the screen stays on while it is shown, where the phone allows it.
    let lock: {release(): Promise<void>} | null = null, gone = false;
    const hold = () => {
      if (document.visibilityState !== 'visible') return;
      void (navigator as {wakeLock?: {request(t: 'screen'): Promise<{release(): Promise<void>}>}}).wakeLock?.request('screen')
        .then(l => { if (gone) void l.release(); else lock = l; }, () => undefined);
    };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => { gone = true; document.body.classList.remove('in-duel'); document.removeEventListener('visibilitychange', hold); void lock?.release().catch(() => undefined); };
  }, []);
  return (
    <div class={`duel${flip ? ' flip' : ''}`} role="group" aria-label="Segnapunti dei due lati">
      <Half side={theirs} place="far" />
      <div class="duel-mid">
        <button type="button" class="undo" disabled={!undo.run} aria-label={undo.label} onClick={() => undo.run?.()}>
          <Icon name="undo" size={20} /><span>Annulla<span class="goal-sub">{undo.sub}</span></span></button>
        {chip ? <span class="chip-state">{chip}</span> : <span class="ball" aria-hidden="true" />}
        <button type="button" class="turn" aria-pressed={flip} aria-label="Gira il lato degli avversari verso di loro" onClick={turn}>
          <Icon name="versus" size={20} /><span>Gira</span></button>
      </div>
      <Half side={mine} place="near" />
      {children}
    </div>
  );
}

function Half({side, place}: {side: DuelSide; place: 'far' | 'near'}) {
  return (
    <section class={`duel-half ${place} team-${side.team}`} aria-label={side.name}>
      <div class="duel-score">
        <p class="duel-name"><strong class="ellipsis">{side.name}</strong>{side.detail && <span class="sub ellipsis">{side.detail}</span>}</p>
        <Goals team={side.team} value={side.value} />
        <Tens team={side.team} value={side.value} />
        <Rod team={side.team} value={side.value} />
      </div>
      {side.elsewhere ? <p class="duel-elsewhere"><Icon name="device" size={20} />{side.elsewhere}</p>
        : <button type="button" class={`goal team-${side.team}`} disabled={!side.onGoal} aria-label={side.label} onClick={() => side.onGoal?.()}>Gol</button>}
    </section>
  );
}
