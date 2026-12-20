import {useCallback, useEffect, useMemo, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {useCritical} from '../lib/critical';
import {dateTime, elo, remaining} from '../lib/format';
import {session} from '../lib/session';
import {useStore} from '../lib/store';
import {
  avatars, colors, countries, fullCard, handle, hands, monthDays, months, roles, shots, tagText, visibilities,
  thumbnail, loadCard, comparisons, changeContact, social, syncSocial, staleSocial,
} from '../lib/social';
import {forgetViews, invalidateMatches, myHistory} from '../lib/views';
import {inviteTokens} from '../lib/drafts';
import {beforeInvite} from '../lib/match-traffic';
import {navigate} from '../lib/router';
import type {Avatar, CardColor, CardReply, Contact, ContactAction, HistoryItem, PlayerCard, Profile, SeatInvite, Visibility, MatchDetail} from '../lib/types';
import type {Seat} from '../lib/roster';
import {Icon} from './icons';
import {CardFace} from './PlayerCard';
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
type Card = CardReply & {card: PlayerCard};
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

// ---- Own card on the profile -----------------------------------------------------------------------------------------
export function MyCard({me, onEdit}: {me: string; onEdit: () => void}) {
  const result = useResource(() => loadCard(me), [me]);
  const c = result.data;
  if (!c) return <><Message error={result.error} />{result.loading && <p role="status">Caricamento della scheda…</p>}</>;
  return (
    <>
      <CardFace reply={c} card={c.card} own />
      <div class="pc-actions">
        <button type="button" class="secondary" onClick={onEdit}><Icon name="edit" size={20} /> Modifica profilo</button>
        <Copy text={handle(c.alias, c.tag)} label="Copia il tuo alias" />
      </div>
      <p class="hint pc-visibility">Scheda visibile a: {visibilities[c.visibility].label.toLowerCase()}. Il numero dopo il # distingue chi ha il tuo stesso alias.</p>
    </>
  );
}

// ---- Editor -----------------------------------------------------------------------------------------------------------
export function ProfileEditor({me, profile, onDone}: {me: string; profile: Profile; onDone: (changed: boolean) => void}) {
  const result = useResource(() => loadCard(me), [me]);
  if (!result.data) return <><Message error={result.error} />{result.loading && <p role="status">Caricamento…</p>}</>;
  return <Editor initial={result.data} profile={profile} onDone={onDone} />;
}

function Editor({initial, profile, onDone}: {initial: Card; profile: Profile; onDone: (changed: boolean) => void}) {
  const [card, set] = useState(() => fullCard(initial.card));
  const [visibility, show] = useState(initial.visibility);
  const [changed, dirty] = useState(false);
  useCritical(changed, 'modifica profilo');
  const patch = (part: Partial<PlayerCard>) => { set(p => ({...p, ...part})); dirty(true); };
  const image = useAction(async (file: File, key: 'photo' | 'cover') => { patch({[key]: await thumbnail(file, key === 'cover')}); });
  const save = useAction(async () => {
    // Fields left empty are not sent: a service without ADR 0026 still takes the card.
    const out: PlayerCard = {nickname: card.nickname.trim(), bio: card.bio.trim(), role: card.role, avatar: card.avatar, photo: card.photo, cover: card.cover};
    for (const k of ['color', 'hand', 'shot', 'country', 'home', 'birthday'] as const) if (card[k].trim()) (out as unknown as Record<string, string>)[k] = card[k].trim();
    await authed(t => api.socialSave(t, out, visibility, initial.revision));
    dirty(false);
    onDone(true);
  });
  const leave = () => { if (!changed || confirm('Uscire senza salvare le modifiche?')) { dirty(false); onDone(false); } };
  const [month, day] = card.birthday ? card.birthday.split('-').map(Number) : [0, 0];
  const setBirthday = (m: number, d: number) => patch({birthday: m && d ? `${String(m).padStart(2, '0')}-${String(Math.min(d, monthDays[m - 1]!)).padStart(2, '0')}` : ''});
  const list = useMemo(countries, []);
  return (
    <div class="editor">
      <div class="editor-preview"><CardFace reply={initial} card={card} compact /></div>

      <AliasSection profile={profile} />

      <section class="panel">
        <h2>Immagine</h2>
        <div class="file-row">
          {(['photo', 'cover'] as const).map(key => (
            <div key={key} class="file-pick">
              <label class="secondary file-btn">
                <Icon name="camera" size={20} /> {key === 'photo' ? 'Scegli foto' : 'Scegli copertina'}
                <input type="file" class="sr-only" accept="image/jpeg,image/png,image/webp" disabled={image.busy || save.busy}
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
                {a === 'initial' ? <span class="initial">{initial.alias.slice(0, 1)}</span> : <Icon name={a} size={26} />}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset class="choice">
          <legend>Colore</legend>
          <div class="swatches">
            {(Object.keys(colors) as CardColor[]).map(k => (
              <button key={k || 'base'} type="button" class="swatch" style={{background: colors[k].bg}} aria-pressed={card.color === k}
                aria-label={colors[k].label} title={colors[k].label} onClick={() => patch({color: k})} />
            ))}
          </div>
        </fieldset>
      </section>

      <section class="panel">
        <h2>Chi sei</h2>
        <label for="nickname">Soprannome</label>
        <input id="nickname" value={card.nickname} maxLength={32} placeholder={initial.alias} onInput={e => patch({nickname: e.currentTarget.value})} />
        <p class="hint">Compare al posto dell'alias sulla tua scheda. Partite e classifica usano sempre l'alias.</p>
        <label for="bio">Biografia</label>
        <textarea id="bio" rows={3} value={card.bio} maxLength={160} onInput={e => patch({bio: e.currentTarget.value.replace(/[\r\n]/g, ' ')})} />
        <p class="hint counter">{card.bio.length} su 160</p>
      </section>

      <section class="panel">
        <h2>Come giochi</h2>
        <Choice label="Attaccante o difensore?" value={card.role} options={roles} onPick={role => patch({role})} />
        <Choice label="Mano" value={card.hand} options={hands} onPick={hand => patch({hand})} />
        <Choice label="Colpo preferito" value={card.shot} options={shots} onPick={shot => patch({shot})} />
      </section>

      <section class="panel">
        <h2>Da dove giochi</h2>
        <label for="country">Paese</label>
        <select id="country" value={card.country} onChange={e => patch({country: e.currentTarget.value})}>
          <option value="">Non indicato</option>
          {list.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        <label for="home">Tavolo di casa</label>
        <input id="home" value={card.home} maxLength={40} placeholder="Il bar, l'oratorio, l'ufficio…" onInput={e => patch({home: e.currentTarget.value})} />
        <fieldset class="choice">
          <legend>Compleanno, senza anno</legend>
          <div class="birthday">
            <label for="bday" class="sr-only">Giorno</label>
            <select id="bday" value={day || ''} onChange={e => setBirthday(month || 1, Number(e.currentTarget.value))}>
              <option value="">Giorno</option>
              {Array.from({length: month ? monthDays[month - 1]! : 31}, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
            <label for="bmonth" class="sr-only">Mese</label>
            <select id="bmonth" value={month || ''} onChange={e => setBirthday(Number(e.currentTarget.value), day || 1)}>
              <option value="">Mese</option>
              {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            {card.birthday && <button type="button" class="link" onClick={() => patch({birthday: ''})}>Togli</button>}
          </div>
        </fieldset>
      </section>

      <section class="panel">
        <h2>Chi vede la scheda</h2>
        <div class="chips" role="radiogroup" aria-label="Chi vede la scheda">
          {(Object.keys(visibilities) as Visibility[]).map(v => (
            <button key={v} type="button" role="radio" class="chip" aria-checked={visibility === v}
              onClick={() => { show(v); dirty(true); }}>{visibilities[v].label}</button>
          ))}
        </div>
        <p class="hint">{visibilities[visibility].hint} Alias, numero, Elo e classifica restano sempre visibili; nome e cognome restano privati.</p>
      </section>

      <div class="save-dock">
        <Message error={save.error} />
        <div class="dock-buttons">
          <button type="button" class="secondary" disabled={save.busy} onClick={leave}>Annulla</button>
          <Busy class="primary" busy={save.busy} disabled={!changed || image.busy} onClick={() => save.run()}>Salva profilo</Busy>
        </div>
      </div>
    </div>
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
      <p class="hint">Lo vedono tutti, in partita e in classifica. Il numero lo distingue da chi ha il tuo stesso alias: per farti trovare dai il tuo alias con il numero.</p>
      {waiting ? <p class="hint">Potrai cambiarlo di nuovo dal {dateTime(current.next!)}.</p>
        : !open ? <button type="button" class="secondary" onClick={() => setOpen(true)}>Cambia alias</button>
        : (
          <form onSubmit={e => { e.preventDefault(); if (ok) void change.run(); }}>
            <label for="new-alias">Nuovo alias</label>
            <input id="new-alias" value={value} minLength={3} maxLength={32} autoComplete="off" onInput={e => setValue(e.currentTarget.value)} />
            <p class="hint">Si può cambiare una volta ogni 30 giorni. Il numero resta lo stesso se è libero.</p>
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

export function FriendsSummary({onOpen}: {onOpen: (v: ProfileView) => void}) {
  const {contacts} = useStore(social);
  useEffect(() => { void syncSocial().catch(() => {}); }, []);
  const friends = contacts.filter(c => c.relation === 'friend').length, requests = contacts.filter(c => c.relation === 'incoming').length;
  return (
    <div class="group">
      <button type="button" class="group-row" onClick={() => onOpen({kind: 'friends'})}>
        <Icon name="friends" /><span class="grow"><span class="title">Amici</span>
          <span class="sub">{requests ? `${requests} ${requests === 1 ? 'richiesta' : 'richieste'} da accettare` : friends ? `${friends} ${friends === 1 ? 'amico' : 'amici'}` : 'Cerca i giocatori con cui giochi'}</span></span>
        {requests > 0 && <span class="count">{requests}</span>}
        <Icon name="chevron" size={20} />
      </button>
      <button type="button" class="group-row" onClick={() => onOpen({kind: 'versus'})}>
        <Icon name="versus" /><span class="grow"><span class="title">Testa a testa</span><span class="sub">Con chi vinci e contro chi perdi</span></span>
        <Icon name="chevron" size={20} />
      </button>
    </div>
  );
}

export function Friends({playerId, onOpen}: {playerId: string; onOpen: (v: ProfileView) => void}) {
  const list = useStore(social), [query, setQuery] = useState('');
  const {fav, toggle} = useFavourites(playerId);
  const refresh = useAction(async () => { await syncSocial(true); });
  useEffect(() => { void refresh.run(); }, []);
  const change = useAction(async (name: string, action: ContactAction) => {
    await changeContact(name, action);
    if (action === 'request') setQuery('');
  });
  const act = (name: string, action: ContactAction, cls = 'secondary') => (
    <button type="button" class={cls} disabled={change.busy} onClick={() => {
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
  return (
    <>
      <form class="panel search" onSubmit={e => { e.preventDefault(); if (q.length >= 3) onOpen({kind: 'player', who: q}); }}>
        <label for="find">Cerca un giocatore</label>
        <div class="search-row">
          <input id="find" value={query} maxLength={37} autoComplete="off" autoCapitalize="off" placeholder="Alias o alias#numero" onInput={e => setQuery(e.currentTarget.value)} />
          <button type="submit" class="secondary" disabled={q.length < 3} aria-label="Mostra scheda"><Icon name="search" size={20} /></button>
        </div>
        <p class="hint">Se più giocatori hanno lo stesso alias, aggiungi il loro numero: Mario#0193.</p>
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
                <button type="button" class="contact-name" onClick={() => onOpen({kind: 'player', who: who(c)})}>{c.alias}<span class="tag">{tagText(c.tag)}</span></button>
                <div class="contact-actions">{act(who(c), 'accept', 'primary')}{act(who(c), 'decline')}</div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section class="panel">
        <h2>Classifica amici</h2>
        {!friends.length && <p class="hint">Quando un giocatore accetta la tua richiesta compare qui, con il suo Elo. I preferiti hanno la stella.</p>}
        <ol class="friend-rank">
          {friends.map((c, i) => (
            <li key={who(c)}>
              <span class="rank num">{i + 1}</span>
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
      <Busy class="link" busy={refresh.busy} onClick={() => refresh.run()}>Aggiorna amici</Busy>
    </>
  );
}

// ---- Another player's card -------------------------------------------------------------------------------------------
export function OtherPlayer({who: name, me, playerId}: {who: string; me: string; playerId: string}) {
  const result = useResource(() => loadCard(name), [name]);
  const list = useStore(social);
  const history = useResource(() => authed(myHistory), []);
  const {fav, toggle} = useFavourites(playerId);
  const change = useAction(async (action: ContactAction) => {
    if (['remove', 'block'].includes(action) && !confirm(`${actions[action]}?`)) return;
    await changeContact(handle(c!.alias, c!.tag), action);
  });
  const c = result.data;
  if (!c) return <><Message error={result.error} />{result.loading && <p role="status">Caricamento della scheda…</p>}</>;
  const key = handle(c.alias, c.tag), self = key === me;
  const rel = list.contacts.find(x => who(x) === key)?.relation;
  const vs = history.data ? comparisons(history.data.items, me).vs.get(key) : undefined;
  return (
    <>
      <CardFace reply={c} card={c.card} />
      {vs && <p class="versus-line">Contro di te: <strong class="num">{vs.wins}</strong> vinte da te, <strong class="num">{vs.played - vs.wins}</strong> perse</p>}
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
        {first.data && !vs.size && <p class="hint">Gioca una partita confermata per vedere i confronti.</p>}
        <ul class="contact-list">
          {[...vs].sort((a, b) => b[1].played - a[1].played).map(([h, v]) => (
            <li key={h}>{name(h)}<span class="wl num"><span class="w">{v.wins}</span> – <span class="l">{v.played - v.wins}</span></span></li>
          ))}
        </ul>
        <p class="hint">Calcolato su questo telefono da {rows.length} {rows.length === 1 ? 'partita' : 'partite'} dello storico, senza quelle annullate.</p>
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

export function DirectInvites({match, free, now}: {match: MatchDetail; free: Seat[]; now: number}) {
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
  const revoke = useAction(async (id: string) => {
    await authed((t) => api.socialAnswer(t, id, 'revoke'));
    staleSocial();
    await syncSocial(true);
  });
  return (
    <>
      <Busy busy={refresh.busy} onClick={() => refresh.run()}>
        {show ? 'Aggiorna posti riservati' : 'Invita amici senza QR'}
      </Busy>
      <Message error={refresh.error ?? send.error ?? revoke.error} />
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
                        if (alias) void send.run(alias, seat);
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
                      <button type="submit" disabled={send.busy}>
                        Invita in {seat.team}
                        {seat.slot + 1}
                      </button>
                    </form>
                  ) : (
                    <p class="hint">Nessun altro amico disponibile. Aggiungi amici dal Profilo.</p>
                  )}
                </div>
              );
            })}
          <p class="hint">L’amico trova l’invito in Gioca. Per liberare un posto riservato, revoca l’invito.</p>
        </div>
      )}
    </>
  );
}
