import {describe, expect, it} from 'vitest';
import contract from '../../contract/v1.json';
import {createApi} from '../../src/lib/api';

type Route = (typeof contract.routes)[number] & {body?: {required: string[]; optional?: string[]}; paginated?: {maxLimit: number}};
const routes = (contract.routes as Route[]).map(r => ({...r, regex: new RegExp('^' + r.path.replace(/\{\w+\}/g, '[A-Za-z0-9_-]{1,128}') + '$')}));

describe('client ↔ public contract v1', () => {
  const calls: Array<{method: string; path: string; query: string; body: Record<string, unknown> | null; auth: string | null}> = [];
  const api = createApi({base: '/v1', timeoutMs: 1000, fetch: (async (url: string, init: RequestInit) => {
    const u = new URL(url, 'http://x');
    calls.push({method: init.method!, path: u.pathname, query: u.search, body: init.body ? JSON.parse(init.body as string) : null,
      auth: (init.headers as Record<string, string>).Authorization ?? null});
    return new Response('{}', {status: 200});
  }) as unknown as typeof fetch});

  it('every client call matches a contract route, its auth and its body keys', async () => {
    const s = 'session.x', t = 'transfer.x', r = {id: 'c'};
    await Promise.all([
      api.socialSync(s,'v'), api.socialContact(s,'Ada','accept'), api.socialCard(s,'Ada','v'), api.socialInvite(s,'Ada','m1','B',0),
      api.socialAnswer(s,'id','join'),api.socialSeat(s,'Ada','m1','B',0),api.saveFriendly(s,{id:'f'.repeat(20),format:'1v1',team:'A',names:[],score:[10,5],startedAt:1,endedAt:2}),api.myFriendly(s),api.myTeams(s),api.saveTeam(s,'t'.repeat(20),'Bar',[{me:true}]),api.removeTeam(s,'t'.repeat(20)),api.setLineup(s,'m1',{team:'A',name:'Bar',teamId:null,attackerSlot:0}),api.deleteFriendly(s,'f'.repeat(20)),api.notifyCreate(s),api.notifyRevoke(s),api.notifyPending('notify.x'),api.notifyPush('notify.x','f'.repeat(22)),api.socialSave(s,{nickname:'',bio:'',role:'any',avatar:'initial',photo:'',cover:''},'private',''),
      api.signupOptions('alias'), api.signupVerify(r, {firstName: 'A'}), api.loginOptions(), api.loginVerify(r),
      api.recoveryOptions('recovery.x'), api.recoveryVerify('recovery.x', r), api.logout(s), api.me(s), api.profile(s), api.changeAlias(s, 'Ada'),
      api.transferStart(s), api.transferStatus(t), api.transferCandidateOptions(t), api.transferCandidateVerify(t, r),
      api.transferApproveOptions(s, t), api.transferApproveVerify(s, t, 'ab', r), api.transferProofOptions(t), api.transferProofVerify(t, r),
      api.transferRevoke(s, t), api.createMatch(s, '1v1', 'r'.repeat(16)), api.match(s, 'm1'), api.createPairing(s, 'm1', 'B', 0),
      api.inspectPairing(s, 'pairing.x'), api.acceptPairing(s, 'pairing.x'), api.revokePairing(s, 'pairing.x'),
      api.submit(s, 'm1', {score: [1, 0], praisedPlayer: 'p', praise: 'x', ownGoals: 0}), api.confirm(s, 'm1', 'c', r), api.contest(s, 'm1'), api.activity(s, 'm1'), api.signal(s, 'm1', 'p2', 'k', null, null),
      api.myMatches(s, 'c', 20), api.myHistory(s), api.leaderboard(s, null, 100), api.createShare(s, 'match', 'm1'), api.listShares(s),
      api.revokeShare(s, 'sh1'), api.readShared('share.x', 'c'), api.publicBoard(),
    ]);
    const used = new Set<string>();
    for (const c of calls) {
      const route = routes.find(x => x.method === c.method && x.regex.test(c.path));
      expect(route, `${c.method} ${c.path}`).toBeDefined();
      used.add(route!.id);
      expect(c.auth?.split(' ')[1]?.split('.')[0] ?? 'none', route!.id).toBe(route!.auth === 'none' ? 'none' : route!.auth);
      if (c.query) expect(route!.paginated, `${route!.id} query`).toBeDefined();
      if (route!.method === 'POST') {
        const keys = Object.keys(c.body ?? {});
        const allowed = [...route!.body!.required, ...(route!.body!.optional ?? [])];
        expect(keys.filter(k => !allowed.includes(k)), route!.id).toEqual([]);
        expect(route!.body!.required.filter(k => !keys.includes(k)), route!.id).toEqual([]);
      } else expect(c.body).toBeNull();
    }
    expect([...used].sort()).toEqual(routes.map(x => x.id).sort());   // the client covers the whole contract
  });
});

describe('versione dell’app (BackendBalilla ADR 0029)', () => {
  it('ha il formato atteso dal server', async () => {
    const {appHeader} = await import('../../src/lib/api');
    expect(appHeader()).toMatch(/^[0-9A-Za-z.-]+(\+[0-9A-Za-z.-]{1,64})?; (android|web)$/);  // build: «0.4.0+ci.1.1.abc; android»
  });
});
