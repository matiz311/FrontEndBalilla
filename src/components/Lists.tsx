import {tagText} from '../lib/social';
import {dateTime, elo, eloDelta, scoreText, statusLabel, teamLabel} from '../lib/format';
import type {HistoryItem, LeaderboardItem, MatchSummary, PublicParticipant, SharedMatch} from '../lib/types';
import {Link} from './ui';

const names = (ps: PublicParticipant[], team: 'A' | 'B') =>
  ps.filter(p => p.team === team).map(p => p.alias ?? 'Giocatore').join(' e ') || '—';

export function MatchLine({m, link}: {m: MatchSummary | SharedMatch; link?: boolean}) {
  const lineups = 'lineups' in m ? m.lineups : undefined;
  const side = (t: 'A' | 'B') => { const team = lineups?.find(l => l.team === t)?.name; return team ? <>{team} <span class="side-names">({names(m.participants, t)})</span></> : names(m.participants, t); };
  const body = (
    <>
      <span class="line-main">{side('A')} <strong>{m.score ? scoreText(m.score) : 'vs'}</strong> {side('B')}</span>
      <small>{m.format === '1v1' ? 'Singolo' : 'Doppio'}, {m.score ? dateTime(m.decidedAt ?? m.createdAt) : statusLabel[m.status].toLowerCase()}</small>
    </>
  );
  return link ? <Link to={{name: 'match', matchId: m.matchId}} class="item">{body}</Link> : <div class="item">{body}</div>;
}

export function HistoryLine({h}: {h: HistoryItem}) {
  return (
    <div class={h.voided ? 'item voided' : 'item'}>
      <span class="line-main">{names(h.participants, 'A')} <strong>{h.score ? scoreText(h.score) : '—'}</strong> {names(h.participants, 'B')}</span>
      <small>
        {dateTime(h.decidedAt)}, {teamLabel(h.team)}<br />{h.voided ? 'Annullata, Elo non applicato' : <>Elo {elo(h.beforeMilli)} → {elo(h.afterMilli)} (<span class={h.deltaMilli < 0 ? 'delta-down' : 'delta-up'}>{eloDelta(h.deltaMilli)}</span>)</>}
      </small>
    </div>
  );
}

export function LeaderboardTable({items, me, meTag}: {items: LeaderboardItem[]; me?: string | null; meTag?: number}) {
  // The four-digit number only where it tells two rows apart (BackendBalilla ADR 0026).
  const seen = new Map<string, number>();
  for (const r of items) if (r.alias) { const k = r.alias.normalize('NFKC').toLowerCase(); seen.set(k, (seen.get(k) ?? 0) + 1); }
  const shared = (a: string | null) => !!a && (seen.get(a.normalize('NFKC').toLowerCase()) ?? 0) > 1;
  return (
    <div class="ranking-wrap">
      <table class="ranking">
        <caption class="sr-only">Classifica Elo globale</caption>
        <thead class="sr-only"><tr><th scope="col">Posizione</th><th scope="col">Giocatore</th><th scope="col">Elo</th></tr></thead>
        <tbody>
          {items.map(r => {
            const mine = !!me && r.alias === me && (meTag === undefined || r.tag == null || r.tag === meTag);
            return (
              <tr key={r.rank} class={mine ? 'me' : undefined} aria-current={mine ? 'true' : undefined}>
                <td>{r.rank}</td><td><strong>{r.alias ?? '—'}</strong>{shared(r.alias) && <span class="tag">{tagText(r.tag)}</span>}{mine && ' (tu)'}</td><td>{elo(r.ratingMilli)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function MoreButton({done, loading, onMore}: {done: boolean; loading: boolean; onMore: () => void}) {
  if (done) return null;
  return <button type="button" class="secondary" disabled={loading} aria-busy={loading} onClick={onMore}>{loading ? 'Caricamento…' : 'Carica altri'}</button>;
}
