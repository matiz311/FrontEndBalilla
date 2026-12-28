// What the matches say about how the player is doing (ADR 0019). Computed on the phone; never touches the Elo.
import type {FriendlyMatch, HistoryItem, MatchSummary, PlayRole, PublicParticipant, Team} from './types';

export type Outcome = 'win' | 'loss' | 'draw';
export interface Tally {played: number; won: number; drawn: number; scored: number; conceded: number}
export interface Training extends Tally {form: Outcome[]; styles: [string, Tally][]; roles: [PlayRole, Tally][]}

type Played = Pick<FriendlyMatch, 'team' | 'score'>;
const goals = (f: Played): [number, number] => (f.team === 'A' ? f.score : [f.score[1], f.score[0]]);
export function outcome(f: Played): Outcome { const [m, t] = goals(f); return m > t ? 'win' : m < t ? 'loss' : 'draw'; }
const tally = (list: Played[]): Tally => list.reduce((r, f) => {
  const [m, t] = goals(f), o = outcome(f);
  return {played: r.played + 1, won: r.won + (o === 'win' ? 1 : 0), drawn: r.drawn + (o === 'draw' ? 1 : 0), scored: r.scored + m, conceded: r.conceded + t};
}, {played: 0, won: 0, drawn: 0, scored: 0, conceded: 0});
function split<K extends string, F extends Played>(list: F[], key: (f: F) => K | null | undefined): [K, Tally][] {
  const groups = new Map<K, F[]>();
  for (const f of list) { const k = key(f); if (k) groups.set(k, [...(groups.get(k) ?? []), f]); }
  return [...groups].map(([k, v]) => [k, tally(v)] as [K, Tally]).sort((a, b) => b[1].played - a[1].played);
}

const FORM = 10;
const formOf = (list: Played[]) => list.slice(0, FORM).map(outcome).reverse();

/** `list` newest first, as the service returns it; `form` is oldest to newest, the last ten. */
export function training(list: FriendlyMatch[]): Training {
  return {...tally(list), form: formOf(list), styles: split(list, f => f.style), roles: split(list, f => f.roles?.[0])};
}

// Expired, cancelled and voided matches are never listed (owner decision of 22/12/2026): the service keeps them.
const HIDDEN: ReadonlySet<MatchSummary['status']> = new Set(['expired', 'cancelled', 'voided']);
export const listed = (m: Pick<MatchSummary, 'status'>) => !HIDDEN.has(m.status);
export const counted = (h: Pick<HistoryItem, 'voided'>) => !h.voided;

export interface Rated extends Tally {form: Outcome[]; formats: ['Singolo' | 'Doppio', Tally][]; ratingMilli: number | null; formDeltaMilli: number}
/** The same picture for the matches that moved the Elo. A voided result counts for nothing. */
export function rated(list: HistoryItem[]): Rated {
  const valid = list.filter((h): h is HistoryItem & {score: [number, number]} => !h.voided && h.score !== null);
  return {...tally(valid), form: formOf(valid), formats: split(valid, h => (h.participants.length > 2 ? 'Doppio' : 'Singolo')),
    ratingMilli: valid[0]?.afterMilli ?? null, formDeltaMilli: valid.slice(0, FORM).reduce((n, h) => n + h.deltaMilli, 0)};
}
/** «Tu», «Tu e Luca» or the opponents. Without the player's own alias a doubles side keeps both names. */
export function ratedSide(m: {team: Team; participants: PublicParticipant[]}, side: 'mine' | 'theirs', me?: {alias: string; tag?: number} | null): string {
  const names = (ps: PublicParticipant[]) => ps.map(p => p.alias ?? 'Giocatore').join(' e ');
  if (side === 'theirs') return names(m.participants.filter(p => p.team !== m.team)) || 'Avversari';
  const mine = m.participants.filter(p => p.team === m.team);
  if (mine.length < 2) return 'Tu';
  const self = mine.findIndex(p => p.alias === me?.alias && (p.tag == null || me?.tag === undefined || p.tag === me.tag));
  return self < 0 ? names(mine) : `Tu e ${names(mine.filter((_, i) => i !== self))}`;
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
