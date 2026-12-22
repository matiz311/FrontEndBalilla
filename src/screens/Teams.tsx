import {useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {requestId} from '../lib/ids';
import {handle, social, syncSocial} from '../lib/social';
import {useStore} from '../lib/store';
import {forgetTeams, memberHandle, memberName, myTeams, roleText} from '../lib/teams';
import {invalidateMatches} from '../lib/views';
import type {SavedTeam, TeamMember, TeamMemberInput} from '../lib/types';
import {Icon} from '../components/icons';
import {Busy, Message, Screen, useAction} from '../components/ui';

/** Teams as entities of their own (owner, 22/12/2026; ADR 0019): a name that can change, one or two players, a record. */
export function Teams() {
  const list = useResource(() => authed(myTeams), []);
  const [edit, setEdit] = useState<SavedTeam | 'new' | null>(null);
  const reload = () => { forgetTeams(); void list.reload(); };
  const remove = useAction(async (t: SavedTeam) => {
    if (!confirm(t.mine ? `Eliminare la squadra ${t.name}? Le partite giocate restano.` : `Uscire dalla squadra ${t.name}?`)) return;
    await authed(s => api.removeTeam(s, t.id));
    reload();
  });
  if (edit) return <TeamEditor team={edit === 'new' ? null : edit} onDone={saved => { setEdit(null); if (saved) { invalidateMatches(); reload(); } }} />;
  const line = (label: string, r: SavedTeam['matches']) => <div><dt>{label}</dt><dd class="num">{r.played ? `${r.won} su ${r.played}` : '–'}</dd></div>;
  return (
    <Screen title="Squadre" back={{name: 'friends'}}>
      <button type="button" class="primary" onClick={() => setEdit('new')}>Crea una squadra</button>
      <Message error={list.error ?? remove.error} />
      {list.loading && !list.data && <p role="status">Caricamento…</p>}
      {list.data && !list.data.items.length && <p class="hint">Nessuna squadra ancora.</p>}
      {list.data?.items.map(t => (
        <article key={t.id} class="panel team-card" aria-label={`Squadra ${t.name}`}>
          <h2>{t.name}</h2>
          <ul>
            {t.members.map((m, i) => <li key={i}><span class="grow ellipsis">{memberName(m)}{m.alias && !m.me && <span class="tag">{handle('', m.tag)}</span>}</span>
              {m.role && <span class="pc-role">{roleText[m.role]}</span>}</li>)}
          </ul>
          <dl class="pc-stats">{line('Partite vinte', t.matches)}{line('Amichevoli vinte', t.friendly)}</dl>
          <div class="pc-actions">
            {t.mine && <button type="button" class="secondary" aria-label={`Modifica ${t.name}`} onClick={() => setEdit(t)}><Icon name="edit" size={20} /> Modifica</button>}
            <button type="button" class="link" disabled={remove.busy} aria-label={`${t.mine ? 'Elimina' : 'Esci da'} ${t.name}`} onClick={() => void remove.run(t)}>{t.mine ? 'Elimina' : 'Esci'}</button>
          </div>
        </article>
      ))}
    </Screen>
  );
}

interface Place {who: string; label: string}   // who: 'me', «alias#0193» of a friend, or '' for a free name
const placeOf = (m: TeamMember | undefined, fallback: string): Place => (m ? {who: m.me ? 'me' : m.alias ? memberHandle(m) : '', label: m.label} : {who: fallback, label: ''});

function TeamEditor({team, onDone}: {team: SavedTeam | null; onDone: (saved: boolean) => void}) {
  const friends = useStore(social).contacts.filter(c => c.relation === 'friend').map(c => handle(c.alias, c.tag));
  useEffect(() => { void syncSocial().catch(() => undefined); }, []);
  const [id] = useState(() => team?.id ?? requestId());
  const [name, setName] = useState(team?.name ?? '');
  const [places, setPlaces] = useState<[Place, Place]>([placeOf(team?.members[0], 'me'), placeOf(team?.members[1], '')]);
  const [attacker, setAttacker] = useState<0 | 1 | null>(() => { const m = team?.members; const a = m?.findIndex(x => x.role === 'attack') ?? -1, d = m?.findIndex(x => x.role === 'defence') ?? -1;
    return a >= 0 ? a as 0 | 1 : d >= 0 ? (1 - d) as 0 | 1 : null; });
  const set = (i: 0 | 1, p: Partial<Place>) => setPlaces(old => old.map((x, j) => (j === i ? {...x, ...p} : x)) as [Place, Place]);
  const shown = (p: Place, i: number) => (p.who === 'me' ? 'Tu' : p.who ? p.who.replace(/#\d+$/, '') : p.label.trim() || `Giocatore ${i + 1}`);
  const save = useAction(async () => {
    const members = places.map((p, i): TeamMemberInput => ({
      ...(p.who === 'me' ? {me: true as const} : p.who ? {alias: p.who} : {label: p.label}),
      role: attacker === null ? null : attacker === i ? 'attack' : 'defence'}));
    await authed(t => api.saveTeam(t, id, name, members));
    onDone(true);
  });
  const same = places[0].who !== '' && places[0].who === places[1].who;
  return (
    <Screen title={team ? 'Modifica squadra' : 'Nuova squadra'} onBack={() => onDone(false)}>
      <form class="panel" onSubmit={e => { e.preventDefault(); if (name.trim() && !same) void save.run(); }}>
        <label for="team-name">Nome della squadra</label>
        <input id="team-name" value={name} maxLength={24} autoComplete="off" onInput={e => setName(e.currentTarget.value)} />
        {([0, 1] as const).map(i => {
          const p = places[i], n = i === 0 ? 'Primo giocatore' : 'Secondo giocatore';
          return (
            <div key={i}>
              <label for={`place-${i}`}>{n}</label>
              <select id={`place-${i}`} value={p.who} onChange={e => set(i, {who: e.currentTarget.value})}>
                <option value="me">Tu</option>
                {[...new Set([...friends, ...(p.who && p.who !== 'me' ? [p.who] : [])])].map(f => <option key={f} value={f}>{f}</option>)}
                <option value="">Un altro nome</option>
              </select>
              {p.who === '' && <input aria-label={`Nome del ${n.toLowerCase()}`} placeholder="Nome (facoltativo)" value={p.label} maxLength={24} autoComplete="off" onInput={e => set(i, {label: e.currentTarget.value})} />}
            </div>
          );
        })}
        {same && <p class="error" role="alert">Scegli due giocatori diversi.</p>}
        <fieldset class="choice">
          <legend>Chi attacca di solito?</legend>
          <div class="chips">
            {([0, 1] as const).map(i => <button key={i} type="button" class="chip" aria-pressed={attacker === i} onClick={() => setAttacker(attacker === i ? null : i)}>{shown(places[i], i)}</button>)}
          </div>
        </fieldset>
        <Message error={save.error} />
        <div class="wizard-actions">
          <Busy type="submit" class="primary" busy={save.busy} disabled={!name.trim() || same}>Salva squadra</Busy>
          <button type="button" class="link" onClick={() => onDone(false)}>Annulla</button>
        </div>
      </form>
    </Screen>
  );
}
