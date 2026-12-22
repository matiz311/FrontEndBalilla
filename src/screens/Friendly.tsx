import {useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {useCritical} from '../lib/critical';
import {requestId} from '../lib/ids';
import {handle, social, syncSocial} from '../lib/social';
import {myCard} from '../lib/cards';
import {forgetTeams, memberName, myTeams} from '../lib/teams';
import {friendlySide} from '../lib/training';
import {session} from '../lib/session';
import {useStore} from '../lib/store';
import type {FriendlyMatch, Format, PlayRole, SavedTeam} from '../lib/types';
import {FriendlyRow} from '../components/Training';
import {StyleChoice} from '../components/StyleChoice';
import {SoloScoreboard, writeSolo} from '../components/SoloScore';
import {Link, Message, Screen, useAction} from '../components/ui';

// Friendly match (owner, 21/12/2026; BackendBalilla ADR 0027): one phone keeps the score, nobody else signs or needs an
// account, no Elo. The result is saved for the player who kept it. The match in progress and the results not yet sent
// stay on this phone, so a restart or a missing network loses nothing.
interface Current extends Pick<FriendlyMatch, 'roles' | 'teamNames' | 'teamId' | 'style'> {id: string; format: Format; names: string[]; startedAt: number}
const CURRENT = 'balilla.friendly.current';
const UNSENT = 'balilla.friendly.unsent';
const read = <T,>(key: string, fallback: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; } };
const write = (key: string, v: unknown) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage off */ } };

/** Results saved on the phone and not yet on the server: sent again at every opening. */
async function sendUnsent(): Promise<number> {
  const unsent = read<FriendlyMatch[]>(UNSENT, []);
  const left: FriendlyMatch[] = [];
  for (const f of unsent) {
    try { await authed(t => api.saveFriendly(t, f)); } catch { left.push(f); }
  }
  write(UNSENT, left.length ? left : null);
  return left.length;
}

const clean = (n: string) => n.replace(/\s+/g, ' ').trim().slice(0, 24);
const flip = (r: PlayRole | null): PlayRole | null => (r === 'attack' ? 'defence' : r === 'defence' ? 'attack' : null);
/** «Attacco tu, difesa Luca», for the side of the scoreboard. */
function detail(c: Current, side: 'mine' | 'theirs'): string | undefined {
  const at = side === 'mine' ? 0 : 2, names = ['Tu', ...c.names];
  if (!c.roles?.[at]) return undefined;
  const who = (role: PlayRole) => { const i = c.roles![at] === role ? at : at + 1; return i === 0 ? 'tu' : names[i] || (side === 'mine' ? 'compagno' : i === 2 ? 'primo' : 'secondo'); };
  return `Attacco ${who('attack')}, difesa ${who('defence')}`;
}

export function Friendly() {
  const me = session.get()?.accountId ?? '';
  const [current, setCurrent] = useState<Current | null>(() => read<Current | null>(CURRENT, null));
  const [format, setFormat] = useState<Format>('1v1');
  const [names, setNames] = useState<[string, string, string]>(['', '', '']);
  const name = (i: 0 | 1 | 2, v: string) => setNames(old => old.map((n, j) => (j === i ? v : n)) as [string, string, string]);
  const [team, setTeam] = useState<SavedTeam | null>(null);
  const [theirTeam, setTheirTeam] = useState('');
  const [myRole, setMyRole] = useState<PlayRole | null>(null);
  const [theirRole, setTheirRole] = useState<PlayRole | null>(null);   // of the first opponent
  const [style, setStyle] = useState(() => myCard(me).learning);
  const [done, setDone] = useState<string | null>(null);
  const [unsent, setUnsent] = useState(() => read<FriendlyMatch[]>(UNSENT, []).length);
  useCritical(!!current, 'amichevole');
  const list = useResource(() => authed(t => api.myFriendly(t, null, 3)), []);
  // Teams and friends only make the form quicker: without them (or with an older service) names are typed as before.
  const teams = useResource(() => authed(myTeams).catch(() => ({items: [] as SavedTeam[]})), []);
  const friends = useStore(social).contacts.filter(c => c.relation === 'friend');
  useEffect(() => { void syncSocial().catch(() => undefined); if (unsent) void sendUnsent().then(n => { setUnsent(n); list.reload(); }); }, []);

  const mineTeams = (teams.data?.items ?? []).filter(t => t.members.some(m => m.me));
  const pickTeam = (t: SavedTeam) => {
    if (team?.id === t.id) { setTeam(null); return; }
    const self = t.members.find(m => m.me), mate = t.members.find(m => !m.me);
    setTeam(t); setMyRole(self?.role ?? flip(mate?.role ?? null));
    if (mate && (mate.alias || mate.label)) name(0, memberName(mate));
  };
  const start = () => {
    const doubles = format === '2v2', roles = [myRole, flip(myRole), theirRole, flip(theirRole)], teamNames = [team?.name ?? '', clean(theirTeam)], practised = clean(style);
    const c: Current = {id: requestId(), format, names: (doubles ? names : names.slice(1, 2)).map(clean), startedAt: Date.now(),
      ...(doubles && roles.some(Boolean) && {roles}), ...(doubles && teamNames.some(Boolean) && {teamNames}), ...(doubles && team && {teamId: team.id}), ...(practised && {style: practised})};
    write(CURRENT, c); setCurrent(c); setDone(null);
  };
  const save = useAction(async (score: [number, number], startedAt: number) => {
    const f: FriendlyMatch = {...current!, team: 'A', score, startedAt, endedAt: Math.max(startedAt, Date.now())};
    write(UNSENT, [...read<FriendlyMatch[]>(UNSENT, []).filter(x => x.id !== f.id), f]);
    write(CURRENT, null); writeSolo(`friendly-${f.id}`, null); setCurrent(null);
    const left = await sendUnsent();
    setUnsent(left);
    if (f.teamId) forgetTeams();
    setDone(left ? `Risultato ${score[0]} – ${score[1]} salvato sul telefono: lo invio appena torna la rete.` : `Risultato ${score[0]} – ${score[1]} salvato.`);
    list.reload();
  });
  const quit = () => { if (!current) return; writeSolo(`friendly-${current.id}`, null); write(CURRENT, null); setCurrent(null); };

  if (current) {
    return (
      <Screen title="Amichevole" back={{name: 'play'}}>
        <SoloScoreboard id={`friendly-${current.id}`} mine="A" closeLabel="Chiudi e salva"
          names={{A: friendlySide(current, 'mine'), B: friendlySide(current, 'theirs')}} details={{A: detail(current, 'mine'), B: detail(current, 'theirs')}}
          onClose={(score, at) => void save.run(score, at)} />
        <h2 class="more-title">Altre azioni</h2>
        <button type="button" class="link" onClick={quit}>Annulla l’amichevole</button>
      </Screen>
    );
  }

  const field = (i: 0 | 1 | 2, id: string, label: string) => <>
    <label for={id}>{label} (facoltativo)</label>
    <input id={id} maxLength={24} value={names[i]} autoComplete="off" list="f-friends" onInput={e => name(i, e.currentTarget.value)} />
  </>;
  const attack = (legend: string, first: string, second: string, value: PlayRole | null, set: (r: PlayRole | null) => void) => (
    <fieldset class="choice">
      <legend>{legend}</legend>
      <div class="chips">
        <button type="button" class="chip" aria-pressed={value === 'attack'} onClick={() => set(value === 'attack' ? null : 'attack')}>{first}</button>
        <button type="button" class="chip" aria-pressed={value === 'defence'} onClick={() => set(value === 'defence' ? null : 'defence')}>{second}</button>
      </div>
    </fieldset>
  );
  return (
    <Screen title="Amichevole" back={{name: 'play'}}>
      <Message error={save.error} info={done} />
      {unsent > 0 && <p class="hint" role="status">{unsent === 1 ? 'Un risultato' : `${unsent} risultati`} in attesa di rete.</p>}
      <fieldset class="choice">
        <legend>Formato</legend>
        <div class="chips">
          <button type="button" class="chip" aria-pressed={format === '1v1'} onClick={() => setFormat('1v1')}>Singolo</button>
          <button type="button" class="chip" aria-pressed={format === '2v2'} onClick={() => setFormat('2v2')}>Doppio</button>
        </div>
      </fieldset>
      <form onSubmit={e => { e.preventDefault(); start(); }}>
        <datalist id="f-friends">{friends.map(c => <option key={handle(c.alias, c.tag)} value={c.alias} />)}</datalist>
        {format === '2v2' ? <>
          <section class="panel">
            <h2>La tua squadra</h2>
            {mineTeams.length > 0 && <div class="chips" role="group" aria-label="Le tue squadre">
              {mineTeams.map(t => <button key={t.id} type="button" class="chip" aria-pressed={team?.id === t.id} onClick={() => pickTeam(t)}>{t.name}</button>)}
            </div>}
            {field(0, 'f-mate', 'Il tuo compagno')}
            {attack('Chi attacca da voi?', 'Tu', clean(names[0]) || 'Il compagno', myRole, setMyRole)}
          </section>
          <section class="panel">
            <h2>Avversari</h2>
            {field(1, 'f-opp1', 'Primo avversario')}
            {field(2, 'f-opp2', 'Secondo avversario')}
            {attack('Chi attacca da loro?', clean(names[1]) || 'Il primo', clean(names[2]) || 'Il secondo', theirRole, setTheirRole)}
            <label for="f-team">Nome della squadra (facoltativo)</label>
            <input id="f-team" maxLength={24} value={theirTeam} autoComplete="off" onInput={e => setTheirTeam(e.currentTarget.value)} />
          </section>
        </> : field(1, 'f-opp1', 'Avversario')}
        <StyleChoice id="f-style" legend="Cosa vuoi allenare?" value={style} onPick={setStyle} />
        <button type="submit" class="primary">Inizia l’amichevole</button>
      </form>

      <h2 class="section-title">Le ultime amichevoli</h2>
      <Message error={list.error} />
      <div class="group">
        {list.loading && !list.data && <p class="group-empty" role="status">Caricamento…</p>}
        {list.data && !list.data.items.length && <p class="group-empty">Nessuna amichevole ancora.</p>}
        <ul class="list">{list.data?.items.map(f => <li key={f.id}><FriendlyRow f={f} /></li>)}</ul>
      </div>
      {!!list.data?.items.length && <Link to={{name: 'history', tab: 'training'}} class="button secondary">Storico e andamento</Link>}
    </Screen>
  );
}
