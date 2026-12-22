import {useMemo} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, usePaged} from '../lib/hooks';
import {dateTime} from '../lib/format';
import {average, friendlySide, outcome, percent, training, type Tally} from '../lib/training';
import type {FriendlyMatch} from '../lib/types';
import {MoreButton} from './Lists';
import {Busy, Link, Message, useAction} from './ui';

const BADGE = {win: ['win', 'V', 'Vittoria'], loss: ['loss', 'S', 'Sconfitta'], draw: ['draw', 'P', 'Pareggio']} as const;
const roleName = {attack: 'In attacco', defence: 'In difesa'} as const;

export function FriendlyRow({f, onRemove, busy}: {f: FriendlyMatch; onRemove?: () => void; busy?: boolean}) {
  const [cls, letter, name] = BADGE[outcome(f)];
  const extra = [f.roles?.[0] && roleName[f.roles[0]].toLowerCase(), f.style && `allenamento: ${f.style}`].filter(Boolean).join(', ');
  return (
    <div class="group-row" style="min-height: 56px">
      <span class={`result-badge ${cls}`} aria-label={name}>{letter}</span>
      <div class="grow">
        <div>{friendlySide(f, 'mine')} contro {friendlySide(f, 'theirs')}, {f.score[0]} a {f.score[1]}</div>
        <div class="sub">{dateTime(f.endedAt)}{extra && <><br />{extra.replace(/^./, c => c.toUpperCase())}</>}</div>
      </div>
      {onRemove && <Busy busy={!!busy} class="link" aria-label={`Elimina l’amichevole del ${dateTime(f.endedAt)}`} onClick={onRemove}>Elimina</Busy>}
    </div>
  );
}

function Split({title, rows}: {title: string; rows: [string, Tally][]}) {
  if (!rows.length) return null;
  return (
    <table class="split">
      <caption>{title}</caption>
      <thead><tr><th scope="col"><span class="sr-only">Voce</span></th><th scope="col">Giocate</th><th scope="col">Vinte</th><th scope="col">Gol</th></tr></thead>
      <tbody>{rows.map(([k, t]) => <tr key={k}><th scope="row">{k}</th><td class="num">{t.played}</td><td class="num">{percent(t)}%</td>
        <td class="num">{average(t.scored, t.played)}–{average(t.conceded, t.played)}</td></tr>)}</tbody>
    </table>
  );
}

/** Friendly matches as a training log (ADR 0019): how it is going overall, by style practised and by role. No Elo. */
export function TrainingLog() {
  const list = usePaged(c => authed(t => api.myFriendly(t, c, 100)), []);
  const remove = useAction(async (id: string) => { await authed(t => api.deleteFriendly(t, id)); await list.reload(); });
  const t = useMemo(() => training(list.items), [list.items]);
  if (list.done && !list.items.length) return <div class="panel"><p>Nessuna amichevole ancora.</p><Link to={{name: 'friendly'}} class="button secondary">Gioca un’amichevole</Link></div>;
  return (
    <>
      <Message error={list.error ?? remove.error} />
      {t.played > 0 && <section class="panel training" aria-labelledby="training-title">
        <h2 id="training-title">Come stai andando</h2>
        <dl class="pc-stats">
          <div><dt>Giocate</dt><dd class="num">{t.played}</dd></div>
          <div><dt>Vinte</dt><dd class="num">{percent(t)}%</dd></div>
          <div><dt>Gol fatti</dt><dd class="num">{average(t.scored, t.played)}</dd></div>
          <div><dt>Gol subiti</dt><dd class="num">{average(t.conceded, t.played)}</dd></div>
        </dl>
        <p class="form-title" id="form-title">{t.form.length === 1 ? 'Ultima partita' : `Ultime ${t.form.length}, la più recente a destra`}</p>
        <ol class="form" aria-labelledby="form-title">{t.form.map((o, i) => <li key={i} class={`result-badge ${BADGE[o][0]}`}><span aria-hidden="true">{BADGE[o][1]}</span><span class="sr-only">{BADGE[o][2]}</span></li>)}</ol>
        <Split title="Per stile in allenamento" rows={t.styles} />
        <Split title="Per ruolo" rows={t.roles.map(([k, v]) => [roleName[k], v])} />
        {!list.done && <p class="hint">Calcolato sulle ultime {t.played}.</p>}
      </section>}
      <div class="group">
        {list.loading && !list.items.length && <p class="group-empty" role="status">Caricamento…</p>}
        <ul class="list">{list.items.map(f => <li key={f.id}><FriendlyRow f={f} busy={remove.busy} onRemove={() => void remove.run(f.id)} /></li>)}</ul>
      </div>
      <MoreButton done={list.done} loading={list.loading} onMore={list.more} />
    </>
  );
}
