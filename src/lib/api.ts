import type {AliasChanged,SocialReply,ContactAction,CardReply,PlayerCard,Visibility, Lineup, SavedTeam, TeamMemberInput} from './types';
import {beginCritical} from './critical';
import {apiBase, native} from './platform';
import {installed} from './release';
import type {
  PendingNotifications, FriendlyMatch, ConfirmResult, ContestResult, MatchStatus, DeclarationInput, Format, HistoryItem, LeaderboardItem, MatchDetail, MatchSummary, Page,
  PairingAccepted, PairingCreated, PairingPreview, Profile, PublicBoard, Session, ShareCreated, ShareItem, ShareScope, SharedView,
  SignupResult, SubmissionChallenge, Team, TransferStatus,
} from './types';

/** Time to complete the roster (owner decision of 13/12/2026, the server default is 60 minutes). Once complete, the
 * server closes the match 30 minutes after the last activity and 15 minutes after the first signature (ADR 0020). */
export const MATCH_WINDOW_MS = 10 * 60 * 1000;

/** Error with the HTTP status and the `error.code` of the contract; status 0 means network failure or timeout. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) {
    super(`${status} ${code}`);
    this.name = 'ApiError';
  }
  get network(): boolean { return this.status === 0; }
}

export interface Transport {fetch: typeof fetch; base: string; timeoutMs: number}

/** «0.4.0+ci.12.1.abcdef; android»: the version, the build and the platform, nothing about the device. */
export function appHeader(): string {
  const build = installed.buildId.split('+')[1]?.replace(/[^0-9A-Za-z.-]/g, '-').slice(0, 64);
  return `${installed.version}${build ? `+${build}` : ''}; ${native ? 'android' : 'web'}`;
}
const defaultTransport = (): Transport => ({fetch: (...args) => globalThis.fetch(...args), base: apiBase(), timeoutMs: 20_000});

type Json = Record<string, unknown>;

export function createApi(transport: Transport = defaultTransport()) {
  async function call<T>(method: 'GET' | 'POST' | 'DELETE', path: string, opts: {body?: Json; bearer?: string; query?: Record<string, string | number | null | undefined>} = {}): Promise<T> {
    const headers: Record<string, string> = {};
    if (opts.bearer) headers.Authorization = `Bearer ${opts.bearer}`;
    // Version of this app for the server's per-player count (BackendBalilla ADR 0029): only with a session.
    if (opts.bearer) headers['Balilla-App'] = appHeader();
    let body: string | undefined;
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(opts.body ?? {});
    }
    let url = transport.base + path;
    const params = Object.entries(opts.query ?? {}).filter(([, v]) => v !== null && v !== undefined && v !== '');
    if (params.length) url += '?' + new URLSearchParams(params.map(([k, v]) => [k, String(v)])).toString();
    // A mutation in flight is a critical operation: an update must not reload the page before its answer.
    const endCritical = method === 'GET' ? () => undefined : beginCritical('richiesta');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), transport.timeoutMs);
    let response: Response;
    try {
      // The race also bounds transports that ignore AbortSignal (the native HTTP bridge of the Android app).
      response = await Promise.race([
        transport.fetch(url, {method, headers, body, signal: controller.signal, cache: 'no-store', credentials: 'omit'}),
        new Promise<never>((_, reject) => controller.signal.addEventListener('abort', () => reject(new Error('timeout')))),
      ]);
    } catch {
      throw new ApiError(0, 'network');
    } finally {
      clearTimeout(timer);
      endCritical();
    }
    let data: unknown = null;
    const text = await response.text().catch(() => '');
    if (text) { try { data = JSON.parse(text); } catch { data = null; } }
    if (!response.ok) {
      const code = (data as {error?: {code?: unknown}} | null)?.error?.code;
      throw new ApiError(response.status, typeof code === 'string' ? code : 'unexpected');
    }
    return data as T;
  }

  const page = (cursor?: string | null, limit?: number) => ({cursor: cursor ?? undefined, limit});

  return {
    // Identity
    signupOptions: (alias: string) => call<Json>('POST', '/auth/signup/options', {body: {alias}}),
    signupVerify: (response: unknown, profile?: {firstName?: string; lastName?: string}) =>
      call<SignupResult>('POST', '/auth/signup/verify', {body: profile ? {response, profile} : {response} as Json}),
    loginOptions: () => call<Json>('POST', '/auth/login/options'),
    loginVerify: (response: unknown) => call<Session>('POST', '/auth/login/verify', {body: {response}}),
    recoveryOptions: (recoveryCode: string) => call<Json>('POST', '/auth/recovery/options', {body: {recoveryCode}}),
    recoveryVerify: (recoveryCode: string, response: unknown) =>
      call<SignupResult>('POST', '/auth/recovery/verify', {body: {recoveryCode, response}}),
    logout: (s: string) => call<{status: string}>('POST', '/auth/logout', {bearer: s}),
    me: (s: string) => call<{playerId: string}>('GET', '/me', {bearer: s}),
    profile: (s: string) => call<Profile>('GET', '/me/profile', {bearer: s}),
    changeAlias: (s: string, alias: string) => call<AliasChanged>('POST', '/me/alias', {bearer: s, body: {alias}}),
    socialSync: (s: string, known?: string) => call<SocialReply>('POST','/social/sync',{bearer:s,body:{known}}),
    socialContact: (s: string, alias: string, action: ContactAction) => call<SocialReply>('POST','/social/contact',{bearer:s,body:{alias,action}}),
    socialCard: (s: string, alias: string, known?: string) => call<CardReply>('POST','/social/card',{bearer:s,body:{alias,known}}),
    socialSave: (s: string, card: PlayerCard, visibility: Visibility, previous: string) =>
      call<{revision:string}>('POST','/social/save',{bearer:s,body:{card,visibility,previous}}),
    socialInvite: (s: string, alias: string, matchId: string, team: Team, slot: number) =>
      call<{id:string;expiresAt:number}>('POST','/social/invite',{bearer:s,body:{alias,matchId,team,slot}}),
    socialSeat: (s: string, alias: string, matchId: string, team: Team, slot: number) =>
      call<{matchId: string; team: Team; slot: number; status: MatchStatus}>('POST','/social/seat',{bearer:s,body:{alias,matchId,team,slot}}),
    socialAnswer: (s: string, id: string, action: 'join'|'decline'|'revoke') =>
      call<{seat:PairingAccepted|null}>('POST','/social/answer',{bearer:s,body:{id,action}}),

    // Device transfer
    transferStart: (s: string) => call<{transferToken: string; expiresAt: number}>('POST', '/auth/transfer/start', {bearer: s}),
    transferStatus: (transferToken: string) => call<{status: TransferStatus; expiresAt: number}>('POST', '/auth/transfer/status', {body: {transferToken}}),
    transferCandidateOptions: (transferToken: string) => call<Json>('POST', '/auth/transfer/candidate/options', {body: {transferToken}}),
    transferCandidateVerify: (transferToken: string, response: unknown) =>
      call<{status: TransferStatus; candidateKeySha256: string}>('POST', '/auth/transfer/candidate/verify', {body: {transferToken, response}}),
    transferApproveOptions: (s: string, transferToken: string) =>
      call<{publicKey: Json; candidateKeySha256: string}>('POST', '/auth/transfer/approve/options', {bearer: s, body: {transferToken}}),
    transferApproveVerify: (s: string, transferToken: string, candidateKeySha256: string, response: unknown) =>
      call<{status: TransferStatus}>('POST', '/auth/transfer/approve/verify', {bearer: s, body: {transferToken, candidateKeySha256, response}}),
    transferProofOptions: (transferToken: string) => call<Json>('POST', '/auth/transfer/proof/options', {body: {transferToken}}),
    transferProofVerify: (transferToken: string, response: unknown) =>
      call<{status: TransferStatus}>('POST', '/auth/transfer/proof/verify', {body: {transferToken, response}}),
    transferRevoke: (s: string, transferToken: string) => call<{status: string}>('POST', '/auth/transfer/revoke', {bearer: s, body: {transferToken}}),

    // Matches
    createMatch: (s: string, format: Format, requestId: string, ttlMs: number = MATCH_WINDOW_MS) =>
      call<{matchId: string; status: string}>('POST', '/matches', {bearer: s, body: {format, requestId, ttlMs}}),
    match: (s: string, matchId: string) => call<MatchDetail>('GET', `/matches/${encodeURIComponent(matchId)}`, {bearer: s}),
    signal: (s: string, matchId: string, peerId: string, key: string, to: string | null, box: string | null) =>
      call<{key: string | null; box: string | null}>('POST', `/matches/${encodeURIComponent(matchId)}/signal`,
        {bearer: s, body: {peerId, key, to, box}}),
    createPairing: (s: string, matchId: string, team: Team, slot: number) =>
      call<PairingCreated>('POST', '/pairings', {bearer: s, body: {matchId, team, slot}}),
    inspectPairing: (s: string, pairingToken: string) => call<PairingPreview>('POST', '/pairings/inspect', {bearer: s, body: {pairingToken}}),
    acceptPairing: (s: string, pairingToken: string) => call<PairingAccepted>('POST', '/pairings/accept', {bearer: s, body: {pairingToken}}),
    revokePairing: (s: string, pairingToken: string) => call<{revoked: boolean}>('POST', '/pairings/revoke', {bearer: s, body: {pairingToken}}),
    submit: (s: string, matchId: string, input: DeclarationInput) =>
      call<SubmissionChallenge>('POST', `/matches/${encodeURIComponent(matchId)}/submissions`, {bearer: s, body: {input: input as unknown as Json}}),
    confirm: (s: string, matchId: string, challenge: string, assertion: unknown) =>
      call<ConfirmResult>('POST', `/matches/${encodeURIComponent(matchId)}/confirm`, {bearer: s, body: {challenge, assertion}}),
    contest: (s: string, matchId: string) => call<ContestResult>('POST', `/matches/${encodeURIComponent(matchId)}/contest`, {bearer: s}),
    activity: (s: string, matchId: string) =>
      call<{matchId: string; status: MatchStatus; expiresAt: number}>('POST', `/matches/${encodeURIComponent(matchId)}/activity`, {bearer: s}),
    myMatches: (s: string, cursor?: string | null, limit?: number) => call<Page<MatchSummary>>('GET', '/me/matches', {bearer: s, query: page(cursor, limit)}),
    myHistory: (s: string, cursor?: string | null, limit?: number) => call<Page<HistoryItem>>('GET', '/me/history', {bearer: s, query: page(cursor, limit)}),
    leaderboard: (s: string, cursor?: string | null, limit?: number) => call<Page<LeaderboardItem>>('GET', '/leaderboard', {bearer: s, query: page(cursor, limit)}),

    // Notifications with the app closed (BackendBalilla ADR 0028)
    notifyCreate: (s: string) => call<{token: string}>('POST', '/me/notify', {bearer: s, body: {}}),
    /** What the Android background check reads (also usable from the web for a check on demand). */
    notifyPending: (token: string) => call<PendingNotifications>('POST', '/notify/pending', {body: {token}}),
    /** Called by PushService.java, outside the WebView. */
    notifyPush: (token: string, push: string) => call<{status: 'registered'}>('POST', '/notify/push', {body: {token, push}}),
    notifyRevoke: (s: string, token?: string) => call<{revoked: number}>('POST', '/me/notify/revoke', {bearer: s, body: token ? {token} : {}}),

    // Friendly matches (no Elo)
    saveFriendly: (s: string, f: FriendlyMatch) =>
      call<{id: string}>('POST', '/friendly', {bearer: s, body: {...f} as unknown as Json}),
    myFriendly: (s: string, cursor?: string | null, limit?: number) => call<Page<FriendlyMatch>>('GET', '/me/friendly', {bearer: s, query: page(cursor, limit)}),
    deleteFriendly: (s: string, id: string) => call<{deleted: boolean}>('POST', '/friendly/delete', {bearer: s, body: {id}}),

    // Teams and line-ups (BackendBalilla ADR 0030)
    myTeams: (s: string) => call<{items: SavedTeam[]}>('GET', '/me/teams', {bearer: s}),
    saveTeam: (s: string, id: string, name: string, members: TeamMemberInput[]) =>
      call<{id: string}>('POST', '/teams', {bearer: s, body: {id, name, members} as unknown as Json}),
    removeTeam: (s: string, id: string) => call<{removed: boolean}>('POST', '/teams/remove', {bearer: s, body: {id}}),
    setLineup: (s: string, matchId: string, l: Lineup) =>
      call<{matchId: string; lineups: Lineup[]}>('POST', `/matches/${encodeURIComponent(matchId)}/lineup`, {bearer: s, body: {...l}}),

    // Shares
    createShare: (s: string, scope: ShareScope, subjectId?: string) =>
      call<ShareCreated>('POST', '/shares', {bearer: s, body: subjectId ? {scope, subjectId} : {scope}}),
    listShares: (s: string) => call<ShareItem[]>('GET', '/shares', {bearer: s}),
    revokeShare: (s: string, shareId: string) => call<{revoked: boolean}>('DELETE', `/shares/${encodeURIComponent(shareId)}`, {bearer: s}),
    readShared: (shareToken: string, cursor?: string | null) => call<SharedView>('GET', '/shared', {bearer: shareToken, query: page(cursor)}),

    // Public board (no account): leaderboard and today's matches, used by the showcase website (backend ADR 0021).
    publicBoard: () => call<PublicBoard>('GET', '/public/board'),
  };
}

export type Api = ReturnType<typeof createApi>;
export const api = createApi();
