import {useState} from 'preact/hooks';
import {api, ApiError} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {teamLabel} from '../lib/format';
import {isAuthor} from '../lib/roster';
import {forgetTeams, lineupOf, myTeams} from '../lib/teams';
import type {Lineup, MatchDetail, SavedTeam, Team} from '../lib/types';
import {Message, useAction} from './ui';

/** Who attacks and under which name, for a 2v2 (ADR 0019): each side for itself, both sides for the creator of a friends' match. */
export function LineupPanel({match, me, onSaved}: {match: MatchDetail; me: string; onSaved: (l: Lineup[]) => void}) {
  const both = match.kind === 'friends' && isAuthor(match.participants, me);
  const sides: Team[] = both ? [match.team, match.team === 'A' ? 'B' : 'A'] : [match.team];
  const teams = useResource(() => authed(myTeams).catch(e => { if (e instanceof ApiError && e.status !== 401) return {items: [] as SavedTeam[]}; throw e; }), []);
  const save = useAction(async (l: Lineup) => {
    try { onSaved((await authed(t => api.setLineup(t, match.matchId, l))).lineups); }
    catch (e) { if (e instanceof ApiError && e.code === 'team_not_found') { forgetTeams(); void teams.reload(); } throw e; }
  });
  return (
    <section class="panel lineup" aria-labelledby="lineup-title">
      <h2 id="lineup-title">Schieramento</h2>
      {sides.map(team => <SideLineup key={team} match={match} me={me} team={team} own={team === match.team} teams={teams.data?.items ?? []} busy={save.busy} onSave={l => void save.run(l)} />)}
      <Message error={save.error} />
    </section>
  );
}

function SideLineup({match, me, team, own, teams, busy, onSave}: {
  match: MatchDetail; me: string; team: Team; own: boolean; teams: SavedTeam[]; busy: boolean; onSave: (l: Lineup) => void;
}) {
  const l = lineupOf(match.lineups, team);
  const [name, setName] = useState<string | null>(null);
  const seat = (slot: number) => match.participants.find(p => p.team === team && p.slot === slot);
  const who = (slot: number) => { const p = seat(slot); return p ? (p.playerId === me ? 'Tu' : p.alias ?? 'Giocatore') : own && slot !== match.participants.find(x => x.playerId === me)?.slot ? 'Il compagno' : `Posto ${slot + 1}`; };
  const label = own ? 'la tua squadra' : teamLabel(team);
  // A saved team already says who plays where: picking it fills the attacker too.
  const pick = (t: SavedTeam) => {
    const at = t.members.find(m => m.role === 'attack') ?? null, back = t.members.find(m => m.role === 'defence') ?? null;
    const slotOf = (id: string | null | undefined) => match.participants.find(p => p.team === team && p.playerId === id)?.slot;
    const a = slotOf(at?.playerId), d = slotOf(back?.playerId);
    onSave({...l, name: t.name, teamId: t.id, attackerSlot: (a ?? (d === undefined ? l.attackerSlot : 1 - d)) as Lineup['attackerSlot']});
    setName(null);
  };
  const typed = (name ?? '').replace(/\s+/g, ' ').trim();
  return (
    <div class={`lineup-side team-${team}`}>
      <fieldset class="choice">
        <legend>Chi attacca{own ? '?' : ` nella ${label}?`}</legend>
        <div class="chips">
          {([0, 1] as const).map(slot => (
            <button key={slot} type="button" class="chip" disabled={busy} aria-pressed={l.attackerSlot === slot}
              onClick={() => onSave({...l, attackerSlot: l.attackerSlot === slot ? null : slot})}>{who(slot)}</button>
          ))}
        </div>
      </fieldset>
      {name === null ? (
        <div class="lineup-name">
          <span class="grow">{l.name ? <strong>{l.name}</strong> : <span class="hint">{teamLabel(team)}</span>}</span>
          <button type="button" class="link" disabled={busy} aria-label={`${l.name ? 'Cambia nome' : 'Dai un nome'}: ${label}`} onClick={() => setName(l.name)}>{l.name ? 'Cambia nome' : 'Dai un nome'}</button>
        </div>
      ) : (
        <form onSubmit={e => { e.preventDefault(); onSave({...l, name: typed, teamId: typed === l.name ? l.teamId : null}); setName(null); }}>
          {own && teams.length > 0 && <div class="chips" role="group" aria-label="Le tue squadre">
            {teams.map(t => <button key={t.id} type="button" class="chip" disabled={busy} aria-pressed={l.teamId === t.id} onClick={() => pick(t)}>{t.name}</button>)}
          </div>}
          <label for={`lineup-${team}`}>Nome per {label}</label>
          <div class="paste-row"><input id={`lineup-${team}`} value={name} maxLength={24} autoComplete="off" onInput={e => setName(e.currentTarget.value)} />
            <button type="submit" class="secondary" disabled={busy}>Salva nome</button></div>
        </form>
      )}
    </div>
  );
}
