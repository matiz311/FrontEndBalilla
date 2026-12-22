import {store} from './store';
import {takeFragmentToken, type TokenKind} from './fragment';

export type Route =
  | {name: 'home'} | {name: 'access'} | {name: 'play'} | {name: 'match'; matchId: string} | {name: 'invite'}
  | {name: 'history'; tab?: 'training'} | {name: 'leaderboard'} | {name: 'friends'} | {name: 'profile'} | {name: 'device'} | {name: 'shared'}
  | {name: 'friendly'} | {name: 'teams'} | {name: 'shop'} | {name: 'info'} | {name: 'privacy'} | {name: 'terms'}
  | {name: 'notFound'};

export function parse(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  const match = /^\/partita\/([A-Za-z0-9_-]{1,128})$/.exec(path);
  if (match) return {name: 'match', matchId: match[1]!};
  switch (path) {
    case '/': return {name: 'home'};
    case '/accesso': return {name: 'access'};
    case '/gioca': return {name: 'play'};
    case '/invito': return {name: 'invite'};
    case '/storico': return {name: 'history'};
    case '/storico/amichevoli': return {name: 'history', tab: 'training'};
    case '/classifica': return {name: 'leaderboard'};
    case '/amici': return {name: 'friends'};
    case '/profilo': return {name: 'profile'};
    case '/dispositivo': return {name: 'device'};
    case '/condiviso': return {name: 'shared'};
    case '/amichevole': return {name: 'friendly'};
    case '/squadre': return {name: 'teams'};
    case '/shop': return {name: 'shop'};
    case '/info': return {name: 'info'};
    case '/privacy': return {name: 'privacy'};
    case '/condizioni': return {name: 'terms'};
    default: return {name: 'notFound'};
  }
}

export function href(route: Route): string {
  switch (route.name) {
    case 'home': return '/';
    case 'access': return '/accesso';
    case 'play': return '/gioca';
    case 'match': return `/partita/${route.matchId}`;
    case 'invite': return '/invito';
    case 'history': return route.tab ? '/storico/amichevoli' : '/storico';
    case 'leaderboard': return '/classifica';
    case 'friends': return '/amici';
    case 'profile': return '/profilo';
    case 'device': return '/dispositivo';
    case 'shared': return '/condiviso';
    case 'friendly': return '/amichevole';
    case 'teams': return '/squadre';
    case 'shop': return '/shop';
    case 'info': return '/info';
    case 'privacy': return '/privacy';
    case 'terms': return '/condizioni';
    case 'notFound': return '/';
  }
}

/** Tokens taken from link fragments, kept in memory to complete the flow they belong to. */
export const tokens: Record<TokenKind, ReturnType<typeof store<string | null>>> = {
  pairing: store<string | null>(null),
  transfer: store<string | null>(null),
  share: store<string | null>(null),
};

/** Incremented at each link opened: screens keyed on it start over when the same link is opened again. */
export const visit = store(0);

const fragmentKinds: Partial<Record<Route['name'], TokenKind>> = {invite: 'pairing', device: 'transfer', shared: 'share'};

function captureFragment(route: Route): void {
  const kind = fragmentKinds[route.name];
  if (kind && location.hash) { tokens[kind].set(takeFragmentToken(kind)); visit.set(visit.get() + 1); }
  else if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
}

const initial = parse(location.pathname);
captureFragment(initial);
export const route = store<Route>(initial);

export function navigate(to: Route, {replace = false} = {}): void {
  const url = href(to);
  if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
  route.set(to);
  window.scrollTo(0, 0);
}

window.addEventListener('popstate', () => {
  const r = parse(location.pathname);
  captureFragment(r);
  route.set(r);
});

// Links opened while the app is already running (for example from a QR read by the system camera) only change the hash.
window.addEventListener('hashchange', () => {
  const r = parse(location.pathname);
  captureFragment(r);
  route.set(r);
});
