import {registerPlugin, type PluginListenerHandle} from '@capacitor/core';
import {api} from '../lib/api';
import {authed} from '../lib/hooks';
import type {Link} from '../lib/p2p/link';
import {radioName, verifyRadio} from '../lib/p2p/proximity';

type Event = {id: string; event: 'challenge' | 'open' | 'message' | 'closed'; value?: string};
interface Radio {
  addListener(name: 'radio', listener: (event: Event) => void): Promise<PluginListenerHandle>;
  prepare(): Promise<{granted: boolean}>;
  begin(args: {id: string; me: string; peer: string; host: boolean}): Promise<void>;
  confirm(args: {id: string; proof: string}): Promise<void>;
  transmit(args: {id: string; message: string}): Promise<void>;
  end(args: {id: string}): Promise<void>;
}

const radio = registerPlugin<Radio>('BalillaNearby');
const links = new Map<string, NearbyLink>();
let prepared: Promise<boolean> | undefined;
export function prepare() {
  // One permission dialog even when all three guests join at the same time.
  return prepared ??= radio.addListener('radio', e => links.get(e.id)?.receive(e))
    .then(() => radio.prepare()).then(p => p.granted).catch(() => false);
}

export class NearbyLink implements Link {
  readonly transport = 'Nearby';
  private readonly id = crypto.randomUUID();
  open = false;
  ended = false;
  onOpen?: () => void;
  onMessage?: (message: unknown) => void;
  onClose?: () => void;

  constructor(private match: string, private me: string, private peer: string, private progress: (stage: string) => void) {}

  async start(host: boolean) {
    const me = await radioName(this.match, this.me);
    const peer = await radioName(this.match, this.peer);
    if (this.ended) return;
    links.set(this.id, this);
    this.progress(host ? 'annuncio del tavolo' : 'ricerca del tavolo');
    await radio.begin({id: this.id, me, peer, host});
  }

  private async check(proof: string) {
    this.progress('verifica del dispositivo');
    const ok = await verifyRadio(this.match, this.me, this.peer, proof,
      (key, to, box) => authed(token => api.signal(token, this.match, this.peer, key, to, box)),
      () => !this.ended);
    if (ok && !this.ended) await radio.confirm({id: this.id, proof});
    else { this.progress('verifica non riuscita'); this.close(); }
  }

  receive({event, value}: Event) {
    if (this.ended) return;
    if (event === 'closed') {
      this.progress(value && /^[a-z_0-9-]{1,28}$/.test(value) ? value : 'disconnesso');
      this.close();
    }
    else if (event === 'challenge' && value) void this.check(value).catch(() => this.close());
    else if (event === 'open') { this.progress('attesa del tabellone'); this.open = true; this.onOpen?.(); }
    else if (event === 'message' && this.open && value) {
      try { this.onMessage?.(JSON.parse(value)); } catch { this.close(); }
    } else this.close();
  }

  send(message: unknown) {
    if (!this.open) return false;
    void radio.transmit({id: this.id, message: JSON.stringify(message)}).catch(() => this.close());
    return true;
  }

  close() {
    if (this.ended) return;
    this.ended = true;
    this.open = false;
    if (links.delete(this.id)) void radio.end({id: this.id}).catch(() => undefined);
    this.onClose?.();
  }
}
