import {api} from './api';
import {session} from './session';
import type {Page, HistoryItem, MatchSummary, Profile} from './types';

// One in-memory entry per view, bound to the current session. No HTTP cache,
// persistent storage, drafts, invites or match details.
export function latest<T>(ttl: number) {
  let entry: {token: string; until: number; value: Promise<T>} | undefined;
  return {
    peek(token: string, now = Date.now()) {
      return entry?.token === token && now < entry.until ? entry.value : undefined;
    },
    clear() { entry = undefined; },
    read(token: string, fetch: () => Promise<T>, now = Date.now()): Promise<T> {
      if (entry?.token === token && now < entry.until) return entry.value;
      const value = fetch();
      entry = {token, until: now + ttl, value};
      void value.catch(() => { if (entry?.value === value) entry = undefined; });
      return value;
    },
  };
}

const profile = latest<Profile>(5 * 60_000);
const matches = latest<Page<MatchSummary>>(20_000);
const history = latest<Page<HistoryItem>>(60_000);
// An open singles invite can only belong to the creator. A different
// authenticated alias rules out membership without probing the match.
export async function otherCreator(alias: string | null) {
  const token = session.get()?.sessionToken;
  if (!alias || !token) return false;
  const cached = await profile.peek(token)?.catch(() => undefined);
  return !!cached && cached.alias !== alias && token === session.get()?.sessionToken;
}

export const myProfile = (t: string) => profile.read(t, () => api.profile(t));
export const myMatches = (t: string) => matches.read(t, () => api.myMatches(t, null, 20));
export const myHistory = (t: string) => history.read(t, () => api.myHistory(t, null, 20));

export function invalidateMatches(rating = false) {
  matches.clear();
  if (rating) history.clear();
}

export function forgetViews() {
  profile.clear();
  invalidateMatches(true);
}
session.subscribe(forgetViews);
