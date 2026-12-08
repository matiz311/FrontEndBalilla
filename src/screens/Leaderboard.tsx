import {api} from '../lib/api';
import {authed, usePaged} from '../lib/hooks';
import {Message, Screen} from '../components/ui';
import {LeaderboardTable, MoreButton} from '../components/Lists';
import {ShareScopeButton} from './History';

export function Leaderboard() {
  const list = usePaged(c => authed(t => api.leaderboard(t, c, 50)), []);
  return (
    <Screen title="Classifica">
      <div class="panel">
        <p class="hint">Un solo Elo globale, iniziale 1000, calcolato dal server sulle partite confermate.</p>
        <Message error={list.error} />
        {!list.loading && list.done && !list.items.length && <p>Classifica ancora vuota.</p>}
        {list.items.length > 0 && <LeaderboardTable items={list.items} />}
        <MoreButton done={list.done} loading={list.loading} onMore={list.more} />
        <button type="button" class="secondary" onClick={() => list.reload()}>Aggiorna</button>
      </div>
      <ShareScopeButton scope="leaderboard" label="Condividi la classifica" title="Classifica di calcio balilla" />
    </Screen>
  );
}
