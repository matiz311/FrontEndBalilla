import {useCallback, useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {useCritical} from '../lib/critical';
import {elo, remaining} from '../lib/format';
import {session} from '../lib/session';
import {useStore} from '../lib/store';
import {
  avatars,
  roles,
  thumbnail,
  loadCard,
  comparisons,
  changeContact,
  social,
  syncSocial,
  staleSocial,
} from '../lib/social';
import {invalidateMatches, myHistory} from '../lib/views';
import {inviteTokens} from '../lib/drafts';
import {beforeInvite} from '../lib/match-traffic';
import {navigate} from '../lib/router';
import type {
  CardReply,
  ContactAction,
  HistoryItem,
  PlayerCard,
  SeatInvite,
  Visibility,
  MatchDetail,
} from '../lib/types';
import type {Seat} from '../lib/roster';
import {Busy, Message, useAction, useNow, useRefreshOnResume} from './ui';

const actions: Record<ContactAction, string> = {
  request: 'Chiedi amicizia',
  accept: 'Accetta amicizia',
  decline: 'Rifiuta richiesta',
  cancel: 'Ritira richiesta',
  remove: 'Rimuovi amico',
  block: 'Blocca',
  unblock: 'Sblocca',
};
const vision: Record<Visibility, string> = {
  private: 'Solo io',
  friends: 'Amici',
  public: 'Tutti i giocatori con account',
};
const src = (data: string) => 'data:image/webp;base64,' + data;
type Card = CardReply & {card: PlayerCard};

function Portrait({card, alias}: {card: PlayerCard; alias: string}) {
  return (
    <>
      {card.cover && <img src={src(card.cover)} alt="Copertina" width="100%" />}
      {card.photo ? (
        <img width="80" height="80" alt="Foto profilo" src={src(card.photo)} />
      ) : (
        <span class="avatar team-A">{card.avatar === 'initial' ? alias.slice(0, 1) : avatars[card.avatar]}</span>
      )}
    </>
  );
}

function Editor({initial, done}: {initial: Card; done: () => void}) {
  const [card, set] = useState(initial.card),
    [visibility, show] = useState(initial.visibility);
  const [changed, dirty] = useState(false);
  useCritical(changed, 'modifica profilo');
  const patch = (part: Partial<PlayerCard>) => {
    set((p) => ({...p, ...part}));
    dirty(true);
  };
  const image = useAction(async (file: File, key: 'photo' | 'cover') => {
    patch({[key]: await thumbnail(file, key === 'cover')});
  });
  const save = useAction(async () => {
    await authed((t) => api.socialSave(t, card, visibility, initial.revision));
    dirty(false);
    done();
  });
  return (
    <section class="panel">
      <h2>Modifica scheda</h2>
      <Portrait card={card} alias={initial.alias} />
      {(['photo', 'cover'] as const).map((key) => (
        <div key={key}>
          <label>
            {key === 'photo' ? 'Scegli foto' : 'Scegli copertina'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={image.busy || save.busy}
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                if (file) void image.run(file, key);
                e.currentTarget.value = '';
              }}
            />
          </label>
          {card[key] && (
            <button type="button" class="link" onClick={() => patch({[key]: ''})}>
              {key === 'photo' ? 'Rimuovi foto' : 'Rimuovi copertina'}
            </button>
          )}
        </div>
      ))}
      <Message error={image.error} />
      <label>
        Avatar senza foto
        <select
          value={card.avatar}
          onChange={(e) => patch({avatar: e.currentTarget.value as PlayerCard['avatar']})}
        >
          {Object.entries(avatars).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Soprannome
        <input value={card.nickname} maxLength={32} onInput={(e) => patch({nickname: e.currentTarget.value})} />
      </label>
      <label>
        Biografia
        <textarea
          rows={3}
          value={card.bio}
          maxLength={160}
          onInput={(e) => patch({bio: e.currentTarget.value.replace(/[\r\n]/g, ' ')})}
        />
      </label>
      <label>
        Ruolo preferito
        <select value={card.role} onChange={(e) => patch({role: e.currentTarget.value as PlayerCard['role']})}>
          {Object.entries(roles).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Chi vede la scheda
        <select
          value={visibility}
          onChange={(e) => {
            show(e.currentTarget.value as Visibility);
            dirty(true);
          }}
        >
          {Object.entries(vision).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <p class="hint">
        La scelta include foto e statistiche. Alias e classifica restano pubblici. Nome e cognome restano privati.
      </p>
      <Message error={save.error} />
      <Busy class="primary" busy={save.busy} disabled={!changed || image.busy} onClick={() => save.run()}>
        Salva scheda
      </Busy>
      <button type="button" disabled={save.busy} onClick={done}>
        Annulla modifiche
      </button>
    </section>
  );
}

function CardView({alias, self = false}: {alias: string; self?: boolean}) {
  const result = useResource(() => loadCard(alias), [alias]);
  const [editing, edit] = useState(false);
  const c = result.data;
  if (result.error || !c)
    return (
      <>
        <Message error={result.error} />
        {result.loading && <p>Caricamento…</p>}
      </>
    );
  if (editing)
    return (
      <Editor
        initial={c}
        done={() => {
          edit(false);
          void result.reload();
        }}
      />
    );
  const {played, wins, peakMilli} = c.totals;
  return (
    <section class="panel">
      <h2>{c.card.nickname || c.alias}</h2>
      <Portrait card={c.card} alias={c.alias} />
      <p>{c.card.bio}</p>
      <p>Ruolo preferito · {roles[c.card.role]}</p>
      <p>
        Elo {elo(c.ratingMilli)} · Massimo {elo(peakMilli)}
      </p>
      <p>
        {played} {played === 1 ? 'partita' : 'partite'} · {wins} {wins === 1 ? 'vinta' : 'vinte'} · {played - wins}{' '}
        {played - wins === 1 ? 'persa' : 'perse'}{' '}
        {played > 0 && '· ' + Math.round((wins * 100) / played) + '% di vittorie'}
      </p>
      {played > 0 && (
        <p>
          🏅 Esordio {wins > 0 && ' · Prima vittoria'} {wins >= 10 && ' · Dieci vittorie'}{' '}
          {played >= 50 && ' · Veterano'}
        </p>
      )}
      {self && (
        <>
          <p>Visibilità · {vision[c.visibility]}</p>
          <button type="button" onClick={() => edit(true)}>
            Modifica scheda
          </button>
        </>
      )}
    </section>
  );
}

// Only load older history on explicit request. No second feed of results or live goals.
function Comparisons({alias}: {alias: string}) {
  const first = useResource(() => authed(myHistory), []);
  const [older, setOlder] = useState<HistoryItem[]>([]),
    [next, setNext] = useState<string | null | undefined>();
  const cursor = next === undefined ? first.data?.nextCursor : next;
  const more = useAction(async () => {
    if (!cursor) return;
    const r = await authed((t) => api.myHistory(t, cursor, 50));
    setOlder((old) => old.concat(r.items));
    setNext(r.nextCursor);
  });
  const rows = [...(first.data?.items ?? []), ...older];
  const {partner, rival, vs} = comparisons(rows, alias);
  return (
    <section class="panel">
      <h2>Testa a testa</h2>
      <p class="hint">Calcolato sul telefono su {rows.length} voci dello storico. Escluse le partite annullate.</p>
      {partner && (
        <p>
          Più vittorie insieme · {partner[0]} ({partner[1]})
        </p>
      )}
      {rival && (
        <p>
          Più sconfitte contro · {rival.alias} ({rival.losses})
        </p>
      )}
      {[...vs].map(([name, v]) => (
        <p key={name}>
          {name} · {v.wins} vinte, {v.played - v.wins} perse
        </p>
      ))}
      <Message error={first.error ?? more.error} />
      {cursor && (
        <Busy busy={more.busy} onClick={() => more.run()}>
          Includi altre partite
        </Busy>
      )}
    </section>
  );
}

function favourites(key: string): string[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(items)) return items.filter((x) => typeof x === 'string');
  } catch {}
  return [];
}
function Friends({playerId}: {playerId: string}) {
  const list = useStore(social),
    [query, setQuery] = useState(''),
    [who, inspect] = useState('');
  const key = 'balilla.favourites.' + playerId;
  const [fav, setFav] = useState(() => favourites(key));
  const refresh = useAction(async () => {
    inspect('');
    await syncSocial(true);
  });
  useEffect(() => {
    void refresh.run();
  }, []);
  const change = useAction(async (alias: string, action: ContactAction) => {
    await changeContact(alias, action);
    if (action === 'block' || action === 'remove') inspect('');
    if (action === 'request') setQuery('');
  });
  const button = (name: string, action: ContactAction) => (
    <button
      type="button"
      disabled={change.busy || !name.trim()}
      onClick={() => {
        if (['remove', 'block'].includes(action) && !confirm(actions[action] + ' ' + name + '?')) return;
        void change.run(name, action);
      }}
    >
      {actions[action]}
    </button>
  );
  const friends = list.contacts
    .filter((c) => c.relation === 'friend')
    .sort((a, b) => Number(fav.includes(b.alias)) - Number(fav.includes(a.alias)));
  return (
    <section class="panel">
      <h2>Amici</h2>
      <label>
        Alias del giocatore
        <input
          value={query}
          maxLength={32}
          onInput={(e) => {
            setQuery(e.currentTarget.value);
            inspect('');
          }}
        />
      </label>
      <button type="button" disabled={query.trim().length < 3} onClick={() => inspect(query.trim())}>
        Mostra scheda
      </button>
      {button(query, 'request')}
      {button(query, 'block')}
      <Busy class="link" busy={refresh.busy} onClick={() => refresh.run()}>
        Aggiorna amici
      </Busy>
      <Message error={change.error ?? refresh.error} />
      {who && (
        <>
          <p>Scheda di {who}</p>
          <CardView key={who} alias={who} />
          <button type="button" onClick={() => inspect('')}>
            Chiudi scheda
          </button>
        </>
      )}
      {list.contacts
        .filter((c) => c.relation !== 'friend')
        .map((c) => (
          <div key={c.alias}>
            <p>
              {c.alias} ·{' '}
              {c.relation === 'incoming'
                ? 'Richiesta ricevuta'
                : c.relation === 'blocked'
                  ? 'Bloccato'
                  : 'Richiesta inviata'}
            </p>
            {c.relation === 'incoming' ? (
              <>
                {button(c.alias, 'accept')}
                {button(c.alias, 'decline')}
                {button(c.alias, 'block')}
              </>
            ) : (
              button(c.alias, c.relation === 'blocked' ? 'unblock' : 'cancel')
            )}
          </div>
        ))}
      <h3>Amici e preferiti ({friends.length})</h3>
      {friends.map(({alias}) => (
        <details key={alias}>
          <summary>
            {fav.includes(alias) ? '★ ' : ''}
            {alias}
          </summary>
          <button type="button" onClick={() => inspect(alias)}>
            Scheda di {alias}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = fav.includes(alias) ? fav.filter((n) => n !== alias) : fav.concat(alias);
              setFav(next);
              try {
                localStorage.setItem(key, JSON.stringify(next));
              } catch {}
            }}
          >
            {fav.includes(alias) ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
          </button>
          {button(alias, 'remove')}
          {button(alias, 'block')}
        </details>
      ))}
      {friends.length > 0 && (
        <>
          <h3>Classifica amici</h3>
          <ol>
            {[...friends]
              .sort((a, b) => b.ratingMilli! - a.ratingMilli!)
              .map((c) => (
                <li key={c.alias}>
                  {c.alias} · {elo(c.ratingMilli!)}
                </li>
              ))}
          </ol>
        </>
      )}
    </section>
  );
}
export function Community({alias, playerId}: {alias: string; playerId: string}) {
  const [tab, go] = useState('');
  return (
    <>
      {['La mia scheda', 'Amici', 'Testa a testa'].map((name) => (
        <button type="button" key={name} aria-expanded={tab === name} onClick={() => go(tab === name ? '' : name)}>
          {name}
        </button>
      ))}
      {tab === 'La mia scheda' && <CardView alias={alias} self />}
      {tab === 'Amici' && <Friends playerId={playerId} />}
      {tab === 'Testa a testa' && <Comparisons alias={alias} />}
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
      {requests > 0 && <p>Richieste di amicizia in Profilo · {requests}</p>}
      {invites
        .filter((i) => i.direction === 'received' && i.expiresAt > now)
        .map((i) => (
          <section class="panel" key={i.id}>
            <h2>Invito di {i.alias}</h2>
            <p>
              {i.format} · Squadra {i.team}, posto {i.slot + 1} · {remaining(i.expiresAt, now)}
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
      !match.participants.some((p) => p.alias === c.alias) &&
      !sent.some((i) => i.alias === c.alias),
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
        {...r, matchId: match.matchId, team, slot, alias, direction: 'sent', format: match.format},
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
                            <option key={c.alias} value={c.alias}>
                              {c.alias}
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
