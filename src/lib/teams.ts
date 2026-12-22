import {api} from './api';
import {session} from './session';
import {latest} from './views';
import {handle} from './social';
import type {Lineup, SavedTeam, Team, TeamMember} from './types';

const cache = latest<{items: SavedTeam[]}>(30_000);
session.subscribe(() => cache.clear());
export const myTeams = (t: string) => cache.read(t, () => api.myTeams(t));
export const forgetTeams = () => cache.clear();

export const memberName = (m: TeamMember) => (m.me ? 'Tu' : m.alias ?? (m.label || 'Posto libero'));
export const memberHandle = (m: TeamMember) => (m.alias ? handle(m.alias, m.tag) : m.label);
export const emptyLineup = (team: Team): Lineup => ({team, name: '', teamId: null, attackerSlot: null});
export const lineupOf = (lineups: Lineup[] | undefined, team: Team) => lineups?.find(l => l.team === team) ?? emptyLineup(team);
export const roleAt = (l: Lineup, slot: number) => (l.attackerSlot === null ? null : l.attackerSlot === slot ? 'attack' : 'defence');
export const roleText = {attack: 'Attacco', defence: 'Difesa'} as const;
