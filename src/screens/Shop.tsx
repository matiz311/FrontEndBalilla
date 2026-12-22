import {useEffect, useState} from 'preact/hooks';
import {channelNames, CHANNELS, distance, palette, type Channel} from '../lib/compose';
import {duringCritical} from '../lib/critical';
import {catalog, checkPacks, installed, installPack, markSeen, PackError, removePack, type CatalogPack} from '../lib/packs';
import {allPacks, applyTheme, builtInIds, onTheme, resolve, savedColors, savedTheme, setColors, setTheme, shown, type Theme, type ThemePack} from '../lib/theme';
import {useStore} from '../lib/store';
import {Icon} from '../components/icons';
import {TableMan} from '../components/TableMan';
import {ArtScene, Crest} from '../components/ThemeArt';
import {Busy, Screen} from '../components/ui';

const problems: Record<PackError['code'], string> = {offline: 'Non riesco a scaricare. Controlla la connessione e riprova.', broken: 'Il pacchetto non è arrivato integro: non l’ho installato.',
  locked: 'Questo pacchetto non è ancora disponibile.', full: 'Non c’è abbastanza spazio sul telefono.'};
const problem = (e: unknown) => problems[e instanceof PackError ? e.code : 'broken'];
const size = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * Looks of the app (ADR 0022), in a tab of their own. First what to change (the whole theme or one part), then the packs,
 * one under the other: an open pack shows its themes, or its colours as a palette for the chosen part.
 */
export function Shop() {
  const theme = useStore(shown), mine = useStore(installed), offers = useStore(catalog);
  const [current, setCurrent] = useState(savedTheme), [colors, setOwn] = useState(savedColors);
  useEffect(() => onTheme(id => { setCurrent(id); setOwn(savedColors()); }), []);
  const [part, setPart] = useState<Channel | null>(null);
  const [open, setOpen] = useState<string | null>(() => allPacks().find(p => p.themes.some(t => t.id === savedTheme()))?.id ?? null);
  const [busy, setBusy] = useState<string | null>(null), [note, setNote] = useState<{id: string; text: string} | null>(null);
  const [fresh, setFresh] = useState<string[]>([]), [searched, setSearched] = useState(false);
  // Packs come out without a release of the app: the catalogue is read again at every visit, and on request.
  const refresh = (byHand: boolean) => {
    setBusy('catalog'); setNote(null); setSearched(false);
    checkPacks(true).then(ids => { setFresh(old => [...new Set([...old, ...ids])]); markSeen(); setSearched(byHand && !ids.length); })
      .catch(e => { if (byHand || !catalog.get()) setNote({id: 'catalog', text: problem(e)}); }).finally(() => setBusy(null));
  };
  // Every time the Shop is entered, also by coming back to the app left on it.
  useEffect(() => {
    const enter = () => { if (document.visibilityState === 'visible') refresh(false); };
    enter(); document.addEventListener('visibilitychange', enter);
    return () => document.removeEventListener('visibilitychange', enter);
  }, []);

  const get = async (p: CatalogPack) => {
    setBusy(p.id); setNote(null);
    try { await duringCritical('pacchetto', () => installPack(p, builtInIds)); applyTheme(); setOpen(p.id); } catch (e) { setNote({id: p.id, text: problem(e)}); }
    setBusy(null);
  };
  const drop = (p: ThemePack) => {
    if (!confirm(`Rimuovere ${p.label} dal telefono? Puoi riscaricarlo quando vuoi.`)) return;
    const used = p.themes.some(t => t.id === current);
    removePack(p.id);
    if (used) setTheme('tavolo');
  };
  const own = CHANNELS.some(c => colors[c]);
  const shownColor: Record<Channel, string> = {ground: theme.tokens['--ground']!, accent: theme.tokens['--wood']!, teamA: theme.tokens['--team-a']!, teamB: theme.tokens['--team-b']!};
  const toGet = offers?.filter(o => !mine.some(m => m.id === o.id)) ?? [];

  return (
    <Screen title="Shop">
      <section class="panel shop-now" aria-label="Aspetto in uso">
        <div class="shop-table" aria-hidden="true">
          {(['B', 'A'] as const).map(t => <div key={t} class={`team-${t}`}><i>{[0, 1, 2, 3].map(n => <b key={n} />)}</i><span>Gol</span></div>)}
        </div>
        <p class="shop-name"><strong>{current === 'auto' ? 'Automatico' : theme.label}</strong>{own && <span class="hint">, con i tuoi colori</span>}</p>
        {own && <button type="button" class="link" onClick={() => setColors({})}>Torna ai colori del tema</button>}
        {distance(shownColor.teamA, shownColor.teamB) < 0.1 && <p class="error" role="status">Le due squadre hanno colori quasi uguali: in partita si confondono.</p>}
      </section>

      <h2 id="shop-part">Cosa vuoi cambiare?</h2>
      <div class="slots" role="group" aria-labelledby="shop-part">
        <button type="button" class="slot whole" aria-pressed={part === null} onClick={() => setPart(null)}>Tema intero</button>
        {CHANNELS.map(c => <button key={c} type="button" class="slot" aria-pressed={part === c} onClick={() => setPart(c)}><i aria-hidden="true" style={{background: shownColor[c]}} />{channelNames[c]}</button>)}
      </div>

      <h2>{part ? `Colori per ${channelNames[part].toLowerCase()}` : 'I tuoi pacchetti'}</h2>
      {!part && <button type="button" class="pack-auto" aria-pressed={current === 'auto'} onClick={() => setTheme('auto')}><span class="grow">Automatico<span class="sub">Chiaro o scuro come il telefono</span></span></button>}
      <div class="packs">
        {allPacks().map(p => {
          const update = offers?.find(o => o.id === p.id && p.version !== undefined && o.version > p.version);
          return (
            <section key={p.id} class="pack">
              <h3><button type="button" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
                <span class="grow">{p.label}<span class="sub">{p.themes.length} temi{update && ', da aggiornare'}</span></span><Strip pairs={p.themes.slice(0, 8).map(pairOf)} /><Icon name="chevron" size={20} /></button></h3>
              {open === p.id && <div class="pack-body">
                {part ? <Swatches part={part} pack={p} value={colors[part]} onPick={v => { const next = {...colors}; if (v) next[part] = v; else delete next[part]; setColors(next); }} />
                  : <div class="theme-grid" role="group" aria-label={`Temi di ${p.label}`}>{p.themes.map(t => <Tile key={t.id} t={t} on={current === t.id} />)}</div>}
                {update && <Busy busy={busy === p.id} class="secondary" onClick={() => void get(update)}>Aggiorna il pacchetto ({size(update.bytes)})</Busy>}
                {p.version !== undefined && <button type="button" class="link" onClick={() => drop(p)}>Rimuovi {p.label}</button>}
                {note?.id === p.id && <p class="error" role="alert">{note.text}</p>}
              </div>}
            </section>
          );
        })}
      </div>

      <h2>Da scaricare</h2>
      {offers && !toGet.length && <p class="hint">Hai già tutti i pacchetti.</p>}
      <div class="packs">
        {toGet.map(p => (
          <section key={p.id} class="pack offer" aria-label={p.label}>
            <div class="offer-row"><h3 class="grow">{p.label}{fresh.includes(p.id) && <span class="pack-new">Nuovo</span>}<span class="sub">{p.themes} temi, {size(p.bytes)}</span></h3><Strip pairs={p.swatches} /></div>
            {p.access === 'free' ? <Busy busy={busy === p.id} class="secondary" aria-label={`Scarica ${p.label}`} onClick={() => void get(p)}>Scarica</Busy> : <p class="hint">In arrivo</p>}
            {note?.id === p.id && <p class="error" role="alert">{note.text}</p>}
          </section>
        ))}
      </div>
      {note?.id === 'catalog' && <p class="error" role="alert">{note.text}</p>}
      {searched && <p class="hint" role="status">Nessun pacchetto nuovo.</p>}
      <Busy busy={busy === 'catalog'} class="secondary" onClick={() => refresh(true)}>Cerca nuovi pacchetti</Busy>
    </Screen>
  );
}

const pairOf = (t: Theme): [string, string] => [t.kit?.a ?? t.tokens['--felt']!, t.kit?.b ?? t.tokens['--wood']!];
const Strip = ({pairs}: {pairs: [string, string][]}) => <span class="pack-row" aria-hidden="true">{pairs.map(([a, b], i) => <i key={i} style={{background: `linear-gradient(90deg, ${a} 50%, ${b} 50%)`}} />)}</span>;

function Tile({t, on}: {t: Theme; on: boolean}) {
  const k = resolve(t.id).tokens;
  return (
    <button type="button" class="theme-pick" aria-pressed={on} onClick={() => setTheme(t.id)}
      style={{background: k['--ground'], color: k['--chalk'], borderColor: k['--line-strong'], '--man-edge': k['--chalk'], '--man-rod': k['--wood']}}>
      {t.art ? <ArtScene art={t.art} /> : t.crest ? <span class="theme-man" style={{background: k['--felt']}}><Crest svg={t.crest} size={76} /></span> : t.kit ? <span class="theme-man" style={{background: k['--felt']}}><TableMan kit={t.kit} size={44} /></span>
        : <span class="theme-table" aria-hidden="true" style={{background: k['--felt']}}>
          {(['--team-b', '--team-a'] as const).map(team => <i key={team} style={{background: k['--wood']}}>{[0, 1, 2].map(n => <b key={n} style={{background: k[team]}} />)}</i>)}
        </span>}
      {t.label}
    </button>
  );
}

function Swatches({part, pack, value, onPick}: {part: Channel; pack: ThemePack; value: string | undefined; onPick: (v: string | null) => void}) {
  return (
    <div class="swatches" role="group" aria-label={`Colori di ${pack.label}`}>
      {palette(pack.themes).map((c, i) => <button key={c} type="button" class="swatch" style={{background: c}} aria-pressed={value === c} aria-label={`${channelNames[part]}: colore ${i + 1} di ${pack.label}`} onClick={() => onPick(value === c ? null : c)} />)}
    </div>
  );
}
