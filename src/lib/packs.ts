// Theme packs downloaded apart from the app (ADR 0022). A pack is data, never code: colours, names and drawings that are
// only ever shown as images. The catalogue says which packs exist; each file is checked against its SHA-256 and shape.
import {store} from './store';
import type {Kit, Theme} from './theme';

export interface CatalogPack {id: string; version: number; label: string; access: 'free' | 'premium'; themes: number; file: string; bytes: number; sha256: string; swatches: [string, string][]}
export interface InstalledPack {format: 1; id: string; version: number; label: string; themes: Theme[]}

export const TOKENS = ['--ground', '--felt', '--felt-alt', '--felt-deep', '--line', '--line-strong', '--chalk', '--muted', '--wood', '--wood-text',
  '--team-a', '--team-b', '--team-a-text', '--team-b-text', '--up', '--down', '--error', '--error-bg', '--info-bg', '--notice-bg', '--focus'] as const;
const ID = /^[a-z0-9-]{2,32}$/, HEX = /^#[0-9a-f]{6}$/, FILE = /^[a-z0-9-]{2,60}\.json$/, SHA = /^[0-9a-f]{64}$/;
const MAX_FILE = 600_000, MAX_ART = 90_000;
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const name = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 40 && !/[\p{Cc}\p{Cf}<>]/u.test(x);
const svg = (x: unknown): x is string => typeof x === 'string' && x.length <= MAX_ART && x.startsWith('<svg xmlns="http://www.w3.org/2000/svg"') && x.endsWith('</svg>');

function readTheme(x: unknown): Theme | null {
  if (!obj(x) || typeof x.id !== 'string' || !ID.test(x.id) || !name(x.label) || (x.scheme !== 'dark' && x.scheme !== 'light') || !obj(x.tokens)) return null;
  const tokens: Record<string, string> = {};
  for (const t of TOKENS) { const v = x.tokens[t]; if (typeof v !== 'string' || !HEX.test(v)) return null; tokens[t] = v; }
  let kit: Kit | undefined;
  if (x.kit !== undefined) {
    const k = x.kit;
    if (!obj(k) || (k.cut !== 'stripes' && k.cut !== 'plain') || ![k.a, k.b, k.c ?? k.a].every(c => typeof c === 'string' && HEX.test(c))) return null;
    kit = {cut: k.cut, a: k.a as string, b: k.b as string, ...(k.c !== undefined && {c: k.c as string})};
  }
  if (x.art !== undefined && !(obj(x.art) && svg(x.art.scene) && svg(x.art.frieze) && (x.art.focus === undefined || (typeof x.art.focus === 'number' && x.art.focus >= 0 && x.art.focus <= 100)))) return null;
  const art = x.art as Theme['art'];
  if (x.crest !== undefined && !svg(x.crest)) return null;
  return {id: x.id, label: x.label, scheme: x.scheme, tokens, ...(kit && {kit}), ...(x.crest !== undefined && {crest: x.crest}), ...(art && {art: {scene: art.scene, frieze: art.frieze, ...(art.focus !== undefined && {focus: art.focus})}})};
}
/** One wrong theme refuses the whole pack: half a pack is never installed. */
export function readPack(x: unknown): InstalledPack | null {
  if (!obj(x) || x.format !== 1 || typeof x.id !== 'string' || !ID.test(x.id) || !Number.isSafeInteger(x.version) || !name(x.label) || !Array.isArray(x.themes) || !x.themes.length || x.themes.length > 60) return null;
  const themes = x.themes.map(readTheme);
  if (themes.some(t => !t) || new Set(themes.map(t => t!.id)).size !== themes.length) return null;
  return {format: 1, id: x.id, version: x.version as number, label: x.label, themes: themes as Theme[]};
}
export function readCatalog(x: unknown): CatalogPack[] {
  if (!obj(x) || x.format !== 1 || !Array.isArray(x.packs)) throw new Error('catalog');
  return x.packs.flatMap((p): CatalogPack[] => obj(p) && typeof p.id === 'string' && ID.test(p.id) && Number.isSafeInteger(p.version) && name(p.label) && (p.access === 'free' || p.access === 'premium')
    && Number.isSafeInteger(p.themes) && typeof p.file === 'string' && FILE.test(p.file) && Number.isSafeInteger(p.bytes) && (p.bytes as number) <= MAX_FILE && typeof p.sha256 === 'string' && SHA.test(p.sha256)
    && Array.isArray(p.swatches) && p.swatches.every(s => Array.isArray(s) && s.length === 2 && s.every(c => typeof c === 'string' && HEX.test(c)))
    ? [p as unknown as CatalogPack] : []);
}

// ---- Packs on this phone
const KEY = 'balilla.packs';
function saved(): InstalledPack[] {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.flatMap(p => readPack(p) ?? []) : []; } catch { return []; }
}
export const installed = store<InstalledPack[]>(saved());
function keep(list: InstalledPack[]) {
  localStorage.setItem(KEY, JSON.stringify(list));   // when the phone has no room this throws and nothing changes
  installed.set(list);
}
export const removePack = (id: string) => keep(installed.get().filter(p => p.id !== id));

// ---- Catalogue and download
/** Until 0.5.2 apps read catalog.json, which keeps the packs they can install (packs/build.mjs). */
const CATALOG = 'catalog-2.json';
const base = (): string => (import.meta.env.VITE_PACKS_URL || '/packs').replace(/\/+$/, '');
async function get(file: string): Promise<string> {
  const r = await fetch(`${base()}/${file}`, {credentials: 'omit', referrerPolicy: 'no-referrer', cache: file === CATALOG ? 'no-store' : 'default'});
  if (!r.ok) throw new PackError('offline');
  return r.text();
}
export class PackError extends Error { constructor(readonly code: 'offline' | 'broken' | 'locked' | 'full') { super(code); } }
export const catalog = store<CatalogPack[] | null>(null);
export async function loadCatalog(): Promise<void> {
  let text: string;
  try { text = await get(CATALOG); } catch { throw new PackError('offline'); }
  try { catalog.set(readCatalog(JSON.parse(text))); } catch { throw new PackError('broken'); }
}

// ---- News: packs are published without a release of the app, so the app looks for them by itself (ADR 0022)
const SEEN = 'balilla.packs.seen', EVERY = 6 * 60 * 60 * 1000;
export type Seen = Record<string, number>;
function readSeen(): Seen | null {
  try { const v: unknown = JSON.parse(localStorage.getItem(SEEN) ?? 'null'); return obj(v) ? Object.fromEntries(Object.entries(v).filter((x): x is [string, number] => ID.test(x[0]) && Number.isSafeInteger(x[1]))) : null; } catch { return null; }
}
/** Packs never shown to this player, and newer versions of those installed. */
export const newsOf = (offers: CatalogPack[], seen: Seen, mine: InstalledPack[]): string[] => offers.filter(p => {
  const known = seen[p.id], own = mine.find(m => m.id === p.id);
  return own ? own.version < p.version && (known ?? 0) < p.version : known === undefined;
}).map(p => p.id);
export const news = store<string[]>([]);
/** The Shop has shown the catalogue: nothing in it is news any more. */
export function markSeen(): void {
  const offers = catalog.get(); if (!offers) return;
  try { localStorage.setItem(SEEN, JSON.stringify({...readSeen(), ...Object.fromEntries(offers.map(p => [p.id, p.version]))})); } catch { /* no room: announced again next time */ }
  news.set([]);
}
let checkedAt = 0;
/** Reads the catalogue again and says what is new. On its own at most every six hours, and silent when offline. */
export async function checkPacks(asked = false): Promise<string[]> {
  if (!asked && Date.now() - checkedAt < EVERY) return news.get();
  const before = checkedAt; checkedAt = Date.now();
  try { await loadCatalog(); } catch (err) { checkedAt = before; if (asked) throw err; return news.get(); }
  const seen = readSeen();
  // The first time there is no past to compare with: everything is simply there.
  if (!seen) markSeen(); else news.set(newsOf(catalog.get()!, seen, installed.get()));
  return news.get();
}
export async function installPack(p: CatalogPack, builtIn: ReadonlySet<string>): Promise<void> {
  // Paid packs need a proof of purchase from the service, which does not exist yet: the app never opens one by itself.
  if (p.access !== 'free') throw new PackError('locked');
  let text: string;
  try { text = await get(p.file); } catch { throw new PackError('offline'); }
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
  let pack: InstalledPack | null = null;
  if (digest === p.sha256) try { pack = readPack(JSON.parse(text)); } catch { /* refused below */ }
  const others = installed.get().filter(x => x.id !== p.id), taken = new Set([...builtIn, ...others.flatMap(x => x.themes.map(t => t.id))]);
  if (!pack || pack.id !== p.id || pack.version !== p.version || pack.themes.some(t => taken.has(t.id))) throw new PackError('broken');
  try { keep([...others, pack]); } catch { throw new PackError('full'); }
}
