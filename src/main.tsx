import {render} from 'preact';
import {App} from './app';
import {startUpdates} from './lib/updates';
import './styles.css';

render(<App />, document.getElementById('app')!);

// Service worker and in-app updates (src/lib/updates.ts, src/sw/sw-template.js).
startUpdates();
