import type {ComponentChildren} from 'preact';
import {useCallback, useEffect, useRef, useState} from 'preact/hooks';
import {errorMessage} from '../lib/errors';
import {navigate, type Route, href} from '../lib/router';
import {shown} from '../lib/theme';
import {TableMan} from './TableMan';
import {Crest} from './ThemeArt';
import {useStore} from '../lib/store';
import {Icon} from './icons';

export function Link({to, children, class: cls, current, label}: {to: Route; children: ComponentChildren; class?: string; current?: boolean; label?: string}) {
  return (
    <a href={href(to)} class={cls} aria-current={current ? 'page' : undefined} aria-label={label} onClick={e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(to);
    }}>{children}</a>
  );
}

/** `onBack` is for a view inside the same screen (an editor, a list): it goes back without changing the route. */
export function Screen({title, children, back, onBack}: {title: string; children: ComponentChildren; back?: Route; onBack?: () => void}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const {kit, crest} = useStore(shown);
  useEffect(() => { document.title = `${title} · Balilla`; heading.current?.focus(); }, [title]);
  return (
    <section class="screen">
      <header class="screen-head">
        {back && <Link to={back} class="back" label="Indietro"><Icon name="back" /></Link>}
        {!back && onBack && <button type="button" class="back" aria-label="Indietro" onClick={onBack}><Icon name="back" /></button>}
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
        {crest ? <Crest svg={crest} size={44} /> : kit && <TableMan kit={kit} size={36} />}
      </header>
      {children}
    </section>
  );
}

/** Announced message (error or status). */
export function Message({error, info}: {error?: unknown; info?: string | null}) {
  if (error) return <p class="error" role="alert">{errorMessage(error)}</p>;
  if (info) return <p class="info" role="status">{info}</p>;
  return null;
}

/** Runs one action at a time: blocks double submission and keeps the error for display. */
export function useAction<A extends unknown[]>(fn: (...args: A) => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const running = useRef(false);
  const run = useCallback(async (...args: A) => {
    if (running.current) return;
    running.current = true; setBusy(true); setError(null);
    try { await fn(...args); } catch (e) { setError(e); } finally { running.current = false; setBusy(false); }
  }, [fn]);
  return {run, busy, error, setError};
}

export function Busy({busy, children, ...props}: {busy: boolean; children: ComponentChildren} & Record<string, unknown>) {
  return <button type="button" {...props} disabled={busy || (props.disabled as boolean)} aria-busy={busy}>{busy ? 'Attendere…' : children}</button>;
}

export function Copy({text, label = 'Copia'}: {text: string; label?: string}) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" class="secondary" onClick={async () => {
      try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { setDone(false); }
    }}>{done ? 'Copiato' : label}</button>
  );
}

/**
 * System share sheet: Android's in the app (the WebView has no Web Share), the browser's on the PWA. Where there is no
 * share sheet it renders nothing, because every caller already shows «Copia link» next to it.
 */
export function ShareButton({url, title}: {url: string; title: string}) {
  if (import.meta.env.VITE_NATIVE === '1') {
    const share = async () => (await import('@capacitor/share')).Share.share({title, url, dialogTitle: title}).catch(() => undefined);
    return <button type="button" onClick={() => void share()}>Condividi</button>;
  }
  if (typeof navigator.share === 'function') {
    return <button type="button" onClick={() => navigator.share({title, url}).catch(() => undefined)}>Condividi</button>;
  }
  return null;
}

export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), intervalMs); return () => clearInterval(t); }, [intervalMs]);
  return now;
}

export function useOnline(): boolean {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true), down = () => setOnline(false);
    addEventListener('online', up); addEventListener('offline', down);
    return () => { removeEventListener('online', up); removeEventListener('offline', down); };
  }, []);
  return online;
}

/** Calls fn when the page returns to the foreground or the network comes back. */
export function useRefreshOnResume(fn: () => void) {
  useEffect(() => {
    const vis = () => { if (document.visibilityState === 'visible') fn(); };
    document.addEventListener('visibilitychange', vis);
    addEventListener('online', fn);
    return () => { document.removeEventListener('visibilitychange', vis); removeEventListener('online', fn); };
  }, [fn]);
}
