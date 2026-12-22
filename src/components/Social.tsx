import {useCallback, useEffect, useMemo, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {useCritical} from '../lib/critical';
import {dateTime, elo, remaining} from '../lib/format';
import {session} from '../lib/session';
import {useStore} from '../lib/store';
import {avatars, colors, frames, handle, hands, patterns, roles, shots, tagText, titles, thumbnail, comparisons, changeContact, social, syncSocial, staleSocial} from '../lib/social';
import {cardByHandle, emptyCard, myCard, onCards, saveMyCard, seenCards, MOTTO_MAX, type Emblem, type LocalCard} from '../lib/cards';
import {onTheme, savedTheme, setTheme, resolve, packOf, packs, shown as shownTheme, themes, type ThemeId} from '../lib/theme';
import {LOOKS, lookOf, tones} from '../lib/palette';
import {liveSessions} from '../lib/p2p/session';
import {forgetViews, invalidateMatches, myHistory} from '../lib/views';
import {inviteTokens} from '../lib/drafts';
import {beforeInvite} from '../lib/match-traffic';
import {navigate} from '../lib/router';
import type {Avatar, CardColor, Contact, ContactAction, HistoryItem, Profile, SeatInvite, MatchDetail} from '../lib/types';
import type {Seat} from '../lib/roster';
import {Icon} from './icons';
import {Badge, CardFace, type CardStats} from './PlayerCard';
import {Link} from './ui';
import {TableMan} from './TableMan';
import {ArtScene} from './ThemeArt';
import {StyleChoice} from './StyleChoice';
import {systemNotices} from '../lib/alerts';
import {Busy, Copy, Message, useAction, useNow, useRefreshOnResume} from './ui';

const actions: Record<ContactAction, string> = {
  request: 'Chiedi amicizia',
  accept: 'Accetta',
  decline: 'Rifiuta',
  cancel: 'Ritira richiesta',
  remove: 'Rimuovi amico',
  block: 'Blocca',
  unblock: 'Sblocca',
};
export type ProfileView = {kind: 'main'} | {kind: 'edit'} | {kind: 'friends'} | {kind: 'versus'} | {kind: 'player'; who: string};

/** One choice among a few, as a row of chips: faster on a phone than a drop-down and readable at a glance. */
function Choice<T extends string>({label, value, options, onPick}: {label: string; value: T; options: Record<T, string>; onPick: (v: T) => void}) {
  return (
    <fieldset class="choice">
      <legend>{label}</legend>
      <div class="chips">
        {(Object.keys(options) as T[]).map(k => (
          <button key={k} type="button" class="chip" aria-pressed={value === k} onClick={() => onPick(k)}>{options[k]}</button>
        ))}
      </div>
    </fieldset>
  );
}

/** Played, won and best Elo from the history pages on this phone (the newest 20 matches at first). */
function useStats(): CardStats | undefined {
  const history = useResource(() => authed(myHistory), []);
  const items = history.data?.items.filter(h => !h.voided && h.score) ?? [];
  if (!history.data) return undefined;
  const wins = items.filter(h => h.score![0] > h.score![1] === (h.team === 'A')).length;
  return {played: items.length, wins, peakMilli: Math.max(1_000_000, ...items.map(h => h.afterMilli))};
}
function useCard<T>(read: () => T): T {
  const [, force] = useState(0);
  useEffect(() => onCards(() => force(x => x + 1)), []);
  return read();
}

// ---- Own card on the profile -----------------------------------------------------------------------------------------
export function MyCard({profile, onEdit}: {profile: Profile; onEdit: () => void}) {
  const card = useCard(() => myCard(profile.playerId));
  const stats = useStats();
  return (
    <>
      <CardFace alias={profile.alias} tag={profile.tag} card={card} stats={stats} />
      <div class="pc-actions">
        <button type="button" class="secondary" onClick={onEdit}><Icon name="edit" size={20} /> Modifica profilo</button>
        <Copy text={handle(profile.alias, profile.tag)} label="Copia il tuo alias" />
      </div>
      <p class="hint pc-visibility">La scheda resta su questo telefono.</p>
    </>
  );
}

// ---- Editor -----------------------------------------------------------------------------------------------------------
export function ProfileEditor({profile, onDone}: {profile: Profile; onDone: () => void}) {
  const [card, set] = useState(() => myCard(profile.playerId));
  const theme = useStore(shownTheme), look = lookOf(card);
  const [changed, dirty] = useState(false);
  useCritical(changed, 'modifica profilo');
  const patch = (part: Partial<LocalCard>) => { set(p => ({...p, ...part})); dirty(true); };
  const image = useAction(async (file: File, key: 'photo' | 'cover') => { patch({[key]: await thumbnail(file, key === 'cover')}); });
  const save = () => {
    const saved = saveMyCard(profile.playerId, {...card, nickname: card.nickname.trim(), motto: card.motto.replace(/\s+/g, ' ').trim(), learning: card.learning.replace(/\s+/g, ' ').trim()});
    // A match in progress sends the new card to the table at once.
    for (const s of liveSessions.all()) s.setCard(saved);
    dirty(false);
    onDone();
  };
  const leave = () => { if (!changed || confirm('Uscire senza salvare le modifiche?')) { dirty(false); onDone(); } };
  return (
    <div class="editor">
      <div class="editor-preview"><CardFace alias={profile.alias} tag={profile.tag} card={card} compact /></div>

      <AliasSection profile={profile} />

      <section class="panel">
        <h2>Immagine</h2>
        <div class="file-row">
          {(['photo', 'cover'] as const).map(key => (
            <div key={key} class="file-pick">
              <label class="secondary file-btn">
                <Icon name="camera" size={20} /> {key === 'photo' ? 'Scegli foto' : 'Scegli copertina'}
                <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" disabled={image.busy}
                  onChange={e => { const file = e.currentTarget.files?.[0]; if (file) void image.run(file, key); e.currentTarget.value = ''; }} />
              </label>
              {card[key] && <button type="button" class="link" onClick={() => patch({[key]: ''})}>{key === 'photo' ? 'Rimuovi foto' : 'Rimuovi copertina'}</button>}
            </div>
          ))}
        </div>
        <Message error={image.error} />
        <fieldset class="choice">
          <legend>Avatar{card.photo ? ' (si vede se togli la foto)' : ''}</legend>
          <div class="avatar-grid">
            {(Object.keys(avatars) as Avatar[]).map(a => (
              <button key={a} type="button" class="avatar-pick" aria-pressed={card.avatar === a} aria-label={avatars[a]} title={avatars[a]}
                onClick={() => patch({avatar: a})}>
                {a === 'initial' ? <span class="initial">{profile.alias.slice(0, 1)}</span> : <Icon name={a} size={26} />}
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <section class="panel">
        <h2>Aspetto della scheda</h2>
        <p class="hint">I colori si adattano al tema dell’app.</p>
        <div class="look-grid" role="group" aria-label="Abbinamenti pronti">
          {LOOKS.map(l => {
            const t = tones(l.color, theme);
            return (
              <button key={l.id} type="button" class="look-pick" aria-pressed={look?.id === l.id} style={{'--card': t.bg, '--card-soft': t.soft, '--card-mid': t.mid}}
                onClick={() => patch({color: l.color, pattern: l.pattern, frame: l.frame})}>
                <span class={`pc-cover${l.pattern ? ` pattern-${l.pattern}` : ''}`} aria-hidden="true" />
                <span class={`pc-badge${l.frame ? ` frame-${l.frame}` : ''}`} aria-hidden="true" style={{background: t.bg, color: t.ink}}>{profile.alias.slice(0, 1)}</span>
                <span class="look-name">{l.label}</span>
              </button>
            );
          })}
        </div>
        <details class="fix" open={!look}>
          <summary>Componi il tuo</summary>
        <fieldset class="choice">
          <legend>Colore</legend>
          <div class="swatches">
            {(Object.keys(colors) as CardColor[]).map(k => (
              <button key={k || 'base'} type="button" class="swatch" style={{background: tones(k, theme).bg}} aria-pressed={card.color === k}
                aria-label={colors[k]} title={colors[k]} onClick={() => patch({color: k})} />
            ))}
          </div>
        </fieldset>
        <Choice label="Cornice" value={card.frame} options={frames} onPick={frame => patch({frame})} />
        <Choice label={`Copertina disegnata${card.cover ? ' (si vede se togli la foto)' : ''}`} value={card.pattern} options={patterns} onPick={pattern => patch({pattern})} />
        </details>
      </section>

      <section class="panel">
        <h2>Dettagli</h2>
        <label for="motto">Motto</label>
        <input id="motto" value={card.motto} maxLength={MOTTO_MAX} placeholder="Una frase per gli avversari" onInput={e => patch({motto: e.currentTarget.value})} />
        <Choice label="Titolo" value={card.title} options={titles} onPick={title => patch({title})} />
        <fieldset class="choice">
          <legend>Emblemi <span class="tag">{card.emblems.length}/3</span></legend>
          <div class="avatar-grid">
            {(Object.keys(avatars) as Avatar[]).filter((a): a is Emblem => a !== 'initial').map(a => {
              const on = card.emblems.includes(a);
              return (
                <button key={a} type="button" class="avatar-pick" aria-pressed={on} aria-label={`Emblema ${avatars[a]}`} title={avatars[a]}
                  disabled={!on && card.emblems.length >= 3}
                  onClick={() => patch({emblems: on ? card.emblems.filter(x => x !== a) : [...card.emblems, a]})}>
                  <Icon name={a} size={26} />
                </button>
              );
            })}
          </div>
        </fieldset>
      </section>

      <ThemePicker />

      <section class="panel">
        <h2>Come giochi</h2>
        <label for="nickname">Soprannome</label>
        <input id="nickname" value={card.nickname} maxLength={32} placeholder={profile.alias} onInput={e => patch({nickname: e.currentTarget.value})} />
        <Choice label="Attaccante o difensore?" value={card.role} options={roles} onPick={role => patch({role})} />
        <Choice label="Mano" value={card.hand} options={hands} onPick={hand => patch({hand})} />
        <Choice label="Colpo preferito" value={card.shot} options={shots} onPick={shot => patch({shot})} />
        <StyleChoice id="learning" legend="Stile che vuoi imparare" value={card.learning} onPick={learning => patch({learning})} />
      </section>


      <div class="save-dock">
        <div class="dock-buttons">
          <button type="button" class="secondary" onClick={leave}>Annulla</button>
          <button type="button" class="primary" disabled={!changed || image.busy} onClick={save}>Salva profilo</button>
        </div>
      </div>
    </div>
  );
}

/** App theme (ADR 0018), in packs (ADR 0020): applied at once, kept on this phone, separate from the card. */
export function ThemePicker() {
  const [current, set] = useState<ThemeId>(savedTheme);
  const [open, setOpen] = useState(() => packOf(current).id);
  useEffect(() => onTheme(set), []);
  const pack = packs.find(p => p.id === open)!;
  const theme = (id: ThemeId, label: string) => {
    const t = resolve(id), k = t.tokens;
    return (
      <button key={id} type="button" class="theme-pick" aria-pressed={current === id} onClick={() => setTheme(id)}
        style={{background: k['--ground'], color: k['--chalk'], borderColor: k['--line-strong'], '--man-edge': k['--chalk'], '--man-rod': k['--wood']}}>
        {t.art ? <ArtScene id={t.art} class="theme-art" /> : t.kit ? <span class="theme-man" style={{background: k['--felt']}}><TableMan kit={t.kit} size={44} /></span>
          /* A small table in the theme's own colours: felt, wood and the two teams. */
          : <span class="theme-table" aria-hidden="true" style={{background: k['--felt']}}>
            {(['--team-b', '--team-a'] as const).map(team => <i key={team} style={{background: k['--wood']}}>{[0, 1, 2].map(n => <b key={n} style={{background: k[team]}} />)}</i>)}
          </span>}
        {label}
      </button>
    );
  };
  return (
    <section class="panel">
      <h2>Tema dell’app</h2>
      <div class="theme-grid">{theme('auto', 'Automatico')}</div>
      <h3>Pacchetti</h3>
      <div class="pack-grid" role="group" aria-label="Pacchetti di temi">
        {packs.map(p => (
          <button key={p.id} type="button" class="pack-pick" aria-pressed={open === p.id} onClick={() => setOpen(p.id)}>
            <span class="pack-row" aria-hidden="true">{p.themes.slice(0, 8).map(id => { const t = themes.find(x => x.id === id)!;
              return <i key={id} style={{background: `linear-gradient(90deg, ${t.kit?.a ?? t.tokens['--felt']} 50%, ${t.kit?.b ?? t.tokens['--wood']} 50%)`}} />; })}</span>
            {p.label}
          </button>
        ))}
      </div>
      <div class="theme-grid" role="group" aria-label={`Temi del pacchetto ${pack.label}`}>
        {pack.themes.map(id => theme(id, themes.find(t => t.id === id)!.label))}
      </div>
    </section>
  );
}

/** The alias, its four-digit number and the once-every-30-days change (ADR 0026). */
function AliasSection({profile}: {profile: Profile}) {
  const [current, setCurrent] = useState({alias: profile.alias, tag: profile.tag, next: profile.nextAliasChangeAt ?? null});
  const [open, setOpen] = useState(false), [value, setValue] = useState('');
  const now = Date.now();
  const waiting = current.next !== null && current.next > now;
  const change = useAction(async () => {
    const r = await authed(t => api.changeAlias(t, value.trim()));
    setCurrent({alias: r.alias, tag: r.tag, next: r.nextAliasChangeAt});
    setOpen(false); setValue('');
    forgetViews();
  });
  const ok = value.trim().length >= 3 && value.trim().length <= 32 && value.trim() !== current.alias;
  return (
    <section class="panel">
      <h2>Alias</h2>
      <p class="alias-now"><strong>{current.alias}</strong><span class="tag">{tagText(current.tag)}</span></p>
      {waiting ? <p class="hint">Potrai cambiarlo di nuovo dal {dateTime(current.next!)}.</p>
        : !open ? <button type="button" class="secondary" onClick={() => setOpen(true)}>Cambia alias</button>
        : (
          <form onSubmit={e => { e.preventDefault(); if (ok) void change.run(); }}>
            <label for="new-alias">Nuovo alias</label>
            <input id="new-alias" value={value} minLength={3} maxLength={32} autoComplete="off" onInput={e => setValue(e.currentTarget.value)} />
            <p class="hint">Una volta ogni 30 giorni.</p>
            <Message error={change.error} />
            <div class="goal-row">
              <button type="button" class="secondary" onClick={() => { setOpen(false); setValue(''); }}>Annulla</button>
              <Busy class="primary" type="submit" busy={change.busy} disabled={!ok}>Conferma alias</Busy>
            </div>
          </form>
        )}
    </section>
  );
}

// ---- Friends ----------------------------------------------------------------------------------------------------------
function favourites(key: string): string[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(items)) return items.filter((x) => typeof x === 'string');
  } catch {}
  return [];
}
function useFavourites(playerId: string) {
  const key = 'balilla.favourites.' + playerId;
  const [fav, setFav] = useState(() => favourites(key));
  const toggle = (who: string) => {
    const next = fav.includes(who) ? fav.filter(n => n !== who) : fav.concat(who);
    setFav(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
  };
  return {fav, toggle};
}
const who = (c: Contact) => handle(c.alias, c.tag);

/** Everyone this player has met: from the confirmed matches on this phone and from the cards received at the table. */
function useMet(me: string) {
  const history = useResource(() => authed(myHistory), []);
  const cards = useCard(() => seenCards());
  const met = new Map<string, {alias: string; tag: number | null; played: number; last: number}>();
  for (const h of history.data?.items ?? []) {
    if (h.voided) continue;
    for (const p of h.participants) {
      if (!p.alias) continue;
      const key = handle(p.alias, p.tag);
      if (key === me) continue;
      const m = met.get(key) ?? {alias: p.alias, tag: p.tag ?? null, played: 0, last: 0};
      m.played++; m.last = Math.max(m.last, h.decidedAt);
      met.set(key, m);
    }
  }
  for (const c of cards) {
    const key = handle(c.alias, c.tag);
    if (key === me) continue;
    const m = met.get(key) ?? {alias: c.alias, tag: c.tag, played: 0, last: 0};
    m.last = Math.max(m.last, c.seenAt);
    met.set(key, m);
  }
  return [...met.entries()].sort((a, b) => b[1].last - a[1].last);
}

export function Friends({playerId, me, onOpen}: {playerId: string; me: string; onOpen: (v: ProfileView) => void}) {
  const list = useStore(social), [query, setQuery] = useState('');
  const {fav, toggle} = useFavourites(playerId);
  const refresh = useAction(async () => { await syncSocial(true); });
  useEffect(() => { void refresh.run(); }, []);
  const change = useAction(async (name: string, action: ContactAction) => {
    await changeContact(name, action);
    if (action === 'request') setQuery('');
  });
  const act = (name: string, action: ContactAction, cls = 'secondary', label?: string) => (
    <button type="button" class={cls} disabled={change.busy} aria-label={label} onClick={() => {
      if (['remove', 'block'].includes(action) && !confirm(`${actions[action]} ${name}?`)) return;
      void change.run(name, action);
    }}>{actions[action]}</button>
  );
  const friends = list.contacts.filter(c => c.relation === 'friend')
    .sort((a, b) => (b.ratingMilli ?? 0) - (a.ratingMilli ?? 0));
  const incoming = list.contacts.filter(c => c.relation === 'incoming');
  const outgoing = list.contacts.filter(c => c.relation === 'outgoing');
  const blocked = list.contacts.filter(c => c.relation === 'blocked');
  const q = query.trim();
  const met = useMet(me);
  const others = met.filter(([key]) => list.contacts.find(c => who(c) === key)?.relation !== 'friend');
  const metSection = (
  <section class="panel">
    <h2>Con chi hai giocato</h2>
    {!others.length && <p class="hint">Nessun giocatore incontrato.</p>}
    <ul class="contact-list met">
      {others.slice(0, 30).map(([key, m]) => {
        const rel = list.contacts.find(c => who(c) === key)?.relation;
        return (
          <li key={key}>
            <PersonBadge alias={m.alias} tag={m.tag} />
            <button type="button" class="contact-name grow" onClick={() => onOpen({kind: 'player', who: key})}>
              {m.alias}<span class="tag">{tagText(m.tag)}</span>
              {m.played > 0 && <span class="sub">{m.played} {m.played === 1 ? 'partita' : 'partite'} insieme</span>}
            </button>
            <div class="contact-actions">
              {rel === 'outgoing' ? <span class="hint">Richiesta inviata</span>
                : rel === 'incoming' ? act(key, 'accept', 'primary', `Accetta l'amicizia di ${m.alias}`)
                : rel === 'blocked' ? null
                : act(key, 'request', 'secondary', `Chiedi amicizia a ${m.alias}`)}
            </div>
          </li>
        );
      })}
    </ul>
  </section>
  );
  const rankSection = (
  <section class="panel">
    <h2>Classifica amici</h2>
    {!friends.length && <p class="hint">Nessun amico.</p>}
    <ol class="friend-rank">
      {friends.map((c, i) => (
        <li key={who(c)}>
          <span class="rank num">{i + 1}</span>
          <PersonBadge alias={c.alias} tag={c.tag} />
          <button type="button" class="contact-name grow" onClick={() => onOpen({kind: 'player', who: who(c)})}>
            {c.alias}<span class="tag">{tagText(c.tag)}</span>
          </button>
          <span class="num elo">{elo(c.ratingMilli!)}</span>
          <button type="button" class={`fav${fav.includes(who(c)) ? ' on' : ''}`} aria-pressed={fav.includes(who(c))}
            aria-label={`${fav.includes(who(c)) ? 'Togli' : 'Metti'} ${c.alias} tra i preferiti`} onClick={() => toggle(who(c))}>
            <Icon name="favourite" size={20} />
          </button>
        </li>
      ))}
    </ol>
  </section>
  );
  const notices = useStore(systemNotices);
  return (
    <>
      {notices && !notices.on && <div class="panel notice" role="status">
        <p style="margin: 0 0 0.5rem">Le notifiche sono spente: richieste e partite si vedono solo ad app aperta.</p>
        <button type="button" class="secondary" onClick={notices.turnOn}>Attiva le notifiche</button>
      </div>}
      <form class="panel search" onSubmit={e => { e.preventDefault(); if (q.length >= 3) onOpen({kind: 'player', who: q}); }}>
        <label for="find">Cerca un giocatore</label>
        <div class="search-row">
          <input id="find" value={query} maxLength={37} autoComplete="off" autoCapitalize="off" placeholder="Alias o alias#numero" onInput={e => setQuery(e.currentTarget.value)} />
          <button type="submit" class="secondary" disabled={q.length < 3} aria-label="Mostra scheda"><Icon name="search" size={20} /></button>
        </div>
        <div class="goal-row">
          <button type="button" class="primary" disabled={q.length < 3 || change.busy} onClick={() => void change.run(q, 'request')}>Chiedi amicizia</button>
        </div>
        <Message error={change.error ?? refresh.error} />
      </form>

      {incoming.length > 0 && (
        <section class="panel">
          <h2>Richieste ricevute</h2>
          <ul class="contact-list">
            {incoming.map(c => (
              <li key={who(c)}>
                <PersonBadge alias={c.alias} tag={c.tag} />
                <button type="button" class="contact-name grow" onClick={() => onOpen({kind: 'player', who: who(c)})}>{c.alias}<span class="tag">{tagText(c.tag)}</span></button>
                <div class="contact-actions">{act(who(c), 'accept', 'primary')}{act(who(c), 'decline')}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Without friends yet, the useful list is who you played with: it comes first. */}
      {friends.length ? rankSection : metSection}
      {friends.length ? metSection : rankSection}


      {outgoing.length > 0 && (
        <section class="panel">
          <h2>Richieste inviate</h2>
          <ul class="contact-list">
            {outgoing.map(c => <li key={who(c)}><span class="contact-name">{c.alias}<span class="tag">{tagText(c.tag)}</span></span>
              <div class="contact-actions">{act(who(c), 'cancel')}</div></li>)}
          </ul>
        </section>
      )}
      {blocked.length > 0 && (
        <section class="panel">
          <h2>Bloccati</h2>
          <ul class="contact-list">
            {blocked.map(c => <li key={who(c)}><span class="contact-name">{c.alias}<span class="tag">{tagText(c.tag)}</span></span>
              <div class="contact-actions">{act(who(c), 'unblock')}</div></li>)}
          </ul>
        </section>
      )}
      <div class="group">
        <Link to={{name: 'teams'}} class="group-row"><Icon name="shield" /><span class="grow"><span class="title">Squadre</span></span><Icon name="chevron" size={20} /></Link>
        <button type="button" class="group-row" onClick={() => onOpen({kind: 'versus'})}>
          <Icon name="versus" /><span class="grow"><span class="title">Testa a testa</span><span class="sub">Con chi vinci e contro chi perdi</span></span>
          <Icon name="chevron" size={20} />
        </button>
      </div>
      <Busy class="link" busy={refresh.busy} onClick={() => refresh.run()}>Aggiorna amici</Busy>
    </>
  );
}

/** The remembered look of a player, or the initial on the app's blue when the two phones have not met yet. */
function PersonBadge({alias, tag}: {alias: string; tag?: number | null}) {
  const seen = cardByHandle(handle(alias, tag));
  return <Badge card={seen?.card ?? emptyCard()} alias={alias} size={40} />;
}

// ---- Another player's card -------------------------------------------------------------------------------------------
/** A player found by «alias#0193»: the card remembered from the table, the friendship, and how the two of you fare. */
export function OtherPlayer({who: name, me, playerId}: {who: string; me: string; playerId: string}) {
  const seen = useCard(() => cardByHandle(name));
  const list = useStore(social);
  const history = useResource(() => authed(myHistory), []);
  const {fav, toggle} = useFavourites(playerId);
  const contact = list.contacts.find(x => x.alias.normalize('NFKC').toLowerCase() === name.replace(/#\d+$/, '').trim().normalize('NFKC').toLowerCase()
    && (!/#\d+$/.test(name) || x.tag === Number(name.match(/#(\d+)$/)![1])));
  const alias = seen?.alias ?? contact?.alias ?? name.replace(/#\d+$/, '').trim();
  const tag = seen?.tag ?? contact?.tag ?? (Number(name.match(/#(\d+)$/)?.[1]) || null);
  const key = handle(alias, tag), self = key === me;
  const change = useAction(async (action: ContactAction) => {
    if (['remove', 'block'].includes(action) && !confirm(`${actions[action]}?`)) return;
    await changeContact(key, action);
  });
  const rel = contact?.relation;
  const vs = history.data ? comparisons(history.data.items, me).vs.get(key) : undefined;
  return (
    <>
      {seen ? <CardFace alias={alias} tag={tag} card={seen.card} />
        : <CardFace alias={alias} tag={tag} card={{...emptyCard()}} compact />}
      {!seen && !self && <p class="hint">Non avete ancora giocato insieme.</p>}
      {rel === 'friend' && contact?.ratingMilli != null && <p class="versus-line">Elo <strong class="num">{elo(contact.ratingMilli)}</strong></p>}
      {vs && <p class="versus-line">Tra voi: <strong class="num">{vs.wins}</strong> vinte da te, <strong class="num">{vs.played - vs.wins}</strong> perse</p>}
      {!self && (
        <div class="pc-actions">
          {rel === 'friend' ? <>
            <button type="button" class="secondary" aria-pressed={fav.includes(key)} onClick={() => toggle(key)}>
              <Icon name="favourite" size={20} /> {fav.includes(key) ? 'Preferito' : 'Aggiungi ai preferiti'}</button>
            <button type="button" class="secondary" disabled={change.busy} onClick={() => void change.run('remove')}>{actions.remove}</button>
          </> : rel === 'incoming' ? <>
            <button type="button" class="primary" disabled={change.busy} onClick={() => void change.run('accept')}>Accetta amicizia</button>
            <button type="button" class="secondary" disabled={change.busy} onClick={() => void change.run('decline')}>{actions.decline}</button>
          </> : rel === 'outgoing' ? <p class="hint">Richiesta di amicizia inviata.</p>
            : rel === 'blocked' ? <button type="button" class="secondary" disabled={change.busy} onClick={() => void change.run('unblock')}>{actions.unblock}</button>
            : <button type="button" class="primary" disabled={change.busy} onClick={() => void change.run('request')}>Chiedi amicizia</button>}
          {rel !== 'blocked' && <button type="button" class="link" disabled={change.busy} onClick={() => void change.run('block')}>Blocca</button>}
        </div>
      )}
      <Message error={change.error} />
    </>
  );
}

// ---- Head to head -----------------------------------------------------------------------------------------------------
// Only load older history on explicit request. No second feed of results or live goals.
export function Comparisons({me, onOpen}: {me: string; onOpen: (v: ProfileView) => void}) {
  const first = useResource(() => authed(myHistory), []);
  const [older, setOlder] = useState<HistoryItem[]>([]), [next, setNext] = useState<string | null | undefined>();
  const cursor = next === undefined ? first.data?.nextCursor : next;
  const more = useAction(async () => {
    if (!cursor) return;
    const r = await authed(t => api.myHistory(t, cursor, 50));
    setOlder(old => old.concat(r.items));
    setNext(r.nextCursor);
  });
  const rows = [...(first.data?.items ?? []), ...older];
  const {partner, rival, vs} = comparisons(rows, me);
  const name = (h: string) => <button type="button" class="contact-name" onClick={() => onOpen({kind: 'player', who: h})}>{h.replace(/#\d+$/, '')}<span class="tag">{h.match(/#\d+$/)?.[0] ?? ''}</span></button>;
  return (
    <>
      {(partner || rival) && (
        <div class="highlights">
          {partner && <div class="highlight up"><span class="label">Compagno migliore</span>{name(partner[0])}<span class="num">{partner[1]} vinte insieme</span></div>}
          {rival && <div class="highlight down"><span class="label">Avversario più duro</span>{name(rival.alias)}<span class="num">{rival.losses} perse contro</span></div>}
        </div>
      )}
      <section class="panel">
        <h2>Contro ogni avversario</h2>
        {first.data && !vs.size && <p class="hint">Nessun confronto.</p>}
        <ul class="contact-list">
          {[...vs].sort((a, b) => b[1].played - a[1].played).map(([h, v]) => (
            <li key={h}>{name(h)}<span class="wl num"><span class="w">{v.wins}</span> – <span class="l">{v.played - v.wins}</span></span></li>
          ))}
        </ul>
        <Message error={first.error ?? more.error} />
        {cursor && <Busy class="secondary" busy={more.busy} onClick={() => more.run()}>Includi altre partite</Busy>}
      </section>
    </>
  );
}

export function FriendInbox() {
  const {invites, contacts} = useStore(social),
    now = useNow(5000);
  const refresh = useCallback(() => syncSocial(true), []);
  const check = useAction(refresh);
  useEffect(() => {
    void syncSocial().catch(() => {});
  }, []);
  const resume = useCallback(() => {
    void syncSocial(true).catch(() => {});
  }, []);
  useRefreshOnResume(resume);
  const answer = useAction(async ({id}: SeatInvite, action: 'join' | 'decline') => {
    const token = session.get()?.sessionToken;
    try {
      const {seat} = await authed((t) => api.socialAnswer(t, id, action));
      if (token !== session.get()?.sessionToken) return;
      if (seat) {
        invalidateMatches();
        navigate({name: 'match', matchId: seat.matchId});
      }
    } catch (error) {
      if (token === session.get()?.sessionToken) staleSocial();
      throw error;
    }
    if (token === session.get()?.sessionToken) {
      staleSocial();
      social.set({...social.get(), invites: social.get().invites.filter((x) => x.id !== id)});
      if (action === 'decline') void check.run();
    }
  });
  const requests = contacts.filter((c) => c.relation === 'incoming').length;
  return (
    <>
      {requests > 0 && <p class="hint">{requests === 1 ? 'Una richiesta di amicizia ti aspetta' : `${requests} richieste di amicizia ti aspettano`} in Profilo, Amici.</p>}
      {invites
        .filter((i) => i.direction === 'received' && i.expiresAt > now)
        .map((i) => (
          <section class="panel" key={i.id}>
            <h2>Invito di {i.alias}<span class="tag">{tagText(i.tag)}</span></h2>
            <p>
              {i.format === '1v1' ? 'Singolo' : 'Doppio'}, Squadra {i.team}, posto {i.slot + 1}. Scade tra {remaining(i.expiresAt, now)}.
            </p>
            <Busy busy={answer.busy} class="primary" onClick={() => answer.run(i, 'join')}>
              Entra senza QR
            </Busy>
            <button type="button" disabled={answer.busy} onClick={() => answer.run(i, 'decline')}>
              Rifiuta invito
            </button>
          </section>
        ))}
      <Message error={answer.error ?? check.error} />
      <Busy busy={check.busy} class="link" onClick={() => check.run()}>
        Controlla inviti
      </Busy>
    </>
  );
}

export function DirectInvites({match, free, now, onSeated}: {match: MatchDetail; free: Seat[]; now: number; onSeated?: (status: string) => void}) {
  const {contacts, invites} = useStore(social);
  const [show, toggle] = useState(() =>
    invites.some((i) => i.matchId === match.matchId && i.direction === 'sent' && i.expiresAt > now),
  );
  const refresh = useAction(async () => {
    await syncSocial(true);
    toggle(true);
  });
  const sent = invites.filter((i) => i.direction === 'sent' && i.matchId === match.matchId && i.expiresAt > now);
  const options = contacts.filter(
    (c) =>
      c.relation === 'friend' &&
      !match.participants.some((p) => p.alias === c.alias && (p.tag ?? c.tag) === c.tag) &&
      !sent.some((i) => i.alias === c.alias && i.tag === c.tag),
  );
  const send = useAction(async (alias: string, seat: Seat) => {
    const {team, slot} = seat;
    const token = session.get()?.sessionToken;
    const r = await authed((t) => api.socialInvite(t, alias, match.matchId, team, slot));
    if (token !== session.get()?.sessionToken) return;
    beforeInvite.set(null);
    inviteTokens.clear(match.matchId, team, slot);
    staleSocial();
    const old = social.get();
    social.set({
      ...old,
      invites: [
        ...old.invites,
        {...r, matchId: match.matchId, team, slot, alias: alias.replace(/#\d+$/, ''), tag: Number(alias.match(/#(\d+)$/)?.[1]) || undefined, direction: 'sent', format: match.format},
      ],
    });
  });
  // Friends' match (BackendBalilla ADR 0027): the friend sits down at once, no invitation to accept. The match then has
  // 24 hours for the signatures and the friend confirms the creator's score from the app.
  const seatNow = useAction(async (alias: string, seat: Seat) => {
    const r = await authed((t) => api.socialSeat(t, alias, match.matchId, seat.team, seat.slot));
    beforeInvite.set(null);
    inviteTokens.clear(match.matchId, seat.team, seat.slot);
    invalidateMatches(true);
    onSeated?.(r.status);
  });
  const revoke = useAction(async (id: string) => {
    await authed((t) => api.socialAnswer(t, id, 'revoke'));
    staleSocial();
    await syncSocial(true);
  });
  return (
    <>
      <Busy busy={refresh.busy} onClick={() => refresh.run()}>
        {show ? 'Aggiorna amici' : 'Gioca con gli amici, senza QR'}
      </Busy>
      <Message error={refresh.error ?? seatNow.error ?? send.error ?? revoke.error} />
      {show && (
        <div>
          {free
            .filter((seat) => !inviteTokens.get(match.matchId, seat.team, seat.slot, now))
            .map((seat) => {
              const held = sent.find((i) => i.team === seat.team && i.slot === seat.slot);
              return (
                <div key={seat.team + seat.slot}>
                  <p>
                    Squadra {seat.team}, posto {seat.slot + 1}
                  </p>
                  {held ? (
                    <>
                      <p>Invito inviato a {held.alias}</p>
                      <Busy busy={revoke.busy} onClick={() => revoke.run(held.id)}>
                        Revoca invito a {held.alias}
                      </Busy>
                    </>
                  ) : options.length ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const alias = String(new FormData(e.currentTarget).get('friend') ?? '');
                        const how = (e as SubmitEvent).submitter?.getAttribute('value');
                        if (alias) void (how === 'invite' ? send.run(alias, seat) : seatNow.run(alias, seat));
                      }}
                    >
                      <label>
                        Amico per {seat.team}
                        {seat.slot + 1}
                        <select name="friend" required>
                          <option value="">Scegli amico</option>
                          {options.map((c) => (
                            <option key={handle(c.alias, c.tag)} value={handle(c.alias, c.tag)}>
                              {handle(c.alias, c.tag)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button type="submit" class="primary" value="seat" disabled={seatNow.busy || send.busy}>
                        Metti al tavolo in {seat.team}{seat.slot + 1}
                      </button>
                      <button type="submit" class="link" value="invite" disabled={seatNow.busy || send.busy}>
                        Oppure manda un invito da accettare
                      </button>
                    </form>
                  ) : (
                    <p class="hint">Nessun altro amico.</p>
                  )}
                </div>
              );
            })}
        </div>
      )}
    </>
  );
}
