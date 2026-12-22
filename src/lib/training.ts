// What the friendly matches say about how the player is doing (ADR 0019). Computed on the phone; never touches the Elo.
import type {FriendlyMatch, PlayRole} from './types';

export type Outcome = 'win' | 'loss' | 'draw';
export interface Tally {played: number; won: number; drawn: number; scored: number; conceded: number}
export interface Training extends Tally {form: Outcome[]; styles: [string, Tally][]; roles: [PlayRole, Tally][]}

const goals = (f: FriendlyMatch): [number, number] => (f.team === 'A' ? f.score : [f.score[1], f.score[0]]);
export function outcome(f: FriendlyMatch): Outcome { const [m, t] = goals(f); return m > t ? 'win' : m < t ? 'loss' : 'draw'; }
const tally = (list: FriendlyMatch[]): Tally => list.reduce((r, f) => {
  const [m, t] = goals(f), o = outcome(f);
  return {played: r.played + 1, won: r.won + (o === 'win' ? 1 : 0), drawn: r.drawn + (o === 'draw' ? 1 : 0), scored: r.scored + m, conceded: r.conceded + t};
}, {played: 0, won: 0, drawn: 0, scored: 0, conceded: 0});
function split<K extends string>(list: FriendlyMatch[], key: (f: FriendlyMatch) => K | null | undefined): [K, Tally][] {
  const groups = new Map<K, FriendlyMatch[]>();
  for (const f of list) { const k = key(f); if (k) groups.set(k, [...(groups.get(k) ?? []), f]); }
  return [...groups].map(([k, v]) => [k, tally(v)] as [K, Tally]).sort((a, b) => b[1].played - a[1].played);
}

/** `list` newest first, as the service returns it; `form` is oldest to newest, the last ten. */
export function training(list: FriendlyMatch[]): Training {
  return {...tally(list), form: list.slice(0, 10).map(outcome).reverse(), styles: split(list, f => f.style), roles: split(list, f => f.roles?.[0])};
}
export const percent = (t: Pick<Tally, 'played' | 'won'>) => (t.played ? Math.round((t.won * 100) / t.played) : 0);
export const average = (n: number, played: number) => (played ? (n / played).toLocaleString('it-IT', {maximumFractionDigits: 1}) : '–');

/** «Tu e Luca», or the team's name when it has one. */
export function friendlySide(f: Pick<FriendlyMatch, 'format' | 'names' | 'teamNames'>, side: 'mine' | 'theirs'): string {
  const named = f.teamNames?.[side === 'mine' ? 0 : 1];
  if (named) return named;
  const [mate, ...opp] = f.format === '2v2' ? f.names : ['', ...f.names];
  if (side === 'mine') return f.format === '2v2' && mate ? `Tu e ${mate}` : 'Tu';
  return opp.filter(Boolean).join(' e ') || 'Avversari';
}
