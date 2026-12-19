import {api, ApiError} from '../api';
import {authed} from '../hooks';
import {identity, seal, unseal} from './envelope';
import {native} from '../platform';
import type {NearbyLink} from '../../native/nearby';
import {PeerLink} from './link';
import type {LiveSession} from './session';

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const waiting = 'Collegamento automatico in corso…';
const pathError = 'Nessun percorso diretto. Prova la stessa rete Wi-Fi o un hotspot condiviso.';

// The UI owns setup only. Once the hello/board exchange succeeds the session
// keeps the link across navigation. A lost peer remounts just its own connector.
export function connect(session: LiveSession, peer: string, status: (text: string, retry?: boolean) => void) {
  const {matchId: match, me, role} = session;
  const host = role === 'hub';
  const ready = () => host ? session.snapshot().peers.includes(peer) : session.snapshot().hubOnline;
  let stopped = false;
  let radio: NearbyLink | undefined;
  let link: PeerLink | undefined;
  const active = () => !stopped && !ready() && !session.board.locked;

  async function attempt() {
    const {key, privateKey} = await identity();
    const deadline = Date.now() + 32000;
    let to: string | null = null, box: string | null = null;
    let polls = 0;
    while (active() && Date.now() < deadline) {
      if (!navigator.onLine || document.hidden) {
        status('In attesa della rete e della partita aperta.');
        await pause(1500);
        continue;
      }
      const remote = await authed(token => api.signal(token, match, peer, key, box ? to : null, box));
      if (!active()) return;
      if (to && remote.key !== to) {
        // The guest may have restarted while the previous key was still visible.
        link?.close();
        link = undefined;
        to = box = null;
        polls = 0;
      } else if (to) {
        // A successful POST stores the offer until expiry. Poll with the public key only.
        box = null;
      }
      if (remote.key && host && !link) {
        link = new PeerLink();
        session.addGuest(link, peer);
        const sdp = await link.localSdp('offer');
        to = remote.key;
        box = await seal(to, {match, from: me, peer, kind: 'offer'}, sdp);
        continue;
      }
      if (remote.key && remote.box && (!host || link)) {
        const kind = host ? 'answer' : 'offer';
        const sdp = await unseal(privateKey, {match, from: peer, peer: me, kind}, remote.box);
        if (!active()) return;
        if (host) {
          await link!.pc.setRemoteDescription({type: kind, sdp});
        } else {
          link = new PeerLink();
          session.setHub(link);
          await link.pc.setRemoteDescription({type: kind, sdp});
          const answer = await link.localSdp('answer');
          const target = remote.key;
          const reply = await seal(target, {match, from: me, peer, kind: 'answer'}, answer);
          if (!active()) return;
          const receipt = await authed(token => api.signal(token, match, peer, key, target, reply));
          if (receipt.key !== target) throw new Error('peer_changed');
        }
        const until = Date.now() + 12000;
        while (active() && !link!.ended && Date.now() < until) await pause(200);
        if (active()) throw new Error('unreachable');
        return;
      }
      if (++polls >= 4) status('Tenete aperta la partita su entrambi i telefoni.');
      await pause(polls < 5 ? 1500 : 5000);
    }
    if (active()) throw new Error('waiting');
  }

  async function proximity() {
    status('Ricerca dei dispositivi vicini…');
    const nearby = await import('../../native/nearby');
    if (!active() || !await nearby.prepare() || !active()) return;
    radio = new nearby.NearbyLink(match, me, peer);
    if (host) session.addGuest(radio, peer);
    else session.setHub(radio);
    const until = Date.now() + 22000;
    await radio.start(host);
    while (active() && !radio.ended && Date.now() < until) await pause(200);
  }

  async function run() {
    if (native) {
      try { await proximity(); } catch { /* Continue with ICE on unsupported phones. */ }
      if (!active()) return;
      radio?.close();
      radio = undefined;
    }
    for (let retry = 0; active() && retry < 3; retry++) {
      status(native ? 'Dispositivi vicini non disponibili. Provo WebRTC…' : waiting);
      try { await attempt(); }
      catch (e) {
        if (!active()) return;
        link?.close();
        link = undefined;
        const last = retry === 2;
        if (e instanceof ApiError) {
          if (e.status === 409) { status('Partita scaduta o già firmata.'); return; }
          if (e.status === 404) { status('Collegamento automatico non disponibile per questa partita.'); return; }
          status(e.status === 429 ? 'Troppe richieste. Attendi un minuto.' : 'Servizio di collegamento non raggiungibile.', last);
        } else {
          const reason = e instanceof Error ? e.message : '';
          status(reason === 'unreachable' || reason === 'no_candidates' ? pathError
            : reason === 'waiting' || reason === 'peer_changed' ? 'In attesa dell’altro telefono.'
            : 'Scambio dei dati di connessione fallito. Verifica la versione dell’app su entrambi i telefoni.', last);
        }
        if (!last) await pause(e instanceof ApiError && e.status === 429 ? 60000 : 2500 * (retry + 1));
      }
    }
  }
  let running = false;
  const resume = () => {
    if (running || !active() || document.hidden || !navigator.onLine) return;
    running = true;
    void run().finally(() => { running = false; });
  };
  window.addEventListener('online', resume);
  document.addEventListener('visibilitychange', resume);
  if (!navigator.onLine) status('In attesa della rete.');
  resume();
  return () => {
    stopped = true;
    window.removeEventListener('online', resume);
    document.removeEventListener('visibilitychange', resume);
    if (!ready()) { radio?.close(); link?.close(); }
  };
}
