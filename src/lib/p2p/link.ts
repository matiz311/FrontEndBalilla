import {native} from '../platform';

// Only the setup uses HTTPS. STUN discovers an address, never relays the score.
export interface Link {
  readonly transport?: 'Bluetooth' | 'Nearby' | 'WebRTC';
  send(message: unknown): boolean;
  close(): void;
  readonly open: boolean;
  onOpen?: () => void;
  onMessage?: (message: unknown) => void;
  onClose?: () => void;
}

const GATHER_MS = 4000;
const MAX_MESSAGE = 64 * 1024;

export const p2pSupported = () => native || typeof RTCPeerConnection === 'function';

export class PeerLink implements Link {
  readonly transport = 'WebRTC';
  readonly pc = new RTCPeerConnection({iceServers: [{urls: 'stun:stun.cloudflare.com:3478'}]});
  // Negotiated channel with a fixed id: both sides create it, no in-band announcement is needed.
  readonly dc = this.pc.createDataChannel('balilla', {negotiated: true, id: 0, ordered: true});
  onOpen?: () => void;
  onMessage?: (message: unknown) => void;
  onClose?: () => void;
  private closed = false;
  get ended() { return this.closed; }

  constructor() {
    this.dc.onopen = () => { this.onOpen?.(); };
    this.dc.onmessage = e => {
      if (typeof e.data !== 'string' || e.data.length > MAX_MESSAGE) return;
      try { this.onMessage?.(JSON.parse(e.data)); } catch { /* ignore malformed messages */ }
    };
    this.dc.onclose = () => this.close();
    this.dc.onerror = () => this.close();
    this.pc.onconnectionstatechange = () => {
      if (['disconnected', 'failed', 'closed'].includes(this.pc.connectionState)) this.close();
    };
  }

  get open() { return !this.closed && this.dc.readyState === 'open'; }

  send(message: unknown): boolean {
    if (!this.open) return false;
    try { this.dc.send(JSON.stringify(message)); return true; } catch { this.close(); return false; }
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    try { this.dc.close(); } catch { /* already closed */ }
    try { this.pc.close(); } catch { /* already closed */ }
    this.onClose?.();
  }

  async localSdp(kind: 'offer' | 'answer'): Promise<string> {
    await this.pc.setLocalDescription(kind === 'offer' ? await this.pc.createOffer() : await this.pc.createAnswer());
    await new Promise<void>(resolve => {
      if (this.pc.iceGatheringState === 'complete') return resolve();
      const t = setTimeout(resolve, GATHER_MS);
      this.pc.addEventListener('icegatheringstatechange', () => {
        if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); resolve(); }
      });
    });
    const sdp = this.pc.localDescription?.sdp;
    if (!sdp || !/^a=candidate:/m.test(sdp)) throw new Error('no_candidates');
    return sdp;
  }
}
