import {useEffect, useState} from 'preact/hooks';
import {alertsOf, onAlertsSeen, saveSeen, seenAlerts, type Alert} from '../lib/alerts';
import {changeContact, social, syncSocial} from '../lib/social';
import {navigate, route} from '../lib/router';
import {useStore} from '../lib/store';
import {Icon} from './icons';
import {Busy, Message, useAction} from './ui';

const POLL_MS = 20_000;
const playing = () => ['match', 'friendly'].includes(route.get().name);

/**
 * Notices while the app is open (owner, 22/12/2026): before, a friend request showed up only by changing screen. One read
 * every 20 seconds, only with the app in the foreground and outside a match; the service answers with a few bytes when nothing changed.
 */
export function Alerts({account}: {account: string}) {
  const list = useStore(social), here = useStore(route);
  const [seen, setSeen] = useState(() => seenAlerts(account));
  useEffect(() => {
    // Never while a scoreboard may be on screen: a match makes no social reads (docs/HUMAN_TESTING.md).
    const check = () => { if (!playing() && !document.hidden && navigator.onLine) void syncSocial(true).catch(() => undefined); };
    check();
    const timer = setInterval(check, POLL_MS);
    document.addEventListener('visibilitychange', check);
    addEventListener('online', check);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); removeEventListener('online', check); };
  }, []);

  const waiting = alertsOf(list);
  const fresh = waiting.filter(a => !seen.has(a.key));
  const close = (keys: string[]) => {
    const next = new Set([...seen, ...keys]);
    setSeen(next); saveSeen(account, next, waiting); onAlertsSeen.fn?.(keys);
  };
  // Already looking at it: no notice needed. During a match nothing covers the scoreboard; it waits for the end.
  const there = fresh.filter(a => (a.matchId && here.name === 'match' && here.matchId === a.matchId) || (a.kind === 'request' && here.name === 'friends')).map(a => a.key);
  useEffect(() => { if (there.length) close(there); }, [there.join()]);
  const shown = here.name === 'match' || here.name === 'friendly' ? undefined : fresh.find(a => !there.includes(a.key));
  useEffect(() => { if (shown) navigator.vibrate?.([60, 60, 60]); }, [shown?.key]);
  const accept = useAction(async (a: Alert) => { await changeContact(a.who, 'accept'); close([a.key]); });
  if (!shown) return null;
  const go = () => { close([shown.key]); navigate(shown.kind === 'request' ? {name: 'friends'} : shown.kind === 'table' || shown.kind === 'declined' ? {name: 'match', matchId: shown.matchId!} : {name: 'play'}); };
  const game = shown.format === '2v2' ? 'un doppio' : 'un singolo';
  return (
    <aside class="alert-bar" role="alert" aria-label="Avviso">
      <div class="alert-in">
        <Icon name={shown.kind === 'request' ? 'friends' : 'play'} />
        <p><strong>{shown.who}</strong> {shown.kind === 'request' ? 'ti chiede l’amicizia' : shown.kind === 'table' ? `ha iniziato ${game} con te` : shown.kind === 'declined' ? 'ha rifiutato l’invito' : `ti invita a ${game}`}</p>
        <div class="alert-actions">
          {shown.kind === 'request' && <Busy busy={accept.busy} class="primary" onClick={() => void accept.run(shown)}>Accetta</Busy>}
          <button type="button" class={shown.kind === 'request' ? 'secondary' : 'primary'} onClick={go}>{shown.kind === 'request' ? 'Vedi' : shown.kind === 'table' ? 'Segna i tuoi gol' : 'Apri'}</button>
          <button type="button" class="link" aria-label="Chiudi l’avviso" onClick={() => close([shown.key])}>Più tardi</button>
        </div>
        <Message error={accept.error} />
      </div>
    </aside>
  );
}
