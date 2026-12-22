// Shapes of the BackendBalilla /v1 contract, candidate 0.1.0 (docs/API.md at 9ee0c03).
export type Team = 'A' | 'B';
export type Format = '1v1' | '2v2';
export type MatchStatus = 'invited' | 'paired' | 'pending' | 'confirmed' | 'contested' | 'expired' | 'cancelled' | 'voided';

export interface DeviceKey {keyRef: string; user: string; id: string}
export interface Session {device?: DeviceKey; accountId: string; sessionToken: string; expiresAt: number}
export interface SignupResult extends Session {recoveryCode: string}

/** `tag`: four-digit number that tells apart players with the same alias (BackendBalilla ADR 0026); absent in shared views. */
export interface Participant {playerId: string; alias: string | null; tag?: number | null; team: Team; slot: number}
export interface PublicParticipant {alias: string | null; tag?: number | null; team: Team; slot: number}

/** 'friends': the creator seats friends directly, scores for everybody and signs first (BackendBalilla ADR 0027). */
export type MatchKind = 'ranked' | 'friends';
/** In a friends' match, the score signed by the creator, shown to the friends who still have to confirm it. */
export interface Proposal {score: [number, number]; alias: string | null; tag?: number | null; signedAt: number}
/** How one side plays (BackendBalilla ADR 0030): shown name, linked team and, in a 2v2, the seat that attacks. */
export interface Lineup {team: Team; name: string; teamId: string | null; attackerSlot: 0 | 1 | null}
export type PlayRole = 'attack' | 'defence';
export interface TeamMember {playerId: string | null; alias: string | null; tag: number | null; label: string; role: PlayRole | null; me: boolean}
export interface TeamRecord {played: number; won: number}
/** A team as an entity of its own: its owner names it, edits it and deletes it; a linked friend sees it. */
export interface SavedTeam {id: string; name: string; mine: boolean; updatedAt: number; members: TeamMember[]; matches: TeamRecord; friendly: TeamRecord}
export interface TeamMemberInput {me?: true; alias?: string; label?: string; role?: PlayRole | null}
export interface MatchDetail {
  matchId: string; format: Format; kind?: MatchKind; status: MatchStatus; createdAt: number; expiresAt: number; team: Team;
  score: [number, number] | null; submittedByMe: boolean; participants: Participant[]; proposal?: Proposal | null; lineups?: Lineup[];
}
export interface MatchSummary {
  matchId: string; format: Format; kind?: MatchKind; toConfirm?: boolean; status: MatchStatus; createdAt: number; expiresAt: number; team: Team;
  score: [number, number] | null; decidedAt: number | null; participants: PublicParticipant[]; lineups?: Lineup[];
}
/** Friendly match: no Elo, no other signature, the other places need no account (BackendBalilla ADR 0027). */
export interface FriendlyMatch {
  id: string; format: Format; team: Team; names: string[]; score: [number, number]; startedAt: number; endedAt: number;
  /** In seat order: the owner, then the places as in `names`. */
  roles?: (PlayRole | null)[]; teamNames?: string[]; teamId?: string; style?: string;
}
export interface HistoryItem {
  eventSeq: number; matchId: string; decidedAt: number; team: Team; score: [number, number] | null; voided: boolean;
  beforeMilli: number; deltaMilli: number; afterMilli: number; participants: PublicParticipant[];
}
export interface LeaderboardItem {rank: number; alias: string | null; tag?: number | null; ratingMilli: number}
export interface Page<T> {items: T[]; nextCursor: string | null}
export interface PublicBoard {
  generatedAt: number; day: string; timeZone: string;
  leaderboard: LeaderboardItem[];
  live: Array<{format: Format; since: number; signing: boolean; players: PublicParticipant[]}>;
  results: Array<{format: Format; decidedAt: number; score: [number, number]; players: Array<PublicParticipant & {deltaMilli: number | null}>}>;
}

export interface Profile {
  playerId: string; alias: string; tag?: number; nextAliasChangeAt?: number | null;
  profile: {firstName?: string; lastName?: string; email?: string} | null;
}
export interface AliasChanged {alias: string; tag: number; aliasChangedAt: number; nextAliasChangeAt: number}

export interface PairingCreated {pairingToken: string; expiresAt: number}
export interface PairingPreview {matchId: string; format: Format; team: Team; slot: number; creatorAlias: string | null; creatorTag?: number | null; expiresAt: number; state: string}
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
/** Drawings of the player cards kept on the phones (ADR 0015). */
export type Avatar = 'initial'|'ball'|'star'|'cup'|'bolt'|'flame'|'crown'|'shield'|'rocket'|'target'|'heart'|'rod';
export type CardColor = ''|'felt'|'wood'|'blue'|'coral'|'gold'|'violet'|'teal'|'chalk';
/** Card stored by the service (ADR 0013, BackendBalilla ADR 0025): still in the contract, no longer used by the app. */
export interface PlayerCard {
  nickname: string; bio: string; role: 'any'|'attack'|'defence';
  avatar: 'initial'|'ball'|'cup'|'bolt'|'star'; photo: string; cover: string;
}
export interface CardReply {
  alias: string; tag?: number; revision: string; visibility: Visibility; card: PlayerCard | null;
  ratingMilli: number; totals: {played: number; wins: number; peakMilli: number};
}
export type Relation = 'friend'|'incoming'|'outgoing'|'blocked';
export type ContactAction = 'request'|'accept'|'decline'|'cancel'|'remove'|'block'|'unblock';
export interface Contact {alias: string; tag?: number; relation: Relation; ratingMilli: number|null}
export interface SeatInvite {
  id: string; direction: 'sent'|'received'; alias: string; tag?: number; matchId: string; format: Format;
  team: Team; slot: number; expiresAt: number;
}
/** A match a friend has just started with me at the table (BackendBalilla ADR 0030); absent from older services. */
export interface TableNotice {matchId: string; format: Format; alias: string | null; tag: number | null}
/** An invitation I sent that the friend declined; absent from older services. */
export interface DeclinedInvite {id: string; matchId: string; alias: string; tag?: number; team: Team; slot: number}
export interface PendingNotifications {
  items: {matchId: string; expiresAt: number; alias: string | null; tag?: number | null; score: [number, number]}[];
  requests: {alias: string; tag: number}[];
  tables: (TableNotice & {expiresAt: number})[];
  invites: {id: string; matchId: string; format: Format; expiresAt: number; alias: string; tag: number}[];
  declined: {id: string; matchId: string; alias: string; tag: number}[];
}
export interface SocialList {contacts: Contact[]; invites: SeatInvite[]; tables?: TableNotice[]; declined?: DeclinedInvite[]}
export interface SocialReply {revision: string; data: SocialList|null}
