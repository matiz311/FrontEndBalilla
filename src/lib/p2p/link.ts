import {compact, decode, encode, toSdp} from './sdp';

// One direct, encrypted channel between two phones of the same table (ADR 0006): WebRTC data channel (DTLS + SCTP)
// with no ICE server at all, so no third party sees or relays the traffic, nor helps the phones find each other.
// The phones must reach each other on the local network (same Wi-Fi or the hotspot of one of them).

export interface Link {
  send(message: unknown): boolean;
  close(): void;
  readonly open: boolean;
  onOpen?: () => void;
  onMessage?: (message: unknown) => void;
  onClose?: () => void;
}

const GATHER_MS = 4000;
// The phone that answered waits for its answer to be scanned; the one that scanned it only for the connection.
const ANSWER_WAIT_MS = 5 * 60_000;
const CONNECT_MS = 20_000;
const MAX_MESSAGE = 64 * 1024;

export const p2pSupported = () => typeof RTCPeerConnection === 'function';

class PeerLink implements Link {
  readonly pc = new RTCPeerConnection({iceServers: []});
  // Negotiated channel with a fixed id: both sides create it, no in-band announcement is needed.
  readonly dc = this.pc.createDataChannel('balilla', {negotiated: true, id: 0, ordered: true});
  onOpen?: () => void;
  onMessage?: (message: unknown) => void;
  onClose?: () => void;
  private closed = false;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.dc.onopen = () => { this.clearTimer(); this.onOpen?.(); };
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
    this.clearTimer();
    try { this.dc.close(); } catch { /* already closed */ }
    try { this.pc.close(); } catch { /* already closed */ }
    this.onClose?.();
  }

  /** After the remote description: gives up if the channel does not open in time (other network, client isolation). */
  armTimeout(ms: number) { this.clearTimer(); this.timer = setTimeout(() => { if (!this.open) this.close(); }, ms); }
  private clearTimer() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } }

  async localCode(kind: 'offer' | 'answer', matchId: string): Promise<string> {
    await this.pc.setLocalDescription(kind === 'offer' ? await this.pc.createOffer() : await this.pc.createAnswer());
    await new Promise<void>(resolve => {
      if (this.pc.iceGatheringState === 'complete') return resolve();
      const t = setTimeout(resolve, GATHER_MS);
      this.pc.addEventListener('icegatheringstatechange', () => {
        if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); resolve(); }
      });
    });
    const c = compact(this.pc.localDescription!.sdp, kind, matchId);
    if (!c.candidates.length) throw new Error('no_candidates');
    return encode(c);
  }
}

/** Phone that created the match: shows the offer, then reads the other phone's answer. */
export async function createOffer(matchId: string): Promise<{code: string; link: Link; accept(answer: string): Promise<void>}> {
  const link = new PeerLink();
  try {
    const code = await link.localCode('offer', matchId);
    return {
      code, link,
      async accept(answer: string) {
        const c = decode(answer, 'answer', matchId);
        await link.pc.setRemoteDescription({type: 'answer', sdp: toSdp(c)});
        link.armTimeout(CONNECT_MS);
      },
    };
  } catch (e) { link.close(); throw e; }
}

/** Phone that joined: reads the offer and shows its answer. */
export async function answerOffer(offer: string, matchId: string): Promise<{code: string; link: Link}> {
  const c = decode(offer, 'offer', matchId);
  const link = new PeerLink();
  try {
    await link.pc.setRemoteDescription({type: 'offer', sdp: toSdp(c)});
    const code = await link.localCode('answer', matchId);
    link.armTimeout(ANSWER_WAIT_MS);
    return {code, link};
  } catch (e) { link.close(); throw e; }
}
