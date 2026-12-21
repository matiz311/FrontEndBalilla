import {useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {authed, useResource} from '../lib/hooks';
import {useCritical} from '../lib/critical';
import {requestId} from '../lib/ids';
import {dateTime} from '../lib/format';
import type {FriendlyMatch, Format} from '../lib/types';
import {SoloScoreboard, writeSolo} from '../components/SoloScore';
import {Busy, Message, Screen, useAction} from '../components/ui';

// Friendly match (owner, 21/12/2026; BackendBalilla ADR 0027): one phone keeps the score, nobody else signs or needs an
// account, no Elo. The result is saved for the player who kept it. The match in progress and the results not yet sent
// stay on this phone, so a restart or a missing network loses nothing.
interface Current {id: string; format: Format; names: string[]; startedAt: number}
const CURRENT = 'balilla.friendly.current';
const UNSENT = 'balilla.friendly.unsent';
const read = <T,>(key: string, fallback: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; } };
const write = (key: string, v: unknown) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage off */ } };

/** Results saved on the phone and not yet on the server: sent again at every opening. */
async function sendUnsent(): Promise<number> {
  const unsent = read<FriendlyMatch[]>(UNSENT, []);
  const left: FriendlyMatch[] = [];
  for (const f of unsent) {
    try { await authed(t => api.saveFriendly(t, f)); } catch { left.push(f); }
  }
  write(UNSENT, left.length ? left : null);
  return left.length;
}

function label(f: Pick<FriendlyMatch, 'format' | 'names'>, team: 'mine' | 'theirs'): string {
  const [mate, ...opp] = f.format === '2v2' ? f.names : ['', ...f.names];
  if (team === 'mine') return f.format === '2v2' && mate ? `Tu e ${mate}` : 'Tu';
  const named = opp.filter(Boolean);
  return named.length ? named.join(' e ') : 'Avversari';
}

export function Friendly() {
  const [current, setCurrent] = useState<Current | null>(() => read<Current | null>(CURRENT, null));
  const [format, setFormat] = useState<Format>('1v1');
  const [names, setNames] = useState<string[]>(['', '', '']);
  const [done, setDone] = useState<string | null>(null);
  const [unsent, setUnsent] = useState(() => read<FriendlyMatch[]>(UNSENT, []).length);
  useCritical(!!current, 'amichevole');
  const list = useResource(() => authed(t => api.myFriendly(t)), []);
  useEffect(() => { if (unsent) void sendUnsent().then(n => { setUnsent(n); list.reload(); }); }, []);

  const start = () => {
    const fields = format === '2v2' ? names : names.slice(1, 2);
    const c: Current = {id: requestId(), format, names: fields.map(n => n.replace(/\s+/g, ' ').trim().slice(0, 24)), startedAt: Date.now()};
    write(CURRENT, c); setCurrent(c); setDone(null);
  };
  const save = useAction(async (score: [number, number], startedAt: number) => {
    const c = current!;
    const f: FriendlyMatch = {id: c.id, format: c.format, team: 'A', names: c.names, score, startedAt, endedAt: Math.max(startedAt, Date.now())};
    write(UNSENT, [...read<FriendlyMatch[]>(UNSENT, []).filter(x => x.id !== f.id), f]);
    write(CURRENT, null); writeSolo(`friendly-${c.id}`, null); setCurrent(null);
    const left = await sendUnsent();
    setUnsent(left);
    setDone(left ? `Risultato ${score[0]} – ${score[1]} salvato sul telefono: lo invio appena torna la rete.` : `Risultato ${score[0]} – ${score[1]} salvato.`);
    list.reload();
  });
  const remove = useAction(async (id: string) => { await authed(t => api.deleteFriendly(t, id)); list.reload(); });
  const quit = () => { if (!current) return; writeSolo(`friendly-${current.id}`, null); write(CURRENT, null); setCurrent(null); };

  if (current) {
    return (
      <Screen title="Amichevole" back={{name: 'play'}}>
        <SoloScoreboard id={`friendly-${current.id}`} mine="A" closeLabel="Chiudi e salva"
          names={{A: label(current, 'mine'), B: label(current, 'theirs')}} onClose={(score, at) => void save.run(score, at)} />
        <h2 class="more-title">Altre azioni</h2>
        <p class="hint">Senza Elo e senza firme: il risultato resta solo tuo.</p>
        <button type="button" class="link" onClick={quit}>Annulla l’amichevole</button>
      </Screen>
    );
  }

  return (
    <Screen title="Amichevole" back={{name: 'play'}}>
      <p class="hint" style="margin-top: -0.5rem">Segni tu i punti, gli altri non devono registrarsi né firmare. Non conta per l’Elo.</p>
      <Message error={save.error} info={done} />
      {unsent > 0 && <p class="hint" role="status">{unsent === 1 ? 'Un risultato' : `${unsent} risultati`} in attesa di rete.</p>}
      <fieldset class="choice">
        <legend>Formato</legend>
        <div class="chips">
          <button type="button" class="chip" aria-pressed={format === '1v1'} onClick={() => setFormat('1v1')}>Singolo</button>
          <button type="button" class="chip" aria-pressed={format === '2v2'} onClick={() => setFormat('2v2')}>Doppio</button>
        </div>
      </fieldset>
      <form onSubmit={e => { e.preventDefault(); start(); }}>
        {format === '2v2' && <>
          <label for="f-mate">Il tuo compagno (facoltativo)</label>
          <input id="f-mate" maxLength={24} value={names[0]} autoComplete="off" onInput={e => setNames([e.currentTarget.value, names[1]!, names[2]!])} />
        </>}
        <label for="f-opp1">{format === '2v2' ? 'Primo avversario' : 'Avversario'} (facoltativo)</label>
        <input id="f-opp1" maxLength={24} value={names[1]} autoComplete="off" onInput={e => setNames([names[0]!, e.currentTarget.value, names[2]!])} />
        {format === '2v2' && <>
          <label for="f-opp2">Secondo avversario (facoltativo)</label>
          <input id="f-opp2" maxLength={24} value={names[2]} autoComplete="off" onInput={e => setNames([names[0]!, names[1]!, e.currentTarget.value])} />
        </>}
        <button type="submit" class="primary">Inizia l’amichevole</button>
      </form>

      <h2 class="section-title">Le tue amichevoli</h2>
      <Message error={list.error ?? remove.error} />
      <div class="group">
        {list.loading && !list.data && <p class="group-empty" role="status">Caricamento…</p>}
        {list.data && !list.data.items.length && <p class="group-empty">Nessuna amichevole ancora.</p>}
        <ul class="list">
          {list.data?.items.map(f => {
            const won = f.score[0] > f.score[1];
            return (
              <li key={f.id} class="group-row" style="min-height: 56px">
                <span class={`result-badge ${won ? 'win' : 'loss'}`} aria-label={won ? 'Vittoria' : 'Sconfitta'}>{won ? 'V' : 'S'}</span>
                <div class="grow">
                  <div>{label(f, 'mine')} contro {label(f, 'theirs')}, {f.score[0]} a {f.score[1]}</div>
                  <div class="sub">{dateTime(f.endedAt)}</div>
                </div>
                <Busy busy={remove.busy} class="link" aria-label={`Elimina l’amichevole del ${dateTime(f.endedAt)}`} onClick={() => remove.run(f.id)}>Elimina</Busy>
              </li>
            );
          })}
        </ul>
      </div>
    </Screen>
  );
}
