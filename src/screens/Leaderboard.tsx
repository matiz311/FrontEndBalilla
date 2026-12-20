import {myProfile} from '../lib/views';
import {api} from '../lib/api';
import {authed, usePaged, useResource} from '../lib/hooks';
import {Message, Screen} from '../components/ui';
import {LeaderboardTable, MoreButton} from '../components/Lists';
import {ShareScopeButton} from './History';

export function Leaderboard() {
  const list = usePaged(c => authed(t => api.leaderboard(t, c, 50)), []);
  const profile = useResource(() => authed(myProfile), []);
  return (
    <Screen title="Classifica">
      <p class="hint" style="margin-top: -0.5rem">Elo globale, iniziale 1000, calcolato dal server sulle partite confermate.</p>
      <Message error={list.error} />
      {!list.loading && list.done && !list.items.length && <p class="panel">Classifica ancora vuota. Gioca la prima partita da Gioca.</p>}
      {list.items.length > 0 && <LeaderboardTable items={list.items} me={profile.data?.alias} meTag={profile.data?.tag} />}
      <MoreButton done={list.done} loading={list.loading} onMore={list.more} />
      <button type="button" class="link" onClick={() => list.reload()}>Aggiorna</button>
      <ShareScopeButton scope="leaderboard" label="Condividi la classifica" title="Classifica di calcio balilla" />
    </Screen>
  );
}
