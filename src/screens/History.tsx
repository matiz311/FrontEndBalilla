import {myMatches, myHistory} from '../lib/views';
import {useState} from 'preact/hooks';
import {api} from '../lib/api';
import {tokenLink} from '../lib/fragment';
import {authed, usePaged} from '../lib/hooks';
import {Busy, Copy, Message, Screen, ShareButton, useAction} from '../components/ui';
import {HistoryLine, MatchLine, MoreButton} from '../components/Lists';
import {TrainingLog} from '../components/Training';
import type {ShareScope} from '../lib/types';

export function History({initial = 'matches'}: {initial?: 'matches' | 'training'}) {
  const [tab, setTab] = useState<'matches' | 'training' | 'rating'>(initial);
  return (
    <Screen title="Storico">
      <div class="tabs" role="tablist" aria-label="Vista dello storico">
        <button type="button" role="tab" aria-selected={tab === 'matches'} class={tab === 'matches' ? 'tab active' : 'tab'} onClick={() => setTab('matches')}>Partite</button>
        <button type="button" role="tab" aria-selected={tab === 'training'} class={tab === 'training' ? 'tab active' : 'tab'} onClick={() => setTab('training')}>Amichevoli</button>
        <button type="button" role="tab" aria-selected={tab === 'rating'} class={tab === 'rating' ? 'tab active' : 'tab'} onClick={() => setTab('rating')}>Elo</button>
      </div>
      {tab === 'matches' ? <Matches /> : tab === 'training' ? <TrainingLog /> : <Rating />}
      {tab !== 'training' && <ShareScopeButton scope="history" label="Condividi il mio storico Elo" title="Storico Elo di calcio balilla" />}
    </Screen>
  );
}

// Matches that never produced a result (owner decision of 13/12/2026): hidden by default, shown on request.
const NO_RESULT = new Set(['expired', 'cancelled']);

function Matches() {
  const list = usePaged(c => authed(t => c ? api.myMatches(t, c, 20) : myMatches(t)), []);
  const [showAll, setShowAll] = useState(false);
  const hidden = list.items.filter(m => NO_RESULT.has(m.status)).length;
  const items = showAll ? list.items : list.items.filter(m => !NO_RESULT.has(m.status));
  return (
    <div class="panel">
      <Message error={list.error} />
      {!list.loading && list.done && !items.length && <p>Nessuna partita.</p>}
      <ul class="list">{items.map(m => <li key={m.matchId}><MatchLine m={m} link /></li>)}</ul>
      <MoreButton done={list.done} loading={list.loading} onMore={list.more} />
      {(hidden > 0 || showAll) && (
        <button type="button" class="link" onClick={() => setShowAll(v => !v)}>
          {showAll ? 'Nascondi le partite scadute e annullate' : `Mostra anche le partite scadute e annullate (${hidden})`}
        </button>
      )}
    </div>
  );
}

function Rating() {
  const list = usePaged(c => authed(t => c ? api.myHistory(t, c, 20) : myHistory(t)), []);
  return (
    <div class="panel">
      <Message error={list.error} />
      {!list.loading && list.done && !list.items.length && <p>Nessuna variazione Elo registrata.</p>}
      <ul class="list">{list.items.map(h => <li key={h.eventSeq}><HistoryLine h={h} /></li>)}</ul>
      <MoreButton done={list.done} loading={list.loading} onMore={list.more} />
    </div>
  );
}

export function ShareScopeButton({scope, label, title}: {scope: Exclude<ShareScope, 'match'>; label: string; title: string}) {
  const [link, setLink] = useState<string | null>(null);
  const create = useAction(async () => {
    const r = await authed(t => api.createShare(t, scope));
    setLink(tokenLink('share', r.shareToken));
  });
  return (
    <div class="panel">
      <Message error={create.error} />
      {link ? <div class="row"><ShareButton url={link} title={title} /><Copy text={link} label="Copia link" /></div>
        : <Busy busy={create.busy} class="secondary" onClick={() => create.run()}>{label}</Busy>}
    </div>
  );
}
