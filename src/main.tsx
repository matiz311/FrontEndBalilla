import {render} from 'preact';
import {App} from './app';
import './styles.css';

render(<App />, document.getElementById('app')!);

// The service worker caches static assets only; /v1 always goes to the network (public/sw.js).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js', {scope: '/'}).catch(() => undefined); });
}
