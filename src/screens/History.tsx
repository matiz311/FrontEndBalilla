import {myHistory, myMatches, myProfile} from '../lib/views';
import {useMemo, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {tokenLink} from '../lib/fragment';
import {elo, eloDelta} from '../lib/format';
import {authed, usePaged, useResource} from '../lib/hooks';
import {Busy, Copy, Message, Screen, ShareButton, useAction} from '../components/ui';
import {MoreButton} from '../components/Lists';
import {Progress, RatedRow, Split, TrainingLog} from '../components/Training';
import {rated} from '../lib/training';
import type {ShareScope} from '../lib/types';

export function History({initial = 'matches'}: {initial?: 'matches' | 'training'}) {
  const [tab, setTab] = useState<'matches' | 'training'>(initial);
  return (
    <Screen title="Storico">
      <div class="tabs" role="tablist" aria-label="Vista dello storico">
        <button type="button" role="tab" aria-selected={tab === 'matches'} class={tab === 'matches' ? 'tab active' : 'tab'} onClick={() => setTab('matches')}>Partite</button>
        <button type="button" role="tab" aria-selected={tab === 'training'} class={tab === 'training' ? 'tab active' : 'tab'} onClick={() => setTab('training')}>Amichevoli</button>
      </div>
      {tab === 'matches' ? <Matches /> : <TrainingLog />}
      {tab !== 'training' && <ShareScopeButton scope="history" label="Condividi il mio storico Elo" title="Storico Elo di calcio balilla" />}
    </Screen>
  );
}

// Matches that never produced a result (owner decision of 13/12/2026): hidden by default, shown on request.
const NO_RESULT = new Set(['expired', 'cancelled']);

/** One list for the matches and their Elo (owner decision of 22/12/2026), with the same summary as the friendly ones. */
function Matches() {
  const list = usePaged(c => authed(t => c ? api.myMatches(t, c, 20) : myMatches(t)), []);
  const elos = usePaged(c => authed(t => c ? api.myHistory(t, c, 20) : myHistory(t)), []);
  const me = useResource(() => authed(myProfile), []);
  const [showAll, setShowAll] = useState(false);
  const r = useMemo(() => rated(elos.items), [elos.items]);
  const changes = useMemo(() => new Map(elos.items.filter(h => !h.voided).map(h => [h.matchId, h])), [elos.items]);
  const hidden = list.items.filter(m => NO_RESULT.has(m.status)).length;
  const items = showAll ? list.items : list.items.filter(m => !NO_RESULT.has(m.status));
  return (
    <>
      <Message error={list.error ?? elos.error} />
      {r.played > 0 && r.ratingMilli !== null && (
        <Progress t={r} partial={!elos.done} lead={
          <p class="rating-now">Elo <strong class="num">{elo(r.ratingMilli)}</strong> <span class={r.formDeltaMilli < 0 ? 'delta-down' : 'delta-up'}>{eloDelta(r.formDeltaMilli)}</span> {r.form.length === 1 ? 'nell’ultima' : `nelle ultime ${r.form.length}`}</p>}>
          <Split title="Per formato" rows={r.formats} />
        </Progress>
      )}
      <div class="group">
        {list.loading && !list.items.length && <p class="group-empty" role="status">Caricamento…</p>}
        {!list.loading && list.done && !items.length && <p class="group-empty">Nessuna partita.</p>}
        <ul class="list">{items.map(m => <li key={m.matchId}><RatedRow m={m} change={changes.get(m.matchId)} me={me.data} /></li>)}</ul>
      </div>
      <MoreButton done={list.done} loading={list.loading || elos.loading} onMore={() => { list.more(); elos.more(); }} />
      {(hidden > 0 || showAll) && (
        <button type="button" class="link" onClick={() => setShowAll(v => !v)}>
          {showAll ? 'Nascondi le partite scadute e annullate' : `Mostra anche le partite scadute e annullate (${hidden})`}
        </button>
      )}
    </>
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
