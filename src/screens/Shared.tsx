import {useCallback, useEffect, useState} from 'preact/hooks';
import {api, ApiError} from '../lib/api';
import {useStore} from '../lib/store';
import {tokens} from '../lib/router';
import type {HistoryItem, LeaderboardItem, SharedView} from '../lib/types';
import {Message, Screen} from '../components/ui';
import {counted} from '../lib/training';
import {HistoryLine, LeaderboardTable, MatchLine, MoreButton} from '../components/Lists';

/** Read-only projection opened from a link, without an account: GET /v1/shared with the share bearer. */
export function Shared() {
  const token = useStore(tokens.share);
  const [view, setView] = useState<SharedView | null>(null);
  const [items, setItems] = useState<(HistoryItem | LeaderboardItem)[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (from: string | null) => {
    if (!token) return;
    setLoading(true); setError(null);
    try {
      const v = await api.readShared(token, from);
      setView(v);
      if (v.scope !== 'match') { const page = v.items as (HistoryItem | LeaderboardItem)[]; setItems(prev => from ? [...prev, ...page] : page); }
      setCursor(v.nextCursor);
    } catch (e) { setError(e); } finally { setLoading(false); }
  }, [token]);
  useEffect(() => { load(null); }, [load]);

  const unavailable = !token || (error instanceof ApiError && error.status === 404);
  if (unavailable) {
    return (
      <Screen title="Link non disponibile">
        <p class="notice">Il link è scaduto, è stato revocato o non è valido. Chiedi un nuovo link a chi l'ha condiviso.</p>
      </Screen>
    );
  }
  const title = view?.scope === 'match' ? 'Partita condivisa' : view?.scope === 'history' ? 'Storico Elo condiviso' : view ? 'Classifica condivisa' : 'Contenuto condiviso';
  return (
    <Screen title={title}>
      {view?.ownerAlias && <p class="hint">Condiviso da {view.ownerAlias}. Sola lettura.</p>}
      <Message error={error} />
      {loading && !view && <p role="status">Caricamento…</p>}
      {view?.scope === 'match' && (view.match ? <div class="panel"><MatchLine m={view.match} /></div> : <p>Partita non disponibile.</p>)}
      {view?.scope === 'history' && (
        <div class="panel"><ul class="list">{(items as HistoryItem[]).filter(counted).map(h => <li key={h.eventSeq}><HistoryLine h={h} /></li>)}</ul></div>
      )}
      {view?.scope === 'leaderboard' && <div class="panel"><LeaderboardTable items={items as LeaderboardItem[]} /></div>}
      {view && view.scope !== 'match' && <MoreButton done={!cursor} loading={loading} onMore={() => load(cursor)} />}
    </Screen>
  );
}
