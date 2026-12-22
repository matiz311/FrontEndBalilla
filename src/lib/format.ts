import type {MatchStatus, Team} from './types';

/** Elo is stored in thousandths; the UI shows whole points (ratings) or one decimal (deltas). */
export function elo(milli: number): string {
  return Math.round(milli / 1000).toLocaleString('it-IT');
}

export function eloDelta(milli: number): string {
  const v = milli / 1000;
  const text = Math.abs(v).toLocaleString('it-IT', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  return v > 0 ? `+${text}` : v < 0 ? `−${text}` : '±0,0';
}

const dateFormat = new Intl.DateTimeFormat('it-IT', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'});
export const dateTime = (ms: number) => dateFormat.format(new Date(ms));

export function remaining(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((ms - now) / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${String(s % 60).padStart(2, '0')} s`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h} h ${m % 60} min` : `${Math.floor(h / 24)} giorni`;
}

export const statusLabel: Record<MatchStatus, string> = {
  invited: 'In attesa dei giocatori',
  paired: 'Roster parziale',
  pending: 'Dichiarazioni aperte',
  confirmed: 'Risultato confermato',
  contested: 'Senza consenso',
  expired: 'Scaduta',
  cancelled: 'Annullata',
  voided: 'Risultato annullato',
};

export const teamLabel = (t: Team) => `Squadra ${t}`;

export function scoreText(score: [number, number] | null): string {
  return score ? `${score[0]} – ${score[1]}` : '—';
}

/** Hex fingerprint grouped in blocks of four for side-by-side comparison on two screens. */
export function fingerprint(hex: string): string {
  return (hex.match(/.{1,4}/g) ?? []).join(' ');
}
