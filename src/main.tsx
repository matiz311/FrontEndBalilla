import {render} from 'preact';
import {App} from './app';
import {startUpdates} from './lib/updates';
import './styles.css';

// PR previews only: synthetic in-tab backend, never in production builds.
if (import.meta.env.VITE_BALILLA_PREVIEW === '1') (await import('./preview/mock')).install();

render(<App />, document.getElementById('app')!);

// Service worker and in-app updates (src/lib/updates.ts, src/sw/sw-template.js).
startUpdates();
