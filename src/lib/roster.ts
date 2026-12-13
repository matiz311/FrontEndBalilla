import type {Format, Participant, Team} from './types';

export interface Seat {team: Team; slot: number}

/** Seats of a format: the author holds A/0; 1v1 adds B/0, 2v2 adds A/1, B/0 and B/1. */
export function seats(format: Format): Seat[] {
  return format === '1v1'
    ? [{team: 'A', slot: 0}, {team: 'B', slot: 0}]
    : [{team: 'A', slot: 0}, {team: 'A', slot: 1}, {team: 'B', slot: 0}, {team: 'B', slot: 1}];
}

export function freeSeats(format: Format, participants: Pick<Participant, 'team' | 'slot'>[]): Seat[] {
  return seats(format).filter(s => !participants.some(p => p.team === s.team && p.slot === s.slot));
}

export function opponents(participants: Participant[], myTeam: Team): Participant[] {
  return participants.filter(p => p.team !== myTeam);
}

export function isAuthor(participants: Participant[], me: string): boolean {
  return participants.some(p => p.playerId === me && p.team === 'A' && p.slot === 0);
}

/** Score validation of the contract: two distinct integers between 0 and 99, ordered [A, B]. */
export function validScore(a: number, b: number): boolean {
  return [a, b].every(v => Number.isInteger(v) && v >= 0 && v <= 99) && a !== b;
}
