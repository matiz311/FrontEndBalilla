// Synthetic backend of the public /v1 contract (contract/v1.json), for development, public CI and isolated previews.
// It keeps everything in memory and follows the contract's shapes, status codes and error codes, but it is NOT the
// BackendBalilla implementation: it does not verify WebAuthn signatures (only that clientDataJSON carries the issued
// challenge), uses a simple Elo and never touches real data. Never deploy it behind a production entry point.
export const MOCK_MARKER = 'balilla-synthetic-mock';

const enc = new TextEncoder();
const b64url = bytes => {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};
const fromB64url = text => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - text.length % 4) % 4)), c => c.charCodeAt(0));
const random = n => crypto.getRandomValues(new Uint8Array(n));
const secret = purpose => `${purpose}.${b64url(random(32))}`;
const id = () => b64url(random(16));
const hex = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');

const TOKEN = /^Bearer ((session|share)\.[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048])$/;
const MAX_BODY = 32768;
const SESSION_TTL = 12 * 60 * 60 * 1000, CHALLENGE_TTL = 5 * 60 * 1000, INVITE_TTL = 10 * 60 * 1000;
const MATCH_TTL = 60 * 60 * 1000, SHARE_TTL = 7 * 24 * 60 * 60 * 1000, TRANSFER_TTL = 5 * 60 * 1000;

class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
const fail = (status, code) => { throw new HttpError(status, code); };

function compileRoutes(contract) {
  return contract.routes.map(r => ({
    ...r,
    regex: new RegExp('^' + r.path.replace(/\{(\w+)\}/g, '(?<$1>[A-Za-z0-9_-]{1,128})') + '$'),
  }));
}

/** Validates a success body against the contract: every declared key must be present. */
function checkResponse(route, data) {
  if (route.response === 'array') { if (!Array.isArray(data)) throw new Error(`contract: ${route.id} must return an array`); return; }
  for (const key of route.response) if (!Object.hasOwn(data, key)) throw new Error(`contract: ${route.id} misses "${key}"`);
}

const INACTIVITY_MS = 30 * 60 * 1000;  // BackendBalilla ADR 0020
const SIGN_WINDOW_MS = 15 * 60 * 1000;
const FRIENDS_SIGN_WINDOW_MS = 24 * 60 * 60 * 1000;  // BackendBalilla ADR 0027
const ALIAS_CHANGE_MS = 30 * 24 * 60 * 60 * 1000;   // BackendBalilla ADR 0026

export function createMockBackend({contract, rpId = null, now = () => Date.now()}) {
  const routes = compileRoutes(contract);
  const db = {
    accounts: new Map(), credentials: new Map(), sessions: new Map(), challenges: new Map(),
    recovery: new Map(), matches: new Map(), requests: new Map(), pairings: new Map(), shares: new Map(),
    transfers: new Map(), events: [], seq: 0, links: new Map(), blocks: new Set(), socialRev: 0, friendly: new Map(), notify: new Map(), teams: new Map(), seats: new Map(),
  };

  // ---- helpers -------------------------------------------------------------------------------------------------
  const issue = (kind, data = {}) => {
    const challenge = b64url(random(32));
    db.challenges.set(challenge, {kind, data, expiresAt: now() + CHALLENGE_TTL});
    return challenge;
  };
  function clientData(response) {
    try { return JSON.parse(new TextDecoder().decode(fromB64url(response.response.clientDataJSON))); } catch { return null; }
  }
  function takeChallenge(response, kind, type) {
    const cd = clientData(response);
    const entry = cd && db.challenges.get(cd.challenge);
    if (!cd || cd.type !== type || !entry || entry.kind !== kind || entry.expiresAt <= now()) return null;
    db.challenges.delete(cd.challenge);
    return {...entry.data, challenge: cd.challenge};
  }
  const host = req => rpId ?? new URL(req.url).hostname;
  const creation = (req, challenge, accountId, name, exclude = []) => ({
    rp: {name: 'Balilla (simulazione)', id: host(req)}, user: {id: b64url(enc.encode(accountId)), name, displayName: name}, challenge,
    pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}], timeout: CHALLENGE_TTL, attestation: 'none',
    excludeCredentials: exclude.map(c => ({id: c, type: 'public-key'})),
    authenticatorSelection: {residentKey: 'required', userVerification: 'required', requireResidentKey: true}, extensions: {credProps: true},
  });
  const request = (req, challenge, allow = []) => ({rpId: host(req), challenge, timeout: CHALLENGE_TTL, userVerification: 'required',
    ...(allow.length ? {allowCredentials: allow.map(c => ({id: c, type: 'public-key'}))} : {})});

  function newSession(accountId) {
    const sessionToken = secret('session');
    const expiresAt = now() + SESSION_TTL;
    db.sessions.set(sessionToken, {accountId, expiresAt});
    return {accountId, sessionToken, expiresAt};
  }
  function newRecovery(accountId) {
    for (const [code, acc] of db.recovery) if (acc === accountId) db.recovery.delete(code);
    const code = secret('recovery');
    db.recovery.set(code, accountId);
    return code;
  }
  const account = accountId => db.accounts.get(accountId);
  const alias = accountId => account(accountId)?.alias ?? null;
  const tagOf = accountId => account(accountId)?.tag ?? null;
  // ADR 0026: the alias is shared, the pair alias + tag (1-9999, drawn among the free ones) is unique.
  const holders = key => [...db.accounts.values()].filter(a => a.key === key);
  function freeTag(key, prefer = null) {
    const used = new Set(holders(key).map(a => a.tag));
    if (prefer !== null && !used.has(prefer)) return prefer;
    if (used.size >= 9999) fail(409, 'state_conflict');
    for (;;) { const t = 1 + Math.floor(Math.random() * 9999); if (!used.has(t)) return t; }
  }
  // «alias» or «alias#1234»: without the tag only when one active player has that alias.
  function findHandle(value) {
    if (typeof value !== 'string' || value.length > 40) fail(400, 'invalid_alias');
    const m = /^(.*)#([0-9]{1,4})$/.exec(value.trim());
    const {key} = aliasKey(m ? m[1] : value);
    const tag = m ? Number(m[2]) : null;
    if (tag !== null && (tag < 1 || tag > 9999)) fail(400, 'invalid_alias');
    const found = holders(key).filter(a => a.status === 'active' && (tag === null || a.tag === tag));
    if (!found.length) fail(404, 'profile_not_found');
    if (found.length > 1) fail(409, 'alias_ambiguous');
    return found[0];
  }

  function aliasKey(text) {
    if (typeof text !== 'string') fail(400, 'invalid_alias');
    const display = text.replace(/\s+/g, ' ').trim(), key = display.normalize('NFKC').toLowerCase();
    if (display.length < 3 || display.length > 32 || /[\p{Cc}\p{Cf}]/u.test(display)) fail(400, 'invalid_alias');
    return {display, key};
  }
  function profileOf(input) {
    if (input === undefined) return null;
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_profile');
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      if (!['firstName', 'lastName', 'email'].includes(k) || typeof v !== 'string' || !v.trim() || v.trim().length > 100) fail(400, 'invalid_profile');
      out[k] = v.trim();
    }
    return out;
  }

  // ---- matches and rating ---------------------------------------------------------------------------------------
  const seats = format => format === '1v1' ? 2 : 4;
  function refresh(m) {
    if (now() < m.expiresAt) return m;
    if (m.status === 'invited' || m.status === 'paired') m.status = 'cancelled';
    if (m.status === 'pending') m.status = m.submissions.size === seats(m.format) ? m.status : 'expired';
    return m;
  }
  const matchFor = (matchId, accountId) => {
    const m = db.matches.get(matchId);
    if (!m || !m.participants.some(p => p.playerId === accountId)) fail(404, 'match_not_found');
    return refresh(m);
  };
  const publicParticipants = (m, share = false) => m.participants.map(p => share ? {alias: alias(p.playerId), team: p.team, slot: p.slot}
    : {alias: alias(p.playerId), tag: tagOf(p.playerId), team: p.team, slot: p.slot});
  const sortParticipants = ps => [...ps].sort((a, b) => a.team.localeCompare(b.team) || a.slot - b.slot);
  const ratingOf = accountId => account(accountId)?.ratingMilli ?? 1_000_000;

  function recomputeRatings() {
    for (const a of db.accounts.values()) a.ratingMilli = 1_000_000;
    for (const e of db.events) {
      if (e.voided) continue;
      const m = db.matches.get(e.matchId);
      const team = t => m.participants.filter(p => p.team === t).map(p => p.playerId);
      const avg = ids => ids.reduce((s, x) => s + ratingOf(x), 0) / ids.length;
      const ra = avg(team('A')), rb = avg(team('B'));
      const expectedA = 1 / (1 + 10 ** ((rb - ra) / 1000 / 400));
      const scoreA = e.score[0] > e.score[1] ? 1 : 0;
      const delta = Math.round(32_000 * (scoreA - expectedA));
      e.changes = [];
      for (const p of m.participants) {
        const before = ratingOf(p.playerId), d = p.team === 'A' ? delta : -delta;
        account(p.playerId).ratingMilli = before + d;
        e.changes.push({accountId: p.playerId, beforeMilli: before, deltaMilli: d, afterMilli: before + d});
      }
    }
  }

  function finalize(m) {
    if (m.status !== 'pending' || m.submissions.size < seats(m.format)) return 'pending';
    const counts = new Map();
    for (const s of m.submissions.values()) { const k = s.score.join(':'); counts.set(k, (counts.get(k) ?? 0) + 1); }
    const need = m.format === '1v1' ? 2 : 3;
    const winner = [...counts.entries()].find(([, n]) => n >= need);
    if (!winner) { m.status = 'contested'; return 'contested'; }
    m.status = 'confirmed';
    m.score = winner[0].split(':').map(Number);
    m.decidedAt = now();
    db.events.push({seq: ++db.seq, matchId: m.matchId, score: m.score, decidedAt: m.decidedAt, voided: false, changes: []});
    recomputeRatings();
    return 'confirmed';
  }

  function validDeclaration(m, accountId, input) {
    if (!input || typeof input !== 'object') return false;
    const mine = m.participants.find(p => p.playerId === accountId);
    const opponents = m.participants.filter(p => p.team !== mine.team).map(p => p.playerId);
    const s = input.score;
    const scoreOk = Array.isArray(s) && s.length === 2 && s.every(x => Number.isSafeInteger(x) && x >= 0 && x <= 99) && s[0] !== s[1];
    const issue = input.tableIssue ?? '';
    const keys = Object.keys(input).every(k => ['score', 'praisedPlayer', 'praise', 'ownGoals', 'tableIssue'].includes(k));
    return keys && scoreOk && opponents.includes(input.praisedPlayer) && typeof input.praise === 'string' && input.praise.trim() &&
      input.praise.length <= 500 && Number.isSafeInteger(input.ownGoals) && input.ownGoals >= 0 && input.ownGoals <= 99 &&
      typeof issue === 'string' && issue.length <= 500;
  }

  // ---- pagination -----------------------------------------------------------------------------------------------
  function paginate(items, query, route, def) {
    const limit = query.limit ?? def;
    if (limit < 1 || limit > route.paginated.maxLimit) fail(400, 'invalid_limit');
    let offset = 0;
    if (query.cursor) {
      try { const c = JSON.parse(new TextDecoder().decode(fromB64url(query.cursor))); offset = c.o; if (c.r !== route.id || !Number.isSafeInteger(offset)) throw 0; } catch { fail(400, 'invalid_cursor'); }
    }
    const page = items.slice(offset, offset + limit);
    const next = offset + limit < items.length ? b64url(enc.encode(JSON.stringify({r: route.id, o: offset + limit}))) : null;
    return {items: page, nextCursor: next};
  }
  // Friends' match (ADR 0027): the creator's signed score, shown to the others.
  const proposalOf = m => {
    if (m.kind !== 'friends') return null;
    const author = m.participants.find(p => p.team === 'A' && p.slot === 0).playerId, d = m.submissions.get(author);
    return d ? {score: d.score, alias: alias(author), tag: tagOf(author), signedAt: m.signedAt ?? now()} : null;
  };
  // Teams and line-ups (BackendBalilla ADR 0030): a linked team shows its current name.
  const lineupsOf = m => [...(m.lineups ?? new Map()).values()].sort((a, b) => a.team.localeCompare(b.team))
    .map(l => ({...l, name: db.teams.get(l.teamId)?.name ?? l.name, teamId: db.teams.has(l.teamId) ? l.teamId : null}));
  const text24 = v => {
    if (typeof v !== 'string') fail(400, 'invalid_input');
    const t = v.replace(/\s+/g, ' ').trim();
    if (t.length > 24 || /[\p{Cc}\p{Cf}<>]/u.test(t)) fail(400, 'invalid_input');
    return t;
  };
  const seesTeam = (t, accountId) => t.owner === accountId || t.members.some(x => x.accountId === accountId);
  const tablesOf = accountId => [...db.matches.values()].filter(m => { refresh(m);
    return m.kind === 'friends' && ['paired', 'pending'].includes(m.status) && !m.submissions.size && m.participants[0].playerId !== accountId
      && m.participants.some(p => p.playerId === accountId); })
    .map(m => { const a = m.participants[0].playerId; return {matchId: m.matchId, format: m.format, alias: alias(a), tag: tagOf(a)}; });
  const matchItem = (m, accountId) => {
    const mine = m.participants.find(p => p.playerId === accountId);
    return {matchId: m.matchId, format: m.format, kind: m.kind ?? 'ranked', toConfirm: !!proposalOf(m) && m.status === 'pending' && !m.submissions.has(accountId),
      status: m.status, createdAt: m.createdAt, expiresAt: m.expiresAt, team: mine.team,
      score: m.status === 'confirmed' ? m.score : null, decidedAt: m.status === 'confirmed' ? m.decidedAt : null, participants: sortParticipants(publicParticipants(m)), lineups: lineupsOf(m)};
  };
  const historyItems = (accountId, share) => db.events.filter(e => e.changes.some(c => c.accountId === accountId) || (e.voided && e.lastChanges?.some(c => c.accountId === accountId)))
    .sort((a, b) => b.seq - a.seq).map(e => {
      const m = db.matches.get(e.matchId);
      const c = (e.voided ? e.lastChanges : e.changes).find(x => x.accountId === accountId);
      return {eventSeq: e.seq, matchId: e.matchId, decidedAt: e.decidedAt, team: m.participants.find(p => p.playerId === accountId).team,
        score: share && e.voided ? null : e.score, voided: e.voided, beforeMilli: c.beforeMilli, deltaMilli: c.deltaMilli,
        afterMilli: c.afterMilli, participants: sortParticipants(publicParticipants(m, share))};
    });
  const leaderboard = (share = false) => [...db.accounts.values()].filter(a => a.status === 'active')
    .sort((a, b) => b.ratingMilli - a.ratingMilli || a.id.localeCompare(b.id))
    .map((a, i) => share ? {rank: i + 1, alias: a.alias, ratingMilli: a.ratingMilli} : {rank: i + 1, alias: a.alias, tag: a.tag, ratingMilli: a.ratingMilli});

  // Public board (backend ADR 0021): the Rome calendar day, its local midnight in UTC.
  const zoneOffset = ms => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'Europe/Rome', hourCycle: 'h23', year: 'numeric', month: '2-digit',
      day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}).formatToParts(ms).map(x => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
  };
  const boardDay = t => {
    const local = new Date(t + zoneOffset(t)), midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
    return {day: local.toISOString().slice(0, 10), start: midnight - zoneOffset(midnight - zoneOffset(t))};
  };
  const byTeam = (a, b) => a.team.localeCompare(b.team) || a.slot - b.slot;

  // ---- player cards and contacts ---------------------------------------------------------------------------------
  const CARD = {nickname: '', bio: '', role: 'any', avatar: 'initial', photo: '', cover: ''};
  function validCard(card, visibility) {
    const bad = () => fail(400, 'invalid_input');
    if (!['private', 'friends', 'public'].includes(visibility) || !card || typeof card !== 'object' || Array.isArray(card)) bad();
    if (Object.keys(card).length !== Object.keys(CARD).length || !Object.keys(CARD).every(k => typeof card[k] === 'string')) bad();
    if (card.nickname.length > 32 || card.bio.length > 160 || /[\p{Cc}\p{Cf}]/u.test(card.nickname + card.bio)) bad();
    if (!['any', 'attack', 'defence'].includes(card.role) || !['initial', 'ball', 'star', 'cup', 'bolt'].includes(card.avatar)) bad();
    for (const k of ['photo', 'cover']) if (card[k] && (card[k].length > 13800 || !/^UklGR/.test(card[k]))) bad();
  }
  const pairKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  // Named invitations of matches still forming; a declined one stays until the sender replaces or revokes it.
  function seatsOf(accountId) {
    const live = [...db.seats.values()].filter(s => s.expiresAt > now() && ['invited', 'paired'].includes(refresh(db.matches.get(s.matchId)).status));
    const view = s => { const peer = s.sender === accountId ? s.recipient : s.sender;
      return {id: s.id, matchId: s.matchId, team: s.team, slot: s.slot, alias: alias(peer), tag: tagOf(peer)}; };
    return {
      invites: live.filter(s => !s.declined && [s.sender, s.recipient].includes(accountId))
        .map(s => ({...view(s), expiresAt: s.expiresAt, format: db.matches.get(s.matchId).format, direction: s.sender === accountId ? 'sent' : 'received'})),
      declined: live.filter(s => s.declined && s.sender === accountId).map(view),
    };
  }
  function socialState(accountId) {
    const contacts = [];
    for (const l of db.links.values()) {
      if (l.sender !== accountId && l.recipient !== accountId) continue;
      const peer = account(l.sender === accountId ? l.recipient : l.sender);
      const relation = l.accepted ? 'friend' : l.sender === accountId ? 'outgoing' : 'incoming';
      contacts.push({alias: peer.alias, tag: peer.tag, relation, ratingMilli: l.accepted ? peer.ratingMilli : null});
    }
    for (const b of db.blocks) if (b.startsWith(accountId + '>')) {
      const peer = account(b.slice(accountId.length + 1));
      contacts.push({alias: peer.alias, tag: peer.tag, relation: 'blocked', ratingMilli: null});
    }
    contacts.sort((x, y) => x.alias.localeCompare(y.alias));
    const tables = tablesOf(accountId), {invites, declined} = seatsOf(accountId);
    return {revision: `mock-${db.socialRev}-${[...tables, ...invites].map(t => t.matchId).join()}`, data: {contacts, invites, declined, tables}};
  }

  // ---- operations -----------------------------------------------------------------------------------------------
  const ops = {
    signupOptions(req, {body}) {
      const {display, key} = aliasKey(body.alias);
      const accountId = id();
      return creation(req, issue('signup', {accountId, alias: display, key}), accountId, display);
    },
    signupVerify(req, {body}) {
      const c = takeChallenge(body.response, 'signup', 'webauthn.create');
      if (!c || typeof body.response.id !== 'string' || db.credentials.has(body.response.id)) fail(400, 'registration_failed');
      const profile = profileOf(body.profile);
      db.accounts.set(c.accountId, {id: c.accountId, alias: c.alias, key: c.key, tag: freeTag(c.key), aliasChangedAt: null, profile,
        status: 'active', ratingMilli: 1_000_000, card: null, visibility: 'private', revision: ''});
      db.credentials.set(body.response.id, c.accountId);
      return {...newSession(c.accountId), recoveryCode: newRecovery(c.accountId)};
    },
    loginOptions: req => request(req, issue('login')),
    loginVerify(req, {body}) {
      const c = takeChallenge(body.response, 'login', 'webauthn.get');
      const accountId = c && db.credentials.get(body.response.id);
      if (!accountId || account(accountId).status !== 'active') fail(401, 'login_failed');
      return newSession(accountId);
    },
    recoveryOptions(req, {body}) {
      const accountId = db.recovery.get(body.recoveryCode);
      if (!accountId) fail(401, 'recovery_failed');
      return creation(req, issue('recovery', {accountId, code: body.recoveryCode}), accountId, alias(accountId));
    },
    recoveryVerify(req, {body}) {
      const c = takeChallenge(body.response, 'recovery', 'webauthn.create');
      if (!c || c.code !== body.recoveryCode || db.recovery.get(body.recoveryCode) !== c.accountId) fail(401, 'recovery_failed');
      for (const [cred, acc] of db.credentials) if (acc === c.accountId) db.credentials.delete(cred);
      for (const [t, s] of db.sessions) if (s.accountId === c.accountId) db.sessions.delete(t);
      db.credentials.set(body.response.id, c.accountId);
      return {...newSession(c.accountId), recoveryCode: newRecovery(c.accountId)};
    },
    logout(req, {token}) { db.sessions.delete(token); return {status: 'revoked'}; },
    me: (req, {accountId}) => ({playerId: accountId}),
    profile: (req, {accountId}) => {
      const a = account(accountId);
      return {playerId: accountId, alias: a.alias, tag: a.tag, profile: a.profile,
        nextAliasChangeAt: a.aliasChangedAt === null ? null : a.aliasChangedAt + ALIAS_CHANGE_MS};
    },
    changeAlias(req, {accountId, body}) {
      const a = account(accountId), {display, key} = aliasKey(body.alias);
      if (display === a.alias) fail(400, 'invalid_alias');
      if (a.aliasChangedAt !== null && now() < a.aliasChangedAt + ALIAS_CHANGE_MS) fail(409, 'alias_cooldown');
      const tag = freeTag(key, a.tag);
      Object.assign(a, {alias: display, key, tag, aliasChangedAt: now()});
      return {alias: display, tag, aliasChangedAt: a.aliasChangedAt, nextAliasChangeAt: a.aliasChangedAt + ALIAS_CHANGE_MS};
    },

    // ---- player cards, contacts and named invitations (ADR 0025, 0026, 0028): the rules the app relies on --------
    socialSync: (req, {accountId}) => socialState(accountId),
    socialContact(req, {accountId, body}) {
      const other = findHandle(body.alias).id;
      if (other === accountId) fail(409, 'state_conflict');
      const k = pairKey(accountId, other), link = db.links.get(k), blocked = db.blocks.has(accountId + '>' + other) || db.blocks.has(other + '>' + accountId);
      const done = () => { db.socialRev++; return socialState(accountId); };
      switch (body.action) {
        case 'request': if (blocked) fail(404, 'profile_not_found'); if (link) fail(409, 'state_conflict');
          db.links.set(k, {sender: accountId, recipient: other, accepted: false}); return done();
        case 'accept': if (!link || link.accepted || link.recipient !== accountId) fail(409, 'state_conflict'); link.accepted = true; return done();
        case 'decline': if (!link || link.accepted || link.recipient !== accountId) fail(409, 'state_conflict'); db.links.delete(k); return done();
        case 'cancel': if (!link || link.accepted || link.sender !== accountId) fail(409, 'state_conflict'); db.links.delete(k); return done();
        case 'remove': if (!link?.accepted) fail(409, 'state_conflict'); db.links.delete(k); return done();
        case 'block': db.blocks.add(accountId + '>' + other); db.links.delete(k); return done();
        case 'unblock': if (!db.blocks.delete(accountId + '>' + other)) fail(409, 'state_conflict'); return done();
        default: fail(400, 'invalid_input');
      }
    },
    socialCard(req, {accountId, body}) {
      const p = findHandle(body.alias), me = p.id === accountId;
      const friends = db.links.get(pairKey(accountId, p.id))?.accepted;
      const blocked = db.blocks.has(accountId + '>' + p.id) || db.blocks.has(p.id + '>' + accountId);
      if (!me && (blocked || !(p.visibility === 'public' || (p.visibility === 'friends' && friends)))) fail(404, 'profile_not_found');
      const card = body.known !== undefined && body.known === p.revision && p.revision ? null : (p.card ?? (me ? {...CARD} : null));
      if (!card && !(body.known === p.revision && p.revision)) fail(404, 'profile_not_found');
      const mine = db.events.filter(e => !e.voided && e.changes.some(c => c.accountId === p.id));
      const wins = mine.filter(e => { const m = db.matches.get(e.matchId), t = m.participants.find(x => x.playerId === p.id).team;
        return (e.score[0] > e.score[1]) === (t === 'A'); }).length;
      const peak = Math.max(1_000_000, ...mine.map(e => e.changes.find(c => c.accountId === p.id).afterMilli));
      return {alias: p.alias, tag: p.tag, revision: p.revision, visibility: p.visibility, card, ratingMilli: p.ratingMilli,
        totals: {played: mine.length, wins, peakMilli: peak}};
    },
    socialSave(req, {accountId, body}) {
      const a = account(accountId);
      validCard(body.card, body.visibility);
      if (typeof body.previous !== 'string' || body.previous !== a.revision) fail(409, 'state_conflict');
      Object.assign(a, {card: body.card, visibility: body.visibility, revision: id()});
      return {revision: a.revision};
    },
    socialInvite(req, {accountId, body}) {
      const friend = findHandle(body.alias).id, {matchId, team, slot} = body, m = db.matches.get(matchId);
      if (!m || m.participants[0].playerId !== accountId) fail(404, 'match_not_found');
      refresh(m);
      const held = [...db.seats.values()].filter(s => s.matchId === matchId && (s.recipient === friend || (s.team === team && s.slot === slot)));
      if (!db.links.get(pairKey(accountId, friend))?.accepted || !['invited', 'paired'].includes(m.status)
        || m.participants.some(p => p.playerId === friend || (p.team === team && p.slot === slot)) || held.some(s => !s.declined && s.recipient === friend)) fail(409, 'state_conflict');
      for (const s of held) db.seats.delete(s.id);
      const seat = {id: crypto.randomUUID(), matchId, sender: accountId, recipient: friend, team, slot, expiresAt: Math.min(now() + 600_000, m.expiresAt), declined: false};
      db.seats.set(seat.id, seat); db.socialRev++;
      return {id: seat.id, expiresAt: seat.expiresAt};
    },
    socialAnswer(req, {accountId, body}) {
      const s = db.seats.get(body.id), m = s && refresh(db.matches.get(s.matchId)), revoke = body.action === 'revoke';
      if (!s || (revoke ? s.sender : s.recipient) !== accountId || (!revoke && (s.declined || s.expiresAt <= now()))) fail(404, 'pairing_unavailable');
      db.socialRev++;
      if (body.action === 'decline') { s.declined = true; return {seat: null}; }
      db.seats.delete(s.id);
      if (revoke) return {seat: null};
      if (!['invited', 'paired'].includes(m.status)) fail(404, 'pairing_unavailable');
      m.participants.push({playerId: accountId, team: s.team, slot: s.slot});
      m.status = m.participants.length === seats(m.format) ? 'pending' : 'paired';
      if (m.status === 'pending') m.expiresAt = now() + INACTIVITY_MS;
      return {seat: {matchId: m.matchId, team: s.team, slot: s.slot, status: m.status}};
    },
    // ADR 0027: the creator seats a friend directly; the match becomes a friends' match.
    socialSeat(req, {accountId, body}) {
      const friend = findHandle(body.alias).id, {matchId, team, slot} = body;
      const m = db.matches.get(matchId);
      if (!m || m.participants[0].playerId !== accountId) fail(404, 'match_not_found');
      refresh(m);
      if (!db.links.get(pairKey(accountId, friend))?.accepted) fail(409, 'not_friend');
      if (!['A', 'B'].includes(team) || !Number.isSafeInteger(slot) || slot < 0 || slot >= seats(m.format) / 2 || (team === 'A' && slot === 0)) fail(400, 'invalid_slot');
      if (!['invited', 'paired'].includes(m.status) || m.participants.some(p => p.playerId === friend || (p.team === team && p.slot === slot))) fail(409, 'state_conflict');
      m.kind = 'friends';
      m.participants.push({playerId: friend, team, slot});
      m.status = m.participants.length === seats(m.format) ? 'pending' : 'paired';
      if (m.status === 'pending') m.expiresAt = now() + INACTIVITY_MS;
      return {matchId, team, slot, status: m.status};
    },
    // ADR 0028: read-only token for the Android background check.
    notifyCreate(req, {accountId}) {
      const token = secret('notify');
      db.notify.set(token, accountId);
      return {token};
    },
    notifyRevoke(req, {accountId, body}) {
      let revoked = 0;
      for (const [t, a] of db.notify) if (a === accountId && (!body.token || body.token === t)) { db.notify.delete(t); revoked++; }
      return {revoked};
    },
    notifyPush(req, {body}) {   // the mock never rings: no Firebase here
      if (!db.notify.has(body.token)) fail(401, 'notify_revoked');
      return {status: 'registered'};
    },
    notifyPending(req, {body}) {
      const accountId = db.notify.get(body.token);
      if (!accountId) fail(401, 'notify_revoked');
      const items = [...db.matches.values()].filter(m => { refresh(m); return m.participants.some(p => p.playerId === accountId); })
        .map(m => matchItem(m, accountId)).filter(m => m.toConfirm)
        .map(m => ({matchId: m.matchId, expiresAt: m.expiresAt, ...(({alias, tag}) => ({alias, tag}))(proposalOf(db.matches.get(m.matchId))),
          score: proposalOf(db.matches.get(m.matchId)).score}));
      const requests = [...db.links.values()].filter(l => !l.accepted && l.recipient === accountId).map(l => ({alias: alias(l.sender), tag: tagOf(l.sender)}));
      const tables = tablesOf(accountId).map(t => ({...t, expiresAt: db.matches.get(t.matchId).expiresAt}));
      const {invites, declined} = seatsOf(accountId);
      return {items: items.slice(0, 20), requests: requests.slice(0, 20), tables: tables.slice(0, 10),
        invites: invites.filter(i => i.direction === 'received').map(({id, matchId, format, expiresAt, alias, tag}) => ({id, matchId, format, expiresAt, alias, tag})),
        declined: declined.map(({id, matchId, alias, tag}) => ({id, matchId, alias, tag}))};
    },
    listTeams(req, {accountId}) {
      const rec = list => ({played: list.length, won: list.filter(Boolean).length});
      return {items: [...db.teams.values()].filter(t => seesTeam(t, accountId)).reverse().map(t => ({id: t.id, name: t.name, mine: t.owner === accountId, updatedAt: t.updatedAt,
        members: t.members.map(x => ({playerId: x.accountId, alias: x.accountId ? alias(x.accountId) : null, tag: x.accountId ? tagOf(x.accountId) : null,
          label: x.label, role: x.role, me: x.accountId === accountId})),
        matches: rec([...db.matches.values()].filter(m => m.status === 'confirmed').flatMap(m => lineupsOf(m).filter(l => l.teamId === t.id).map(l => (l.team === 'A') === (m.score[0] > m.score[1])))),
        friendly: rec([...db.friendly.values()].filter(f => f.owner === accountId && f.teamId === t.id).map(f => f.score[0] !== f.score[1] && (f.team === 'A') === (f.score[0] > f.score[1])))}))};
    },
    saveTeam(req, {accountId, body}) {
      const old = db.teams.get(body.id), name = text24(body.name);
      if (old && old.owner !== accountId) fail(404, 'team_not_found');
      if (typeof body.id !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(body.id) || !name || !Array.isArray(body.members) || !body.members.length || body.members.length > 2) fail(400, 'invalid_input');
      const members = body.members.map(x => {
        const who = x.me === true ? accountId : x.alias ? findHandle(x.alias).id : null;
        if (who && who !== accountId && !db.links.get(pairKey(accountId, who))?.accepted) fail(409, 'not_friend');
        if (![undefined, null, 'attack', 'defence'].includes(x.role)) fail(400, 'invalid_input');
        return {accountId: who, label: who ? '' : text24(x.label ?? ''), role: x.role ?? null};
      });
      if (members.length === 2 && ((members[0].role && members[0].role === members[1].role) || (members[0].accountId && members[0].accountId === members[1].accountId))) fail(400, 'invalid_input');
      db.teams.set(body.id, {id: body.id, owner: accountId, name, members, updatedAt: now()});
      return {id: body.id};
    },
    removeTeam(req, {accountId, body}) {
      const t = db.teams.get(body.id);
      if (!t || !seesTeam(t, accountId)) return {removed: false};
      if (t.owner === accountId) db.teams.delete(t.id); else for (const x of t.members) if (x.accountId === accountId) x.accountId = null;
      return {removed: true};
    },
    setLineup(req, {params, accountId, body}) {
      const m = matchFor(params.matchId, accountId), mine = m.participants.find(p => p.playerId === accountId);
      const {team, attackerSlot = null, name = '', teamId = null} = body;
      if (!['A', 'B'].includes(team) || ![null, 0, 1].includes(attackerSlot) || (m.format === '1v1' && attackerSlot !== null)) fail(400, 'invalid_input');
      if (mine.team !== team && !(m.kind === 'friends' && mine.team === 'A' && mine.slot === 0)) fail(409, 'not_your_team');
      if (teamId !== null && !(db.teams.has(teamId) && seesTeam(db.teams.get(teamId), accountId))) fail(404, 'team_not_found');
      if (!['invited', 'paired', 'pending'].includes(m.status)) fail(409, 'state_conflict');
      (m.lineups ??= new Map()).set(team, {team, name: text24(name), teamId, attackerSlot});
      return {matchId: m.matchId, lineups: lineupsOf(m)};
    },
    saveFriendly(req, {accountId, body}) {
      const {id, format, team, names = [], score, startedAt, endedAt, roles, teamNames, teamId, style} = body;
      if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(id) || !['1v1', '2v2'].includes(format) || !['A', 'B'].includes(team) ||
          !Array.isArray(names) || names.length > (format === '2v2' ? 3 : 1) || names.some(n => typeof n !== 'string' || n.trim().length > 24) ||
          !Array.isArray(score) || score.length !== 2 || score.some(x => !Number.isSafeInteger(x) || x < 0 || x > 99) ||
          !Number.isSafeInteger(startedAt) || !Number.isSafeInteger(endedAt) || startedAt > endedAt) fail(400, 'invalid_input');
      const row = {id, format, team, names: names.map(n => n.trim()), score, startedAt, endedAt, owner: accountId,
        ...(roles?.some(Boolean) && {roles}), ...(teamNames?.some(Boolean) && {teamNames: teamNames.map(text24)}), ...(teamId && {teamId}), ...(style && {style: text24(style)})};
      const old = db.friendly.get(id);
      if (old && JSON.stringify(old) !== JSON.stringify(row)) fail(409, 'state_conflict');
      db.friendly.set(id, row);
      return {id};
    },
    listFriendly: (req, {accountId, query, route}) => paginate([...db.friendly.values()].filter(f => f.owner === accountId)
      .sort((a, b) => b.endedAt - a.endedAt).map(({owner, ...f}) => f), query, route, 30),
    deleteFriendly(req, {accountId, body}) {
      const f = db.friendly.get(body.id);
      if (!f || f.owner !== accountId) return {deleted: false};
      db.friendly.delete(body.id);
      return {deleted: true};
    },

    transferStart(req, {accountId}) {
      const transferToken = secret('transfer');
      const t = {accountId, status: 'awaiting_candidate', expiresAt: now() + TRANSFER_TTL, candidate: null};
      db.transfers.set(transferToken, t);
      return {transferToken, expiresAt: t.expiresAt};
    },
    transferStatus: (req, {body}) => { const t = transfer(body.transferToken); return {status: t.status, expiresAt: t.expiresAt}; },
    transferCandidateOptions(req, {body}) {
      const t = transfer(body.transferToken);
      if (t.status !== 'awaiting_candidate') fail(409, 'state_conflict');
      const own = [...db.credentials].filter(([, a]) => a === t.accountId).map(([c]) => c);
      return creation(req, issue('candidate', {token: body.transferToken}), t.accountId, alias(t.accountId), own);
    },
    async transferCandidateVerify(req, {body}) {
      const t = transfer(body.transferToken);
      const c = takeChallenge(body.response, 'candidate', 'webauthn.create');
      if (!c || c.token !== body.transferToken) fail(400, 'transfer_verification_failed');
      if (t.status !== 'awaiting_candidate') fail(409, 'state_conflict');
      t.candidate = {credentialId: body.response.id, keySha256: await hex(`candidate:${body.response.id}`)};
      t.status = 'awaiting_approval';
      return {status: t.status, candidateKeySha256: t.candidate.keySha256};
    },
    transferApproveOptions(req, {body, accountId}) {
      const t = transfer(body.transferToken, accountId);
      if (t.status !== 'awaiting_approval') fail(409, 'state_conflict');
      return {publicKey: request(req, issue('approve', {token: body.transferToken})), candidateKeySha256: t.candidate.keySha256};
    },
    transferApproveVerify(req, {body, accountId}) {
      const t = transfer(body.transferToken, accountId);
      const c = takeChallenge(body.response, 'approve', 'webauthn.get');
      if (!c || c.token !== body.transferToken || db.credentials.get(body.response.id) !== accountId) fail(400, 'transfer_verification_failed');
      if (t.status !== 'awaiting_approval' || body.candidateKeySha256 !== t.candidate.keySha256) fail(409, 'state_conflict');
      t.status = 'awaiting_proof';
      return {status: t.status};
    },
    transferProofOptions(req, {body}) {
      const t = transfer(body.transferToken);
      if (t.status !== 'awaiting_proof') fail(409, 'state_conflict');
      return request(req, issue('proof', {token: body.transferToken}), [t.candidate.credentialId]);
    },
    transferProofVerify(req, {body}) {
      const t = transfer(body.transferToken);
      const c = takeChallenge(body.response, 'proof', 'webauthn.get');
      if (!c || c.token !== body.transferToken || body.response.id !== t.candidate?.credentialId) fail(400, 'transfer_verification_failed');
      if (t.status !== 'awaiting_proof') fail(409, 'state_conflict');
      db.credentials.set(t.candidate.credentialId, t.accountId);
      t.status = 'completed';
      return {status: t.status};
    },
    transferRevoke(req, {body, accountId}) {
      const t = transfer(body.transferToken, accountId);
      if (t.status === 'completed') fail(409, 'state_conflict');
      db.transfers.delete(body.transferToken);
      return {status: 'revoked'};
    },

    createMatch(req, {body, accountId}) {
      const {format, requestId, ttlMs = MATCH_TTL} = body;
      if (!['1v1', '2v2'].includes(format) || typeof requestId !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(requestId) ||
          !Number.isSafeInteger(ttlMs) || ttlMs < 1 || ttlMs > 7 * 24 * 3600 * 1000) fail(400, 'invalid_input');
      const key = `${accountId}:${requestId}`;
      const existing = db.requests.get(key);
      if (existing) {
        const m = db.matches.get(existing);
        if (m.format !== format || m.initialTtlMs !== ttlMs) fail(409, 'state_conflict');
        return {matchId: m.matchId, status: refresh(m).status};
      }
      const createdAt = now();
      const m = {matchId: id(), format, status: 'invited', createdAt, initialTtlMs: ttlMs, expiresAt: createdAt + ttlMs, version: 1, score: null, decidedAt: null,
        participants: [{playerId: accountId, team: 'A', slot: 0}], submissions: new Map(), drafts: new Map(), contests: new Set()};
      db.matches.set(m.matchId, m); db.requests.set(key, m.matchId);
      return {matchId: m.matchId, status: m.status};
    },
    matchSignal(req, {params, accountId, body}) {
      const m = matchFor(params.matchId, accountId);
      const {peerId, key, to, box} = body;
      const hub = m.participants.find(p => p.team === 'A' && p.slot === 0).playerId;
      if (accountId === peerId || !m.participants.some(p => p.playerId === peerId) ||
          (accountId !== hub && peerId !== hub)) fail(404, 'match_not_found');
      if (m.status !== 'pending' || m.expiresAt <= now() || m.submissions.size) fail(409, 'state_conflict');
      const valid = k => typeof k === 'string' && /^B[A-Za-z0-9_-]{86}$/.test(k);
      if (!valid(key) || !(to === null && box === null || valid(to) && to !== key && typeof box === 'string' &&
          box.length <= 20000 && /^[A-Za-z0-9_-]+\.\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{22}$/.test(box))) fail(400, 'invalid_input');
      const signals = m.signals ??= new Map();
      for (const [id, value] of signals) if (value.until <= now()) signals.delete(id);
      const id = accountId + ':' + peerId;
      const remote = signals.get(peerId + ':' + accountId);
      if (signals.get(id)?.key !== key) signals.set(id, {key, until: now() + 45000});
      const mine = signals.get(id);
      if (box && remote?.key === to && mine.to !== to) Object.assign(mine, {to, box});
      return {key: remote?.key ?? null, box: remote?.to === key ? remote.box : null};
    },
    getMatch(req, {params, accountId}) {
      const m = matchFor(params.matchId, accountId);
      return {matchId: m.matchId, format: m.format, kind: m.kind ?? 'ranked', status: m.status, createdAt: m.createdAt, expiresAt: m.expiresAt,
        team: m.participants.find(p => p.playerId === accountId).team, score: m.status === 'confirmed' ? m.score : null,
        submittedByMe: m.submissions.has(accountId), proposal: proposalOf(m), lineups: lineupsOf(m),
        participants: sortParticipants(m.participants.map(p => ({playerId: p.playerId, alias: alias(p.playerId), tag: tagOf(p.playerId), team: p.team, slot: p.slot})))};
    },
    createPairing(req, {body, accountId}) {
      const {matchId, team, slot, ttlMs = INVITE_TTL} = body;
      const m = db.matches.get(matchId);
      if (!m || m.participants[0].playerId !== accountId) fail(404, 'match_not_found');
      refresh(m);
      if (!['A', 'B'].includes(team) || !Number.isSafeInteger(slot) || slot < 0 || slot >= seats(m.format) / 2 || (team === 'A' && slot === 0)) fail(400, 'invalid_slot');
      if (!Number.isSafeInteger(ttlMs) || ttlMs < 1 || ttlMs > 3600_000) fail(400, 'invalid_ttl');
      if (!['invited', 'paired'].includes(m.status) || m.participants.some(p => p.team === team && p.slot === slot)) fail(409, 'state_conflict');
      // A live invitation of the same author is replaced (lost QR); one of another participant keeps the slot.
      for (const p of db.pairings.values()) if (p.matchId === matchId && p.team === team && p.slot === slot && p.state === 'open' && p.expiresAt > now()) {
        if (p.creator !== accountId) fail(409, 'state_conflict');
        p.state = 'revoked';
      }
      const pairingToken = secret('pairing');
      const expiresAt = Math.min(now() + ttlMs, m.expiresAt);
      db.pairings.set(pairingToken, {matchId, team, slot, creator: accountId, expiresAt, state: 'open'});
      return {pairingToken, expiresAt};
    },
    getPairing(req, {body}) {
      const p = db.pairings.get(body.pairingToken);
      const m = p && refresh(db.matches.get(p.matchId));
      if (!p || p.state !== 'open' || p.expiresAt <= now() || !['invited', 'paired'].includes(m.status)) fail(404, 'pairing_unavailable');
      return {matchId: p.matchId, format: m.format, team: p.team, slot: p.slot, creatorAlias: alias(p.creator), creatorTag: tagOf(p.creator), expiresAt: p.expiresAt, state: 'open'};
    },
    acceptPairing(req, {body, accountId}) {
      const p = db.pairings.get(body.pairingToken);
      const m = p && refresh(db.matches.get(p.matchId));
      if (!p || p.state !== 'open' || p.expiresAt <= now() || !['invited', 'paired'].includes(m.status)) fail(404, 'pairing_unavailable');
      if (m.participants.some(x => x.playerId === accountId)) fail(409, 'state_conflict');
      p.state = 'used';
      m.participants.push({playerId: accountId, team: p.team, slot: p.slot});
      m.status = m.participants.length === seats(m.format) ? 'pending' : 'paired';
      if (m.status === 'pending') m.expiresAt = now() + INACTIVITY_MS;  // ADR 0020: no limit to play, only inactivity
      return {matchId: m.matchId, team: p.team, slot: p.slot, status: m.status};
    },
    revokePairing(req, {body, accountId}) {
      const p = db.pairings.get(body.pairingToken);
      if (!p || p.creator !== accountId || p.state !== 'open') return {revoked: false};
      p.state = 'revoked';
      return {revoked: true};
    },
    async submit(req, {params, body, accountId}) {
      const m = matchFor(params.matchId, accountId);
      if (m.status !== 'pending' || m.expiresAt <= now()) fail(409, 'state_conflict');
      if (m.submissions.has(accountId)) fail(409, 'state_conflict');
      if (!validDeclaration(m, accountId, body.input)) fail(400, 'invalid_declaration');
      const input = body.input;
      const summary = {v: 2, player: accountId, score: input.score, praisedPlayer: input.praisedPlayer, praise: input.praise.trim(),
        ownGoals: input.ownGoals, tableIssue: (input.tableIssue ?? '').trim()};
      const json = JSON.stringify(summary), declarationSha256 = await hex(json);
      const draft = m.drafts.get(accountId);
      if (draft && draft !== json) fail(409, 'state_conflict');
      m.drafts.set(accountId, json);
      const expiresAt = Math.min(now() + CHALLENGE_TTL, m.expiresAt);
      const challenge = issue('submit', {matchId: m.matchId, accountId, declarationSha256});
      return {challenge, expiresAt, matchVersion: m.version, declarationSha256, summary};
    },
    confirm(req, {params, body, accountId}) {
      const m = matchFor(params.matchId, accountId);
      const entry = db.challenges.get(body.challenge);
      const cd = clientData(body.assertion);
      if (!entry || entry.kind !== 'submit' || entry.data.accountId !== accountId || entry.data.matchId !== m.matchId || !cd ||
          cd.challenge !== body.challenge || cd.type !== 'webauthn.get' || db.credentials.get(body.assertion.id) !== accountId) fail(400, 'invalid_declaration');
      if (m.status !== 'pending' || m.submissions.has(accountId) || entry.expiresAt <= now()) fail(409, 'state_conflict');
      db.challenges.delete(body.challenge);
      m.submissions.set(accountId, JSON.parse(m.drafts.get(accountId)));
      if (m.submissions.size === 1) { m.expiresAt = now() + (m.kind === 'friends' ? FRIENDS_SIGN_WINDOW_MS : SIGN_WINDOW_MS); m.signedAt = now(); }
      const finalizationStatus = finalize(m);
      return {status: 'accepted', matchVersion: m.version, declarationSha256: entry.data.declarationSha256, finalizationStatus};
    },
    matchActivity(req, {params, accountId}) {
      const m = matchFor(params.matchId, accountId);
      if (m.status === 'pending' && !m.submissions.size && m.expiresAt > now()) m.expiresAt = Math.max(m.expiresAt, now() + INACTIVITY_MS);
      return {matchId: m.matchId, status: m.status, expiresAt: m.expiresAt};
    },
    contest(req, {params, accountId}) {
      const m = matchFor(params.matchId, accountId);
      if (m.status === 'cancelled' || m.status === 'voided') return {kind: 'already-annulled', matchId: m.matchId, effect: null, status: m.status};
      if (m.contests.has(accountId)) return {kind: 'already-contested', matchId: m.matchId, effect: null, status: m.status};
      if (['invited', 'paired'].includes(m.status)) {
        // Not started yet: cancelled for everybody, open invitations revoked, no contest recorded.
        m.status = 'cancelled';
        for (const p of db.pairings.values()) if (p.matchId === m.matchId && p.state === 'open') p.state = 'revoked';
        return {kind: 'cancelled', matchId: m.matchId, effect: 'cancelled', status: 'cancelled'};
      }
      if (!['pending', 'confirmed', 'contested', 'expired'].includes(m.status)) fail(409, 'state_conflict');
      m.contests.add(accountId);
      let effect = null;
      if (m.status === 'pending') { m.status = 'cancelled'; effect = 'cancelled'; }
      else if (m.status === 'confirmed') {
        m.status = 'voided'; effect = 'voided';
        const e = db.events.find(x => x.matchId === m.matchId && !x.voided);
        if (e) { e.lastChanges = e.changes; e.voided = true; recomputeRatings(); }
      }
      return {kind: 'contested', matchId: m.matchId, effect, status: m.status};
    },
    listMatches: (req, {accountId, query, route}) => paginate([...db.matches.values()].filter(m => m.participants.some(p => p.playerId === accountId))
      .map(refresh).sort((a, b) => b.createdAt - a.createdAt).map(m => matchItem(m, accountId)), query, route, 20),
    listHistory: (req, {accountId, query, route}) => paginate(historyItems(accountId, false), query, route, 20),
    leaderboard: (req, {query, route}) => paginate(leaderboard(), query, route, 50),
    publicBoard() {
      const t = now(), {day, start} = boardDay(t), all = [...db.matches.values()].map(refresh);
      const live = all.filter(m => m.status === 'pending' && m.expiresAt > t).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50)
        .map(m => ({format: m.format, since: m.createdAt, signing: m.submissions.size > 0,
          players: [...m.participants].sort(byTeam).map(p => ({alias: alias(p.playerId), team: p.team, slot: p.slot}))}));
      const results = all.filter(m => m.status === 'confirmed' && m.decidedAt >= start && m.decidedAt <= t).sort((a, b) => b.decidedAt - a.decidedAt).slice(0, 50)
        .map(m => {
          const e = db.events.find(x => x.matchId === m.matchId && !x.voided);
          return {format: m.format, decidedAt: m.decidedAt, score: m.score, players: [...m.participants].sort(byTeam).map(p => ({alias: alias(p.playerId),
            team: p.team, slot: p.slot, deltaMilli: e?.changes.find(c => c.accountId === p.playerId)?.deltaMilli ?? null}))};
        });
      return {generatedAt: t, day, timeZone: 'Europe/Rome', leaderboard: leaderboard().slice(0, 100), live, results};
    },

    createShare(req, {body, accountId}) {
      const {scope, subjectId = null, ttlMs = SHARE_TTL} = body;
      if (!['match', 'history', 'leaderboard'].includes(scope) || (scope === 'match') !== (subjectId !== null) ||
          !Number.isSafeInteger(ttlMs) || ttlMs < 1 || ttlMs > 90 * 24 * 3600 * 1000) fail(400, 'invalid_input');
      if (scope === 'match') matchFor(subjectId, accountId);
      const share = {id: id(), scope, subjectId, owner: accountId, createdAt: now(), expiresAt: now() + ttlMs, revoked: false};
      const shareToken = secret('share');
      db.shares.set(shareToken, share);
      return {id: share.id, scope, expiresAt: share.expiresAt, shareToken};
    },
    listShares: (req, {accountId}) => [...db.shares.values()].filter(s => s.owner === accountId && !s.revoked && s.expiresAt > now())
      .sort((a, b) => b.createdAt - a.createdAt).map(s => ({id: s.id, scope: s.scope, subjectId: s.subjectId, createdAt: s.createdAt, expiresAt: s.expiresAt})),
    revokeShare(req, {params, accountId}) {
      const s = [...db.shares.values()].find(x => x.id === params.shareId && x.owner === accountId && !x.revoked);
      if (s) s.revoked = true;
      return {revoked: !!s};
    },
    readShare(req, {token, query, route}) {
      const s = db.shares.get(token);
      if (!s || s.revoked || s.expiresAt <= now() || account(s.owner)?.status !== 'active') fail(404, 'share_not_found');
      const ownerAlias = alias(s.owner);
      if (s.scope === 'match') {
        const m = refresh(db.matches.get(s.subjectId));
        return {scope: 'match', ownerAlias, nextCursor: null, match: {matchId: m.matchId, format: m.format, status: m.status, createdAt: m.createdAt,
          decidedAt: m.status === 'confirmed' ? m.decidedAt : null, score: m.status === 'confirmed' ? m.score : null, participants: sortParticipants(publicParticipants(m, true))}};
      }
      if (s.scope === 'history') return {scope: 'history', ownerAlias, ...paginate(historyItems(s.owner, true), query, route, 20)};
      return {scope: 'leaderboard', ownerAlias, ...paginate(leaderboard(true), query, route, 50)};
    },
  };

  function transfer(token, owner = null) {
    const t = typeof token === 'string' && db.transfers.get(token);
    if (!t || t.expiresAt <= now() || (owner && t.accountId !== owner)) fail(404, 'transfer_unavailable');
    return t;
  }

  // ---- HTTP boundary --------------------------------------------------------------------------------------------
  async function readJson(req) {
    if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') fail(415, 'json_required');
    const text = await req.text();
    if (enc.encode(text).length > MAX_BODY) fail(413, 'body_too_large');
    let body;
    try { body = JSON.parse(text); } catch { fail(400, 'invalid_body'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'invalid_body');
    return body;
  }

  return async function handle(req) {
    const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Balilla-Backend': MOCK_MARKER};
    const send = (status, data) => new Response(data === undefined ? null : JSON.stringify(data), {status,
      headers: data === undefined ? headers : {...headers, 'Content-Type': 'application/json; charset=utf-8'}});
    try {
      const url = new URL(req.url);
      const candidates = routes.map(r => ({r, m: r.regex.exec(url.pathname)})).filter(x => x.m);
      if (!candidates.length) fail(404, 'not_found');
      const hit = candidates.find(x => x.r.method === req.method);
      if (!hit) fail(405, 'method_not_allowed');
      const {r: route, m} = hit;
      const query = {};
      for (const [k, v] of url.searchParams) {
        if (!route.paginated || Object.hasOwn(query, k)) fail(400, 'invalid_query');
        if (k === 'cursor' && v.length > 0 && v.length <= 1024) query.cursor = v;
        else if (k === 'limit' && /^[1-9][0-9]{0,2}$/.test(v)) query.limit = Number(v);
        else fail(400, 'invalid_query');
      }
      let token = null, accountId = null;
      if (route.auth !== 'none') {
        const match = TOKEN.exec(req.headers.get('authorization') ?? '');
        if (route.auth === 'share') { if (!match || match[2] !== 'share') fail(404, 'share_not_found'); token = match[1]; }
        else {
          if (!match || match[2] !== 'session') fail(401, 'unauthorized');
          token = match[1];
          const s = db.sessions.get(token);
          if (!s || s.expiresAt <= now() || account(s.accountId)?.status !== 'active') fail(401, 'unauthorized');
          accountId = s.accountId;
        }
      }
      let body = {};
      if (route.method === 'POST') {
        body = await readJson(req);
        const required = route.body?.required ?? [], optional = route.body?.optional ?? [];
        if (required.some(k => !Object.hasOwn(body, k)) || Object.keys(body).some(k => !required.includes(k) && !optional.includes(k))) fail(400, 'invalid_body');
        if (required.includes('response') && (!body.response || typeof body.response !== 'object')) fail(400, 'invalid_body');
      }
      const data = await ops[route.id](req, {body, query, token, accountId, params: m.groups ?? {}, route});
      checkResponse(route, data);
      if (route.id === 'publicBoard') {   // public, read-only: any origin, briefly cacheable, not indexed (backend ADR 0021)
        return new Response(JSON.stringify(data), {status: 200, headers: {...headers, 'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=30', 'Access-Control-Allow-Origin': '*', 'X-Robots-Tag': 'noindex'}});
      }
      return send(route.status, data);
    } catch (e) {
      if (e instanceof HttpError) return send(e.status, {error: {code: e.code}});
      console.error(e);
      return send(503, {error: {code: 'service_unavailable'}});
    }
  };
}
