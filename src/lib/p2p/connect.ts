import {api, ApiError} from '../api';
import {authed} from '../hooks';
import {identity, seal, unseal} from './envelope';
import {native} from '../platform';
import type {BleLink} from '../../native/ble';
import type {NearbyLink} from '../../native/nearby';
import {PeerLink} from './link';
import type {LiveSession} from './session';

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
// The UI owns setup only. Once the hello/board exchange succeeds the session
// keeps the link across navigation. A lost peer remounts just its own connector.
export function connect(session: LiveSession, peer: string, status: (text: string, detail: string) => void) {
  const {matchId: match, me, role} = session;
  const host = role === 'hub';
  const ready = () => host ? session.snapshot().peers.includes(peer) : session.snapshot().hubOnline;
  let stopped = false;
  let radio: NearbyLink | BleLink | undefined;
  const stages = new Map<string, string>();
  let cycle = 0;
  const report = (route: string, stage: string, text = 'Collegamento automatico…') => {
    if (stopped) return;
    stages.set(route, stage);
    status(text, [`Tentativo ${cycle}`, ...Array.from(stages, ([k, v]) => k + ' · ' + v)].join('\n'));
  };
  let link: PeerLink | undefined;
  const active = () => !stopped && !ready() && !session.board.locked;

  async function attempt() {
    const {key, privateKey} = await identity();
    const deadline = Date.now() + 32000;
    let to: string | null = null, box: string | null = null;
    let polls = 0;
    while (active() && Date.now() < deadline) {
      if (!navigator.onLine || document.hidden) {
        report('WebRTC', 'in pausa', 'In attesa della rete.');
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
      if (++polls >= 4) report('WebRTC', 'attesa della risposta');
      await pause(polls < 5 ? 1500 : 5000);
    }
    if (active()) throw new Error('waiting');
  }

  // One permission request for the entire table. The creator opens the socket
  // and sends the invitation. The guest only listens for that particular table.
  async function proximity() {
    report('Android', 'verifica autorizzazioni');
    const nearby = await import('../../native/nearby');
    if (!active()) return;
    if (!await nearby.prepare()) { report('Android', 'permesso non disponibile'); return; }
    report('Android', 'autorizzato');
    // If only one device fails immediately it must keep Nearby active until
    // the other has finished its BLE window. Avoid disjoint discovery periods.
    const started = Date.now();
    for (const route of ['Bluetooth', 'Nearby']) {
      if (!active() || document.hidden) return;
      const progress = (stage: string) => report(route, stage);
      try {
        progress('avvio');
        const candidate = route === 'Bluetooth'
          ? new (await import('../../native/ble')).BleLink(progress)
          : new nearby.NearbyLink(match, me, peer, progress);
        if (!active()) return;
        radio = candidate;
        if (host) session.addGuest(candidate, peer);
        else session.setHub(candidate);
        const until = started + (route === 'Bluetooth' ? 20000 : 38000);
        const start = candidate.transport === 'Bluetooth'
          ? candidate.start(match, me, peer, host) : candidate.start(host);
        void start.catch(e => {
          if (candidate.ended || candidate.open) return;
          progress(e instanceof ApiError ? 'HTTP ' + e.status : 'avvio non riuscito');
          candidate.close();
        });
        while (active() && !candidate.ended && Date.now() < until) await pause(150);
        if (!active()) return;
        if (!candidate.ended) progress((stages.get(route) ?? '') + ' (tempo scaduto)');
        candidate.close();
      } catch {
        if (!active()) return;
        progress('non disponibile');
        radio?.close();
      }
      radio = undefined;
    }
  }

  async function run() {
    while (active() && !document.hidden && navigator.onLine) {
      cycle++;
      if (native) {
        try { await proximity(); } catch { report('Android', 'servizio non disponibile'); }
        if (!active()) return;
        if (document.hidden || !navigator.onLine) break;
      }
      report('WebRTC', 'avvio');
      let wait = Math.min(15000, 2000 * cycle);
      try { await attempt(); }
      catch (e) {
        if (!active()) return;
        link?.close();
        link = undefined;
        if (e instanceof ApiError && (e.status === 409 || e.status === 404 || e.status === 401)) {
          report('WebRTC', 'HTTP ' + e.status, 'Collegamento non disponibile per questa partita.');
          return;
        }
        if (e instanceof ApiError && e.status === 429) wait = 60000;
        const reason = e instanceof Error ? e.message : '';
        const reasonText = e instanceof ApiError ? 'HTTP ' + e.status
          : ['no_candidates', 'waiting', 'peer_changed', 'unreachable', 'invalid_description'].includes(reason)
            ? reason : 'negoziazione interrotta';
        report('WebRTC', reasonText, 'Riconnessione automatica…');
      }
      const until = Date.now() + wait;
      while (active() && Date.now() < until) await pause(500);
    }
    if (active() && !navigator.onLine) report('Rete', 'offline', 'In attesa della rete.');
  }
  let running = false;
  const resume = () => {
    if (running || !active() || document.hidden || !navigator.onLine) return;
    running = true;
    void run().finally(() => { running = false; });
  };
  window.addEventListener('online', resume);
  document.addEventListener('visibilitychange', resume);
  if (!navigator.onLine) report('Rete', 'offline', 'In attesa della rete.');
  resume();
  return () => {
    stopped = true;
    window.removeEventListener('online', resume);
    document.removeEventListener('visibilitychange', resume);
    if (!ready()) { radio?.close(); link?.close(); }
  };
}
