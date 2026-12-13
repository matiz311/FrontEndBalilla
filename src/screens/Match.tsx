import {useCallback, useEffect, useRef, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {drafts, inviteTokens} from '../lib/drafts';
import {isConflict, isNetwork} from '../lib/errors';
import {tokenLink} from '../lib/fragment';
import {dateTime, remaining, scoreText, statusLabel, teamLabel} from '../lib/format';
import {authed, useResource} from '../lib/hooks';
import {freeSeats, isAuthor, opponents, validScore, type Seat} from '../lib/roster';
import {activeToken, playerId} from '../lib/session';
import type {DeclarationInput, MatchDetail, MatchStatus, Participant} from '../lib/types';
import {signChallenge} from '../lib/webauthn';
import {QrCode} from '../components/QrCode';
import {Busy, Copy, Message, Screen, ShareButton, useAction, useNow, useRefreshOnResume} from '../components/ui';

const WAITING = new Set<MatchStatus>(['invited', 'paired', 'pending']);
const CONTESTABLE = new Set<MatchStatus>(['pending', 'confirmed', 'contested', 'expired']);
// Not started yet: the same request cancels the match for everybody.
const CANCELLABLE = new Set<MatchStatus>(['invited', 'paired']);

const explanation: Partial<Record<MatchStatus, string>> = {
  invited: 'Invita gli altri giocatori: ognuno inquadra il QR del proprio posto.',
  paired: 'Alcuni posti sono occupati. La raccolta dei risultati parte quando tutti hanno accettato.',
  confirmed: 'Le dichiarazioni concordano: il risultato è registrato e l’Elo è aggiornato.',
  contested: 'Le dichiarazioni complete non raggiungono il consenso: l’Elo resta invariato. Puoi creare una nuova partita da Gioca.',
  expired: 'La raccolta si è chiusa con dichiarazioni mancanti. L’Elo resta invariato.',
  cancelled: 'La partita è stata chiusa prima di un risultato valido.',
  voided: 'Il risultato registrato è stato annullato. Storico e classifica sono stati ricalcolati.',
};

export function Match({matchId}: {matchId: string}) {
  const me = useResource(() => authed(t => playerId(t, api.me)), []);
  const detail = useResource(() => authed(t => api.match(t, matchId)), [matchId]);
  const refresh = useCallback(() => { detail.reload(); }, [detail.reload]);
  useRefreshOnResume(refresh);
  const now = useNow();

  // Poll while the match is waiting for other players and the page is visible.
  const m = detail.data;
  // A match being formed (invite tokens in memory) or still waiting for my declaration must not be reloaded by an update.
  const playing = !!m && (m.status === 'invited' || m.status === 'paired' || (m.status === 'pending' && !m.submittedByMe)) && m.expiresAt > now;
  useCritical(playing, 'partita');
  // A declaration draft is useless once the match no longer accepts it (signed, expired, confirmed, contested...).
  useEffect(() => {
    if (m && (m.status !== 'pending' || m.submittedByMe || m.expiresAt <= now)) drafts.clear(m.matchId);
  }, [m?.matchId, m?.status, m?.submittedByMe, m && m.expiresAt <= now]);
  useEffect(() => {
    if (!m || !WAITING.has(m.status)) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) detail.reload(); }, 5000);
    return () => clearInterval(t);
  }, [m?.status, detail.reload]);

  // ADR 0020: a complete match closes 30 minutes after the last change. Opening it and editing the declaration are
  // changes (later also the live score); at most one report per minute. When the deadline passes on screen, the
  // report lets the server close the match at once and the screen shows it.
  const lastActivity = useRef(0);
  const reportActivity = useCallback((force = false) => {
    if (!m || m.status !== 'pending' || m.submittedByMe) return;
    if (!force && Date.now() - lastActivity.current < 60_000) return;
    lastActivity.current = Date.now();
    void authed(t => api.activity(t, m.matchId)).then(() => detail.reload(), () => undefined);
  }, [m?.matchId, m?.status, m?.submittedByMe, detail.reload]);
  useEffect(() => { reportActivity(); }, [m?.matchId, m?.status]);
  const overdue = !!m && m.status === 'pending' && m.expiresAt <= now;
  useEffect(() => { if (overdue) reportActivity(true); }, [overdue]);

  return (
    <Screen title={m ? `${m.format === '1v1' ? 'Singolo' : 'Doppio'} · ${statusLabel[m.status]}` : 'Partita'} back={{name: 'play'}}>
      {!m && detail.loading && <p role="status">Caricamento…</p>}
      {!m && <Message error={detail.error} />}
      {m && (
        <>
          <div class="panel status" aria-live="polite">
            <p class="status-line"><strong>{statusLabel[m.status]}</strong>{m.score && <span class="score"> {scoreText(m.score)}</span>}</p>
            {explanation[m.status] && <p>{explanation[m.status]}</p>}
            {WAITING.has(m.status) && m.expiresAt > now && <p class="hint">{deadlineText(m)} {dateTime(m.expiresAt)} (tra {remaining(m.expiresAt, now)}).</p>}
            {detail.error ? <Message error={detail.error} /> : null}
            <Busy busy={detail.loading} class="secondary" onClick={refresh}>Aggiorna</Busy>
          </div>
          <Roster match={m} me={me.data} />
          {me.data && isAuthor(m.participants, me.data) && (m.status === 'invited' || m.status === 'paired') &&
            <Invites match={m} now={now} />}
          {m.status === 'pending' && me.data && (m.submittedByMe
            ? <p class="panel info" role="status">Dichiarazione inviata e firmata. In attesa delle dichiarazioni degli altri giocatori.</p>
            : m.expiresAt > now ? <Declaration match={m} me={me.data} onChange={refresh} onActivity={reportActivity} /> : null)}
          {(CONTESTABLE.has(m.status) || (CANCELLABLE.has(m.status) && m.expiresAt > now)) && <Contest match={m} onDone={refresh} />}
          <ShareMatch matchId={m.matchId} />
        </>
      )}
    </Screen>
  );
}

function Roster({match, me}: {match: MatchDetail; me: string | null}) {
  const free = freeSeats(match.format, match.participants);
  return (
    <div class="panel teams">
      {(['A', 'B'] as const).map(team => (
        <section key={team} class={`team team-${team}`} aria-label={teamLabel(team)}>
          <h2>{teamLabel(team)}{match.team === team && <span class="badge">la tua</span>}</h2>
          <ul>
            {match.participants.filter(p => p.team === team).map(p => (
              <li key={p.playerId}>{p.alias ?? 'Giocatore'}{p.playerId === me && ' (tu)'}</li>
            ))}
            {free.filter(s => s.team === team).map(s => <li key={s.slot} class="empty">Posto {s.slot + 1} libero</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Invites({match, now}: {match: MatchDetail; now: number}) {
  const free = freeSeats(match.format, match.participants);
  if (!free.length) return null;
  return (
    <div class="panel">
      <h2>Inviti</h2>
      <p class="hint">Ogni QR vale per un solo posto e una sola accettazione.</p>
      {free.map(seat => <SeatInvite key={`${seat.team}${seat.slot}`} matchId={match.matchId} seat={seat} now={now} />)}
    </div>
  );
}

function SeatInvite({matchId, seat, now}: {matchId: string; seat: Seat; now: number}) {
  const [, force] = useState(0);
  const current = inviteTokens.get(matchId, seat.team, seat.slot, now);
  const create = useAction(async () => {
    const r = await authed(t => api.createPairing(t, matchId, seat.team, seat.slot));
    inviteTokens.set(matchId, seat.team, seat.slot, {token: r.pairingToken, expiresAt: r.expiresAt});
    force(x => x + 1);
  });
  const revoke = useAction(async () => {
    if (!current) return;
    await authed(t => api.revokePairing(t, current.token));
    inviteTokens.clear(matchId, seat.team, seat.slot);
    force(x => x + 1);
  });
  const label = `${teamLabel(seat.team)}, posto ${seat.slot + 1}${seat.team === 'A' ? ' (compagno)' : ' (avversario)'}`;
  const link = current && tokenLink('pairing', current.token);
  return (
    <div class="seat">
      <h3>{label}</h3>
      {link ? (
        <>
          <QrCode value={link} label={`QR di invito per ${label}`} />
          <p class="hint">Scade tra {remaining(current!.expiresAt, now)}.</p>
          <div class="row">
            <Copy text={link} label="Copia invito" />
            <Busy busy={revoke.busy} class="secondary" onClick={() => revoke.run()}>Revoca</Busy>
          </div>
          <Message error={revoke.error} />
        </>
      ) : (
        <>
          <Message error={create.error} info={isConflict(create.error) ? 'Un altro giocatore ha già un invito attivo per questo posto: attendi che venga accettato o che scada.' : null} />
          <Busy busy={create.busy} class="primary" onClick={() => create.run()}>Mostra QR di invito</Busy>
        </>
      )}
    </div>
  );
}

type Step = 'form' | 'review';

/** Meaning of expiresAt in each phase (BackendBalilla ADR 0020). */
function deadlineText(m: MatchDetail): string {
  if (m.status === 'invited' || m.status === 'paired') return 'Gli altri giocatori devono entrare entro le';
  return m.submittedByMe ? 'Le altre firme sono attese entro le' : 'Nessun limite per giocare: senza modifiche la partita si chiude alle';
}

function Declaration({match, me, onChange, onActivity}: {match: MatchDetail; me: string; onChange: () => void; onActivity: () => void}) {
  const saved = drafts.get(match.matchId);
  const opp = opponents(match.participants, match.team);
  const [scoreA, setScoreA] = useState(saved ? String(saved.score[0]) : '');
  const [scoreB, setScoreB] = useState(saved ? String(saved.score[1]) : '');
  const [praised, setPraised] = useState(saved?.praisedPlayer ?? '');
  const [praise, setPraise] = useState(saved?.praise ?? '');
  const [ownGoals, setOwnGoals] = useState(saved ? String(saved.ownGoals) : '0');
  const [tableIssue, setTableIssue] = useState(saved?.tableIssue ?? '');
  const [step, setStep] = useState<Step>('form');
  const [info, setInfo] = useState<string | null>(null);
  const locked = !!saved; // the server keeps the first draft: a different content would be refused

  const a = Number(scoreA), b = Number(scoreB), og = Number(ownGoals);
  const valid = scoreA !== '' && scoreB !== '' && validScore(a, b) && opp.some(p => p.playerId === praised) &&
    praise.trim().length > 0 && praise.length <= 500 && Number.isInteger(og) && og >= 0 && og <= 99 && tableIssue.length <= 500;

  const input = (): DeclarationInput => {
    const i: DeclarationInput = {score: [a, b], praisedPlayer: praised, praise: praise.trim(), ownGoals: og};
    if (tableIssue.trim()) i.tableIssue = tableIssue.trim();
    return i;
  };

  const sign = useAction(async () => {
    const value = drafts.get(match.matchId) ?? input();
    drafts.set(match.matchId, value, match.expiresAt);
    setInfo(null);
    try {
      const challenge = await authed(t => api.submit(t, match.matchId, value));
      const assertion = await signChallenge(challenge.challenge);
      const result = await authed(t => api.confirm(t, match.matchId, challenge.challenge, assertion));
      drafts.clear(match.matchId);
      setInfo(result.finalizationStatus === 'retry_required'
        ? 'Dichiarazione salvata. La registrazione del risultato verrà ritentata automaticamente.'
        : 'Dichiarazione inviata.');
      onChange();
    } catch (e) {
      // After a lost answer or a conflict, the match detail says whether the signed declaration is stored.
      if (isNetwork(e) || isConflict(e)) {
        const token = activeToken();
        if (token) {
          try {
            const fresh = await api.match(token, match.matchId);
            if (fresh.submittedByMe) { drafts.clear(match.matchId); onChange(); return; }
          } catch { /* keep the original error */ }
        }
        onChange();
      }
      throw e;
    }
  });

  const aliasOf = (p: Participant) => p.alias ?? 'Giocatore';
  const praisedAlias = opp.find(p => p.playerId === praised);

  if (step === 'review') {
    return (
      <div class="panel">
        <h2>Riepilogo da firmare</h2>
        <dl class="facts">
          <dt>Risultato</dt><dd>Squadra A {a} – {b} Squadra B</dd>
          <dt>Giocata avversaria</dt><dd>{praisedAlias ? aliasOf(praisedAlias) : '—'}: «{praise.trim()}»</dd>
          <dt>Miei autogol</dt><dd>{og}</dd>
          <dt>Problema del campo</dt><dd>{tableIssue.trim() || 'Nessuno'}</dd>
        </dl>
        <p class="hint">Firmi con la passkey questa dichiarazione per la partita {match.format}. Dopo l'invio non è modificabile.</p>
        <Message error={sign.error} info={info} />
        <Busy busy={sign.busy} class="primary" onClick={() => sign.run()}>Firma e invia</Busy>
        {!locked && <button type="button" class="secondary" disabled={sign.busy} onClick={() => setStep('form')}>Modifica</button>}
      </div>
    );
  }

  return (
    <form class="panel" onSubmit={e => { e.preventDefault(); if (valid) setStep('review'); }}>
      <h2>Dichiara il risultato</h2>
      <p class="hint">Gioca in {teamLabel(match.team)}. Indica i gol nell'ordine Squadra A – Squadra B.</p>
      <fieldset class="score-input" disabled={locked}>
        <legend>Risultato</legend>
        <label for="score-a">Squadra A</label>
        <input id="score-a" type="number" inputMode="numeric" min={0} max={99} required value={scoreA} onInput={e => { setScoreA(e.currentTarget.value); onActivity(); }} />
        <label for="score-b">Squadra B</label>
        <input id="score-b" type="number" inputMode="numeric" min={0} max={99} required value={scoreB} onInput={e => { setScoreB(e.currentTarget.value); onActivity(); }} />
      </fieldset>
      {scoreA !== '' && scoreB !== '' && !validScore(a, b) && <p class="error" role="alert">Due numeri interi diversi tra 0 e 99.</p>}
      <fieldset disabled={locked}>
        <legend>Una buona giocata dell'avversario</legend>
        {opp.map(p => (
          <label key={p.playerId} class="check">
            <input type="radio" name="praised" value={p.playerId} checked={praised === p.playerId} onChange={() => setPraised(p.playerId)} required />
            {aliasOf(p)}
          </label>
        ))}
        <label for="praise">Descrivi la giocata</label>
        <textarea id="praise" maxLength={500} required value={praise} onInput={e => setPraise(e.currentTarget.value)} />
      </fieldset>
      <fieldset disabled={locked}>
        <legend>Altro</legend>
        <label for="own-goals">I miei autogol</label>
        <input id="own-goals" type="number" inputMode="numeric" min={0} max={99} required value={ownGoals} onInput={e => setOwnGoals(e.currentTarget.value)} />
        <label for="issue">Problema del campo (facoltativo)</label>
        <textarea id="issue" maxLength={500} value={tableIssue} onInput={e => setTableIssue(e.currentTarget.value)} />
      </fieldset>
      {locked && <p class="hint">La bozza è già registrata sul server: puoi solo completare la firma.</p>}
      <Message error={sign.error} />
      <button type="submit" class="primary" disabled={!valid}>Continua al riepilogo</button>
    </form>
  );
}

function Contest({match, onDone}: {match: MatchDetail; onDone: () => void}) {
  const [confirming, setConfirming] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const action = useAction(async () => {
    try {
      const r = await authed(t => api.contest(t, match.matchId));
      setInfo(r.effect === 'cancelled' || r.status === 'cancelled' ? 'Partita annullata.'
        : r.effect === 'voided' || r.status === 'voided' ? 'Risultato annullato.' : 'Contestazione registrata.');
      setConfirming(false);
    } finally {
      onDone();
    }
  });
  const unstarted = CANCELLABLE.has(match.status);
  const effect = unstarted ? 'La partita e i suoi inviti verranno annullati per tutti. Potrai crearne una nuova.'
    : match.status === 'pending' ? 'La partita verrà annullata per tutti.'
    : match.status === 'confirmed' ? 'Il risultato verrà annullato e l’Elo ricalcolato.'
    : 'La contestazione viene registrata senza cambiare l’esito.';
  return (
    <div class="panel">
      <h2>{unstarted ? 'Annulla la partita' : 'Contesta'}</h2>
      <Message error={action.error} info={info} />
      {confirming ? (
        <div role="alertdialog" aria-labelledby="contest-q">
          <p id="contest-q"><strong>{unstarted ? 'Confermi l’annullamento?' : 'Confermi la contestazione?'}</strong> {effect}</p>
          <div class="row">
            <Busy busy={action.busy} class="danger" onClick={() => action.run()}>{unstarted ? 'Annulla la partita' : 'Conferma contestazione'}</Busy>
            <button type="button" class="secondary" onClick={() => setConfirming(false)}>Indietro</button>
          </div>
        </div>
      ) : <button type="button" class="secondary" onClick={() => setConfirming(true)}>{unstarted ? 'Annulla questa partita' : 'Contesta questa partita'}</button>}
    </div>
  );
}

function ShareMatch({matchId}: {matchId: string}) {
  const [link, setLink] = useState<string | null>(null);
  const create = useAction(async () => {
    const r = await authed(t => api.createShare(t, 'match', matchId));
    setLink(tokenLink('share', r.shareToken));
  });
  return (
    <div class="panel">
      <h2>Condividi in sola lettura</h2>
      <Message error={create.error} />
      {link ? <div class="row"><ShareButton url={link} title="Partita di calcio balilla" /><Copy text={link} label="Copia link" /></div>
        : <Busy busy={create.busy} class="secondary" onClick={() => create.run()}>Crea link della partita</Busy>}
    </div>
  );
}
