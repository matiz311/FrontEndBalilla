import {store} from './store';
import type {MatchDetail} from './types';

// Only a table freshly created on this phone can skip the initial roster
// poll. On re-entry an invite may have been issued on another device.
export const beforeInvite = store<string | null>(null);

const MINUTE = 60_000;
type State = Pick<MatchDetail, 'status' | 'expiresAt' | 'submittedByMe'>;

// A connected table already has a heartbeat and receives change hints.
// Wake once at the server deadline even if there are no more peer events.
export function nextRead(m: State, linked: boolean, failures: number, now: number, unshared = false): number | null {
  if (m.status !== 'pending' && m.status !== 'invited' && m.status !== 'paired') return null;
  const left = m.expiresAt - now;
  const interval = m.status === 'pending' ? 15_000 : 5_000;
  if (failures) return Math.min(interval * 2 ** Math.min(failures, 4), MINUTE);
  if (left <= 0) return 30_000;
  if (unshared && m.status === 'invited') return left + 1000;
  if (m.status === 'pending' && linked && !m.submittedByMe) return left + 1000;
  return Math.min(left + 1000, interval);
}

// Renew only for real play near the end of the inactivity window. Opening
// the screen, a heartbeat, or leaving an idle table open never extends it.
export function needsRenewal(m: State, now: number, lastAttempt: number, locked: boolean): boolean {
  const left = m.expiresAt - now;
  return m.status === 'pending' && !m.submittedByMe && !locked &&
    left > 0 && left <= 5 * MINUTE && now - lastAttempt >= 30_000;
}
