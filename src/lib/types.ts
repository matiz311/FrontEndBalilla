// Shapes of the BackendBalilla /v1 contract, candidate 0.1.0 (docs/API.md at 9ee0c03).
export type Team = 'A' | 'B';
export type Format = '1v1' | '2v2';
export type MatchStatus = 'invited' | 'paired' | 'pending' | 'confirmed' | 'contested' | 'expired' | 'cancelled' | 'voided';

export interface DeviceKey {keyRef: string; user: string; id: string}
export interface Session {device?: DeviceKey; accountId: string; sessionToken: string; expiresAt: number}
export interface SignupResult extends Session {recoveryCode: string}

export interface Participant {playerId: string; alias: string | null; team: Team; slot: number}
export interface PublicParticipant {alias: string | null; team: Team; slot: number}

export interface MatchDetail {
  matchId: string; format: Format; status: MatchStatus; createdAt: number; expiresAt: number; team: Team;
  score: [number, number] | null; submittedByMe: boolean; participants: Participant[];
}
export interface MatchSummary {
  matchId: string; format: Format; status: MatchStatus; createdAt: number; expiresAt: number; team: Team;
  score: [number, number] | null; decidedAt: number | null; participants: PublicParticipant[];
}
export interface HistoryItem {
  eventSeq: number; matchId: string; decidedAt: number; team: Team; score: [number, number] | null; voided: boolean;
  beforeMilli: number; deltaMilli: number; afterMilli: number; participants: PublicParticipant[];
}
export interface LeaderboardItem {rank: number; alias: string | null; ratingMilli: number}
export interface Page<T> {items: T[]; nextCursor: string | null}
export interface PublicBoard {
  generatedAt: number; day: string; timeZone: string;
  leaderboard: LeaderboardItem[];
  live: Array<{format: Format; since: number; signing: boolean; players: PublicParticipant[]}>;
  results: Array<{format: Format; decidedAt: number; score: [number, number]; players: Array<PublicParticipant & {deltaMilli: number | null}>}>;
}

export interface Profile {playerId: string; alias: string; profile: {firstName?: string; lastName?: string; email?: string} | null}

export interface PairingCreated {pairingToken: string; expiresAt: number}
export interface PairingPreview {matchId: string; format: Format; team: Team; slot: number; creatorAlias: string | null; expiresAt: number; state: string}
export interface PairingAccepted {matchId: string; team: Team; slot: number; status: MatchStatus}

export interface DeclarationInput {
  score: [number, number]; praisedPlayer: string; praise: string; ownGoals: number; tableIssue?: string;
}
export interface SubmissionChallenge {
  challenge: string; expiresAt: number; matchVersion: number; declarationSha256: string; summary: unknown;
}
export interface ConfirmResult {status: string; matchVersion: number; declarationSha256: string; finalizationStatus: string}
export interface ContestResult {kind: string; matchId: string; effect: string | null; status: string | null}

export type ShareScope = 'match' | 'history' | 'leaderboard';
export interface ShareCreated {id: string; scope: ShareScope; expiresAt: number; shareToken: string}
export interface ShareItem {id: string; scope: ShareScope; subjectId: string | null; createdAt: number; expiresAt: number}
export interface SharedMatch {
  matchId: string; format: Format; status: MatchStatus; createdAt: number; decidedAt: number | null;
  score: [number, number] | null; participants: PublicParticipant[];
}
export type SharedView =
  | {scope: 'match'; ownerAlias: string | null; match: SharedMatch | null; nextCursor: null}
  | {scope: 'history'; ownerAlias: string | null; items: HistoryItem[]; nextCursor: string | null}
  | {scope: 'leaderboard'; ownerAlias: string | null; items: LeaderboardItem[]; nextCursor: string | null};

export type TransferStatus = 'awaiting_candidate' | 'awaiting_approval' | 'awaiting_proof' | 'completed';

export type Visibility = 'private' | 'friends' | 'public';
export interface PlayerCard {
  nickname: string; bio: string; role: 'any'|'attack'|'defence';
  avatar: 'initial'|'ball'|'cup'|'bolt'|'star'; photo: string; cover: string;
}
export interface CardReply {
  alias: string; revision: string; visibility: Visibility; card: PlayerCard | null;
  ratingMilli: number; totals: {played: number; wins: number; peakMilli: number};
}
export type Relation = 'friend'|'incoming'|'outgoing'|'blocked';
export type ContactAction = 'request'|'accept'|'decline'|'cancel'|'remove'|'block'|'unblock';
export interface Contact {alias: string; relation: Relation; ratingMilli: number|null}
export interface SeatInvite {
  id: string; direction: 'sent'|'received'; alias: string; matchId: string; format: Format;
  team: Team; slot: number; expiresAt: number;
}
export interface SocialList {contacts: Contact[]; invites: SeatInvite[]}
export interface SocialReply {revision: string; data: SocialList|null}
