import {registerPlugin, type PluginListenerHandle} from '@capacitor/core';
import {api} from '../lib/api';
import {authed} from '../lib/hooks';
import {frames, newChannel, readChannel} from '../lib/p2p/ble-frames';
import {identity, seal, unseal} from '../lib/p2p/envelope';
import type {Link} from '../lib/p2p/link';

type Event = {id: string; event: 'advertising' | 'found' | 'open' | 'frame' | 'closed'; value: string};
interface Ble {
  addListener(name: 'ble', listener: (event: Event) => void): Promise<PluginListenerHandle>;
  start(args: {id: string; uuid: string; host: boolean; psm?: number}): Promise<{psm: number}>;
  write(args: {id: string; frame: string}): Promise<void>;
  end(args: {id: string}): Promise<void>;
}

const ble = registerPlugin<Ble>('BalillaBle');
const links = new Map<string, BleLink>();
let listening: Promise<PluginListenerHandle> | undefined;
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class BleLink implements Link {
  readonly transport = 'Bluetooth';
  private readonly id = crypto.randomUUID();
  private codec?: ReturnType<typeof frames>;
  private sending = Promise.resolve();
  private receiving = Promise.resolve();
  open = false;
  ended = false;
  onOpen?: () => void;
  onMessage?: (message: unknown) => void;
  onClose?: () => void;

  constructor(private progress: (stage: string) => void) {}

  async start(match: string, me: string, peer: string, host: boolean) {
    await (listening ??= ble.addListener('ble', e => links.get(e.id)?.receive(e)));
    const {key, privateKey} = await identity();
    if (this.ended) return;
    links.set(this.id, this);
    const uuid = crypto.randomUUID();
    let psm = 0;
    if (host) {
      this.progress('avvio del tavolo');
      psm = (await ble.start({id: this.id, uuid, host})).psm;
    } else this.progress('attesa del tavolo');
    let target: string | null = null, box: string | null = null;
    const waitingSince = Date.now();
    // Keep checking for a fresh guest key until the stream opens. The slot may
    // initially contain a previous attempt. Never publish an address or key in clear.
    for (let poll = 0; !this.ended && !this.open && poll < 14; poll++) {
      const remote = await authed(token => api.signal(token, match, peer, key, box ? target : null, box));
      if (this.ended || this.open) return;
      box = null;
      if (host && remote.key && remote.key !== target) {
        target = remote.key;
        const offer = newChannel(uuid, psm);
        this.codec = frames(offer, true);
        box = await seal(target, {match, from: me, peer, kind: 'ble'}, JSON.stringify(offer));
        this.progress('invito di collegamento');
        continue;
      }
      // A creator that cannot advertise will not send an invitation. Switch
      // early, leaving the full scan window for a device that has received one.
      if (!host && !remote.box && Date.now() - waitingSince >= 9000) {
        this.fail('nessun annuncio');
        return;
      }
      if (!host && remote.box && remote.key) {
        const offer = readChannel(await unseal(privateKey, {match, from: peer, peer: me, kind: 'ble'}, remote.box));
        if (this.ended) return;
        this.codec = frames(offer, false);
        this.progress('ricerca del tavolo');
        await ble.start({id: this.id, host, uuid: offer.uuid, psm: offer.psm});
        return;
      }
      // Once the encrypted offer has been published, the socket opening is
      // reported locally. Only recheck for a replaced guest key occasionally.
      await delay(host && target ? 4500 : poll < 3 ? 2000 : 2500);
    }
  }

  receive({event, value}: Event) {
    if (this.ended) return;
    if (event === 'advertising') this.progress('tavolo visibile');
    else if (event === 'found') this.progress('tavolo trovato');
    else if (event === 'open' && this.codec) {
      this.open = true;
      this.progress('verifica del primo tabellone');
      this.onOpen?.();
    } else if (event === 'frame' && this.open) {
      this.receiving = this.receiving.then(async () => {
        if (this.ended) return;
        const message = await this.codec!.decode(value);
        if (!this.ended) this.onMessage?.(message);
      }).catch(() => this.fail('verifica messaggio'));
    } else this.fail(event === 'closed' && /^[a-z_0-9]{1,24}$/.test(value) ? value : 'ordine messaggi');
  }

  send(message: unknown) {
    if (!this.open) return false;
    this.sending = this.sending.then(async () => {
      if (this.ended) return;
      const frame = await this.codec!.encode(message);
      if (!this.ended) await ble.write({id: this.id, frame});
    }).catch(() => this.fail('invio'));
    return true;
  }

  fail(stage: string) {
    if (this.ended) return;
    this.progress(stage);
    this.close();
  }

  close() {
    if (this.ended) return;
    this.ended = true;
    this.open = false;
    if (links.delete(this.id)) void ble.end({id: this.id}).catch(() => undefined);
    this.onClose?.();
  }
}
