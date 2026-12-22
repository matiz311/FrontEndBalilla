// Player cards kept on the phones (ADR 0015): the own card is saved here, the cards of the other players arrive over the
// direct link of a match and stay in a small cache. The service never stores or sees them.
import type {Avatar, CardColor} from './types';

export interface LocalCard {
  rev: number;               // when the owner last saved it: a newer card replaces an older one
  nickname: string;
  role: 'any' | 'attack' | 'defence';
  hand: '' | 'right' | 'left' | 'both';
  shot: '' | 'pull' | 'push' | 'snake' | 'bank' | 'pass' | 'block';
  avatar: Avatar;
  color: CardColor;
  photo: string;             // WebP base64, reduced on the phone; '' when absent
  cover: string;
  // ADR 0018 (22/12/2026): more ways to make the card one's own. Optional on the wire: cards from older apps lack them.
  motto: string;             // one line, up to 80 characters
  title: CardTitle;
  frame: CardFrame;          // ring around the badge
  pattern: CardPattern;      // cover drawn when there is no cover photo
  emblems: Emblem[];         // up to three icons shown on the card
  learning: string;          // style the player wants to learn (ADR 0019), a label of STYLES or a few own words
}
export type CardTitle = '' | 'bomber' | 'muro' | 'regista' | 'mago' | 'cecchino' | 'capitano' | 'rookie' | 'veterano' | 'leggenda';
export type CardFrame = '' | 'gold' | 'silver' | 'bronze' | 'wood' | 'neon' | 'team';
export type CardPattern = '' | 'stripes' | 'dots' | 'pitch' | 'gradient' | 'carbon' | 'waves' | 'abstract';
export const TITLES: CardTitle[] = ['', 'bomber', 'muro', 'regista', 'mago', 'cecchino', 'capitano', 'rookie', 'veterano', 'leggenda'];
export const FRAMES: CardFrame[] = ['', 'gold', 'silver', 'bronze', 'wood', 'neon', 'team'];
export const PATTERNS: CardPattern[] = ['', 'stripes', 'dots', 'pitch', 'gradient', 'carbon', 'waves', 'abstract'];
export const MOTTO_MAX = 80;
export const STYLE_MAX = 24;
/** Styles offered to learn and to practise in friendly matches; the player can also write another. */
export const STYLES = ['Rullata', 'Tiro a tirare', 'Tiro a spingere', 'Sponda', 'Tiro al volo', 'Passaggi', 'Parate', 'Rilancio dalla difesa'] as const;
export type Emblem = Exclude<Avatar, 'initial'>;
export interface SeenCard {playerId: string; alias: string; tag: number | null; card: LocalCard; seenAt: number}

export const emptyCard = (): LocalCard =>
  ({rev: 0, nickname: '', role: 'any', hand: '', shot: '', avatar: 'initial', color: '', photo: '', cover: '',
    motto: '', title: '', frame: '', pattern: '', emblems: [], learning: ''});

const AVATARS: Avatar[] = ['initial', 'ball', 'star', 'cup', 'bolt', 'flame', 'crown', 'shield', 'rocket', 'target', 'heart', 'rod'];
const COLORS: CardColor[] = ['', 'felt', 'wood', 'blue', 'coral', 'gold', 'violet', 'teal', 'chalk'];
const ROLES = ['any', 'attack', 'defence'], HANDS = ['', 'right', 'left', 'both'], SHOTS = ['', 'pull', 'push', 'snake', 'bank', 'pass', 'block'];
const IMAGE = /^UklGR[A-Za-z0-9+/]*={0,2}$/;          // base64 of a RIFF/WebP file
export const IMAGE_MAX = 13_800;

/** A card from another phone is untrusted: only known fields, of the expected kind and size, else nothing. */
export function readCard(x: unknown): LocalCard | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const c = x as Record<string, unknown>;
  const str = (k: string) => (typeof c[k] === 'string' ? c[k] as string : null);
  const nickname = str('nickname'), photo = str('photo') ?? '', cover = str('cover') ?? '';
  if (!Number.isSafeInteger(c.rev) || (c.rev as number) < 0) return null;
  if (nickname === null || nickname.length > 32 || /[\p{Cc}\p{Cf}]/u.test(nickname)) return null;
  if (!ROLES.includes(str('role') ?? '') || !HANDS.includes(str('hand') ?? '-') || !SHOTS.includes(str('shot') ?? '-')) return null;
  if (!AVATARS.includes(str('avatar') as Avatar) || !COLORS.includes(str('color') as CardColor)) return null;
  for (const img of [photo, cover]) if (img && (img.length > IMAGE_MAX || !IMAGE.test(img))) return null;
  // The newer fields are optional: a missing or invalid one falls back to its default, the rest of the card stays.
  const motto = str('motto') ?? '', learning = str('learning') ?? '';
  const pick = <T extends string>(k: string, list: readonly T[]): T => (list.includes(str(k) as T) ? str(k) as T : list[0]!);
  const emblems = Array.isArray(c.emblems) ? [...new Set(c.emblems.filter((e): e is Emblem => AVATARS.includes(e as Avatar) && e !== 'initial'))].slice(0, 3) : [];
  return {rev: c.rev as number, nickname, role: c.role as LocalCard['role'], hand: c.hand as LocalCard['hand'], shot: c.shot as LocalCard['shot'],
    avatar: c.avatar as Avatar, color: c.color as CardColor, photo, cover,
    motto: motto.length <= MOTTO_MAX && !/[\p{Cc}\p{Cf}]/u.test(motto) ? motto : '',
    title: pick('title', TITLES), frame: pick('frame', FRAMES), pattern: pick('pattern', PATTERNS), emblems,
    learning: learning.length <= STYLE_MAX && !/[\p{Cc}\p{Cf}]/u.test(learning) ? learning : ''};
}

// ---- storage ---------------------------------------------------------------------------------------------------------
// localStorage in the app and in the browser alike: the cards are not secret (the owner shows them to the table) and
// hold no name, date or place. A full storage never blocks the match: images are dropped first, then the oldest cards.
const MINE = 'balilla.card.', SEEN = 'balilla.seen-cards';
export const SEEN_MAX = 60;
let memory: Record<string, string> = {};
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return memory[k] ?? null; } };
const put = (k: string, v: string) => { try { localStorage.setItem(k, v); return true; } catch { memory[k] = v; return false; } };

export function myCard(playerId: string): LocalCard {
  try { return readCard(JSON.parse(get(MINE + playerId) ?? 'null')) ?? emptyCard(); } catch { return emptyCard(); }
}
/** Saves the own card with a new revision; false when the phone refused (the card lasts until the app closes). */
export function saveMyCard(playerId: string, card: LocalCard): LocalCard {
  const next = {...card, rev: Math.max(Date.now(), card.rev + 1)};
  put(MINE + playerId, JSON.stringify(next));
  listeners.forEach(fn => fn());
  return next;
}

export function seenCards(): SeenCard[] {
  try {
    const v: unknown = JSON.parse(get(SEEN) ?? '[]');
    if (!Array.isArray(v)) return [];
    return v.flatMap(s => {
      const card = readCard(s?.card);
      return card && typeof s.playerId === 'string' && typeof s.alias === 'string' && Number.isFinite(s.seenAt)
        ? [{playerId: s.playerId, alias: s.alias, tag: Number.isInteger(s.tag) ? s.tag : null, card, seenAt: s.seenAt}] : [];
    });
  } catch { return []; }
}
function storeSeen(list: SeenCard[]) {
  let keep = list.sort((a, b) => b.seenAt - a.seenAt).slice(0, SEEN_MAX);
  if (put(SEEN, JSON.stringify(keep))) return;
  keep = keep.map(s => ({...s, card: {...s.card, cover: ''}}));            // covers first
  while (keep.length && !put(SEEN, JSON.stringify(keep))) keep = keep.slice(0, Math.floor(keep.length / 2));
}

/** A card received at the table, with the alias and number the service gave for that player in this match. */
export function rememberCard(playerId: string, alias: string, tag: number | null | undefined, card: LocalCard, now = Date.now()) {
  const list = seenCards(), old = list.find(s => s.playerId === playerId);
  if (old && old.card.rev > card.rev && old.alias === alias) { old.seenAt = now; storeSeen(list); return; }
  storeSeen([...list.filter(s => s.playerId !== playerId), {playerId, alias, tag: tag ?? null, card, seenAt: now}]);
  listeners.forEach(fn => fn());
}
export const cardById = (playerId: string) => seenCards().find(s => s.playerId === playerId) ?? null;
/** By «alias#0193», or by the alias alone when only one remembered player has it. */
export function cardByHandle(value: string): SeenCard | null {
  const m = /^(.*)#(\d{1,4})$/.exec(value.trim());
  const key = (s: string) => s.normalize('NFKC').toLowerCase();
  const found = seenCards().filter(s => key(s.alias) === key(m ? m[1]! : value.trim()) && (!m || s.tag === Number(m[2])));
  return found.length === 1 ? found[0]! : null;
}
export function forgetCards() { try { localStorage.removeItem(SEEN); } catch {} memory = {}; listeners.forEach(fn => fn()); }

const listeners = new Set<() => void>();
export const onCards = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
