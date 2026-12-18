// Compact encoding of a WebRTC data-channel description for a QR code (ADR 0006). Only what the other phone needs:
// ICE credentials, the DTLS certificate fingerprint and the UDP candidates. The rest of the SDP is the fixed template
// of a data-channel-only session, rebuilt on the other side. The fingerprint arrives by QR, face to face: the
// encrypted channel cannot be intercepted by anyone who did not scan it (end-to-end, no server in the middle).

export const P2P_PREFIX = 'balilla-p2p';
const VERSION = 2;
const MAX_CANDIDATES = 6;

export type Kind = 'offer' | 'answer';
type Candidate = [address: string, port: number, type: 'host' | 'srflx' | 'prflx' | 'relay'];
export interface Compact {kind: Kind; matchId: string; ufrag: string; pwd: string; fingerprint: string; candidates: Candidate[]}

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const fromB64url = (text: string) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - text.length % 4) % 4)), c => c.charCodeAt(0));

export class CodeError extends Error { constructor(readonly reason: 'format' | 'kind' | 'match') { super(reason); this.name = 'CodeError'; } }

/** Reads ICE credentials, fingerprint and UDP candidates from a gathered local description. */
export function compact(sdp: string, kind: Kind, matchId: string): Compact {
  const line = (key: string) => sdp.match(new RegExp(`^a=${key}:(.+)$`, 'm'))?.[1]?.trim();
  const ufrag = line('ice-ufrag'), pwd = line('ice-pwd'), fp = line('fingerprint');
  if (!ufrag || !pwd || !fp || !/^sha-256 /i.test(fp)) throw new CodeError('format');
  const fingerprint = b64url(Uint8Array.from(fp.slice(8).split(':').map(h => parseInt(h, 16))));
  const candidates: Candidate[] = [];
  for (const m of sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ (host|srflx|prflx|relay)/gim)) {
    const c: Candidate = [m[1]!, Number(m[2]), m[3]!.toLowerCase() as Candidate[2]];
    if (!candidates.some(x => x[0] === c[0] && x[1] === c[1])) candidates.push(c);
  }
  return {kind, matchId, ufrag, pwd, fingerprint, candidates: candidates.slice(0, MAX_CANDIDATES)};
}

/** Text carried by the QR: short enough for a low-density code that any phone camera reads at arm's length. */
export function encode(c: Compact): string {
  return `${P2P_PREFIX}:` + JSON.stringify([VERSION, c.kind === 'offer' ? 'o' : 'a', c.matchId, c.ufrag, c.pwd, c.fingerprint, c.candidates]);
}

export function decode(text: string, expected: Kind, matchId: string): Compact {
  const raw = text.trim();
  if (!raw.startsWith(`${P2P_PREFIX}:`)) throw new CodeError('format');
  let v: unknown;
  try { v = JSON.parse(raw.slice(P2P_PREFIX.length + 1)); } catch { throw new CodeError('format'); }
  if (!Array.isArray(v) || v.length !== 7 || v[0] !== VERSION) throw new CodeError('format');
  const [, k, id, ufrag, pwd, fingerprint, candidates] = v as [number, unknown, unknown, unknown, unknown, unknown, unknown];
  const kind: Kind | null = k === 'o' ? 'offer' : k === 'a' ? 'answer' : null;
  const str = (x: unknown, re: RegExp): x is string => typeof x === 'string' && re.test(x);
  if (!kind || !str(id, /^[A-Za-z0-9_-]{1,128}$/) || !str(ufrag, /^[A-Za-z0-9+/]{4,256}$/) || !str(pwd, /^[A-Za-z0-9+/]{22,256}$/) ||
      !str(fingerprint, /^[A-Za-z0-9_-]{43}$/) || !Array.isArray(candidates) || candidates.length > MAX_CANDIDATES ||
      !candidates.every(c => Array.isArray(c) && c.length === 3 && str(c[0], /^[A-Za-z0-9.:-]{1,64}$/) &&
        Number.isInteger(c[1]) && c[1] > 0 && c[1] < 65536 && ['host', 'srflx', 'prflx', 'relay'].includes(c[2]))) {
    throw new CodeError('format');
  }
  if (kind !== expected) throw new CodeError('kind');
  if (id !== matchId) throw new CodeError('match');
  return {kind, matchId: id, ufrag, pwd, fingerprint, candidates: candidates as Candidate[]};
}

const PRIORITY: Record<Candidate[2], number> = {host: 2113937151, prflx: 1845501695, srflx: 1677729535, relay: 33562623};

/** Rebuilds the remote description of a data-channel-only session. */
export function toSdp(c: Compact): string {
  const fp = [...fromB64url(c.fingerprint)].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
  return [
    'v=0', `o=- ${Date.now()} 2 IN IP4 127.0.0.1`, 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    ...c.candidates.map(([addr, port, type], i) => `a=candidate:${i + 1} 1 udp ${PRIORITY[type] - i} ${addr} ${port} typ ${type}`),
    `a=ice-ufrag:${c.ufrag}`, `a=ice-pwd:${c.pwd}`, 'a=ice-options:trickle', `a=fingerprint:sha-256 ${fp}`,
    `a=setup:${c.kind === 'offer' ? 'actpass' : 'active'}`, 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', '',
  ].join('\r\n');
}
