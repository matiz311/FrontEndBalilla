import {social} from '../lib/social';
import {DirectInvites} from '../components/Social';
import {native, phoneIdentity} from '../lib/platform';
import {useCallback, useEffect, useRef, useState} from 'preact/hooks';
import {Fragment} from 'preact';
import {api, ApiError} from '../lib/api';
import {useCritical} from '../lib/critical';
import {drafts, inviteTokens} from '../lib/drafts';
import {isConflict, isNetwork} from '../lib/errors';
import {TABLE, tokenLink} from '../lib/fragment';
import {dateTime, remaining, scoreText, statusLabel, teamLabel} from '../lib/format';
import {authed} from '../lib/hooks';
import {invalidateMatches} from '../lib/views';
import {beforeInvite, needsRenewal} from '../lib/match-traffic';
import {useMatchSync} from '../lib/match-sync';
import {openDisputes, ownGoalsOf} from '../lib/p2p/board';
import {commentsUnsaved, markSent, recordComments} from '../lib/comments-log';
import {liveSessions, type LiveSession} from '../lib/p2p/session';
import {freeSeats, isAuthor, opponents, validScore, type Seat} from '../lib/roster';
import {useStore} from '../lib/store';
import {activeToken, session} from '../lib/session';
import type {DeclarationInput, MatchDetail, MatchStatus, Participant} from '../lib/types';
import {signChallenge} from '../lib/webauthn';
import {LiveScoreboard, useLiveSession} from '../components/LiveScore';
import {SoloScoreboard, writeSolo} from '../components/SoloScore';
import {QrCode} from '../components/QrCode';
import {Busy, Copy, Message, Screen, ShareButton, useAction, useNow} from '../components/ui';

const WAITING = new Set<MatchStatus>(['invited', 'paired', 'pending']);
const CONTESTABLE = new Set<MatchStatus>(['pending', 'confirmed', 'contested', 'expired']);
// Not started yet: the same request cancels the match for everybody.
const CANCELLABLE = new Set<MatchStatus>(['invited', 'paired']);

const explanation: Partial<Record<MatchStatus, string>> = {
  invited: 'Invita gli altri giocatori. Il segnapunti si collega da solo quando tutti sono entrati.',
  paired: 'Alcuni posti sono occupati. La raccolta dei risultati parte quando tutti hanno accettato.',
  confirmed: 'Le dichiarazioni concordano: il risultato è registrato e l’Elo è aggiornato.',
  contested: 'Le dichiarazioni complete non raggiungono il consenso: l’Elo resta invariato. Puoi creare una nuova partita da Gioca.',
  expired: 'La raccolta si è chiusa con dichiarazioni mancanti. L’Elo resta invariato.',
  cancelled: 'La partita è stata chiusa prima di un risultato valido.',
  voided: 'Il risultato registrato è stato annullato. Storico e classifica sono stati ricalcolati.',
};

export function Match({matchId}: {matchId: string}) {
  // The account id in the authenticated session is the same opaque player id
  // returned by /me. The server still authorizes each operation independently.
  const me = useStore(session)?.accountId ?? null;
  // Server state (roster, signatures, outcome) kept up to date by lib/match-sync.ts; the live score travels directly
  // between the phones (lib/p2p, ADR 0006), which also tell each other when to read the server again.
  const [linked, setLinked] = useState(false);
  const detail = useMatchSync(matchId, linked);
  const refresh = detail.refresh;
  const now = useNow();

  const m = detail.data;
  const live = useLiveSession(m, me);
  const direct = !!live && m?.status === 'pending' && live.connected && !live.board.locked &&
    (live.role === 'guest' || live.snapshot().peers.length === m.participants.length - 1);
  useEffect(() => { setLinked(direct); }, [direct]);
  // A member may have signed while the radio was down. Check once after
  // reconnection even when the outage was shorter than the fallback interval.
  const lost = useRef(false);
  useEffect(() => {
    if (linked && !direct && m?.status === 'pending' && !live?.board.locked) lost.current = true;
    if (direct && lost.current) { lost.current = false; refresh(); }
  }, [direct, linked, m?.status, refresh]);
  useEffect(() => live?.onHint(refresh), [live, refresh]);
  // A closed match no longer needs its links: a short delay lets the last hint reach the other phones.
  useEffect(() => {
    if (!m || m.status === 'pending' || !liveSessions.get(m.matchId)) return;
    const t = setTimeout(() => liveSessions.end(m.matchId), 3000);
    return () => clearTimeout(t);
  }, [m?.matchId, m?.status]);
  // A match being formed (invite tokens in memory) or still waiting for my declaration must not be reloaded by an update.
  const playing = !!m && (m.status === 'invited' || m.status === 'paired' || (m.status === 'pending' && !m.submittedByMe)) && m.expiresAt > now;
  useCritical(playing, 'partita');
  // A declaration draft is useless once the match no longer accepts it (signed, expired, confirmed, contested...).
  useEffect(() => {
    if (m && (m.status !== 'pending' || m.submittedByMe || m.expiresAt <= now)) { drafts.clear(m.matchId); writeSolo(`match-${m.matchId}`, null); }
  }, [m?.matchId, m?.status, m?.submittedByMe, m && m.expiresAt <= now]);

  // The server already starts a 30-minute window when the roster fills.
  // Normal goals stay local. Near expiry the hub also sees guest goals.
  const lastActivity = useRef(0);
  const reportActivity = useCallback((expired = false) => {
    const at = Date.now();
    if (!m || m.status !== 'pending' || m.submittedByMe || !navigator.onLine) return;
    if (!expired && !needsRenewal(m, at, lastActivity.current, !!live?.board.locked)) return;
    lastActivity.current = at;
    void authed(t => api.activity(t, m.matchId)).then(r => {
      if (r.status !== 'pending' || r.expiresAt <= at) { refresh(); return; }
      detail.renew(m, r.expiresAt);
      if (live?.connected && r.expiresAt !== m.expiresAt) live.hint();
    }, () => { if (!expired) refresh(); });
  }, [m, live, refresh, detail.renew]);
  const seq = live?.board.seq ?? 0;
  const previous = useRef(seq);
  useEffect(() => {
    if (live?.role === 'hub' && seq > previous.current) reportActivity();
    previous.current = seq;
  }, [seq, live, reportActivity]);
  const overdue = !!m && m.status === 'pending' && m.expiresAt <= now;
  useEffect(() => { if (overdue) reportActivity(true); }, [overdue, detail.online]);

  // Three moments, one screen each (owner, 20/12/2026): the field while playing, then the closing, then the declaration
  // one step at a time. Everything else sits under the field, under «Altre azioni», for when something goes wrong.
  const [declOpen, setDeclOpen] = useState(false);
  const inLive = !!live && m?.status === 'pending';
  const declarable = !!m && !!me && m.status === 'pending' && !m.submittedByMe && m.expiresAt > now;
  // Friends' match (BackendBalilla ADR 0027): the creator scores on this phone alone and signs first; the friends find the
  // signed score here and confirm it with their own signature.
  const friends = m?.kind === 'friends';
  const creator = !!m && !!me && isAuthor(m.participants, me);
  const [preset, setPreset] = useState<[number, number] | null>(null);
  const wizard = declarable && (friends
    ? declOpen || !!drafts.get(m!.matchId) || (!creator && !!m!.proposal)
    : !live || declOpen || !!drafts.get(m!.matchId));
  const solo = friends && creator && declarable && !wizard;
  // When the match starts the field comes into view, wherever the page was (the invite QR is further down).
  useEffect(() => { if (inLive) window.scrollTo(0, 0); }, [inLive]);
  const openDeclaration = useCallback(() => {
    setDeclOpen(true);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>('#dichiara h2')?.focus({preventScroll: true});
    });
  }, []);
  const closeNow = () => { live?.lock(); live?.hint(); openDeclaration(); };
  const backToField = () => { setDeclOpen(false); requestAnimationFrame(() => window.scrollTo(0, 0)); };

  const declaration = m && me && wizard
    ? <div id="dichiara"><Declaration key={m.matchId} match={m} me={me} live={live} preset={preset} onChange={refresh} onActivity={reportActivity}
        onBack={live || (friends && creator) ? backToField : undefined} /></div>
    : null;

  return (
    <Screen title={m ? (m.format === '1v1' ? 'Singolo' : 'Doppio') : 'Partita'} back={{name: 'play'}}>
      {!m && detail.loading && <p role="status">Caricamento…</p>}
      {!m && <Message error={detail.error} />}
      {/* The declaration of a live match is a screen of its own: nothing else to scroll through. */}
      {m && live && wizard && declaration}
      {m && !(live && wizard) && (
        <>
          {inLive && <LiveScoreboard match={m} session={live!} onClosed={openDeclaration} />}
          {solo && <SoloScoreboard id={`match-${m.matchId}`} mine={m.team} names={teamNames(m, me)} closeLabel="Chiudi e firma il risultato"
            onTap={() => reportActivity()} onClose={score => { setPreset(score); openDeclaration(); }} />}
          {friends && WAITING.has(m.status) && <FriendsNote match={m} creator={creator} onDeclare={openDeclaration} declaring={wizard} />}
          {declaration}
          {(inLive || solo) && <h2 class="more-title">Altre azioni</h2>}
          <div class="panel status" aria-live="polite">
            <p class="status-line"><strong>{statusLabel[m.status]}</strong>{m.score && <span class="score"> {scoreText(m.score)}</span>}</p>
            {explanation[m.status] && <p>{explanation[m.status]}</p>}
            {WAITING.has(m.status) && m.expiresAt > now && <p class="hint">{deadlineText(m)} {dateTime(m.expiresAt)} (tra {remaining(m.expiresAt, now)}).</p>}
            {/* Background read failures only slow the sync down (indicator below): no alert for them. */}
            {detail.error && !transient(detail.error) ? <Message error={detail.error} /> : null}
            {WAITING.has(m.status) && !live && <p class={`hint sync sync-${detail.state}`}>{detail.state === 'offline'
              ? 'Sei offline: la partita si riallinea al ritorno della rete.'
              : 'La partita si aggiorna da sola su tutti i telefoni.'}</p>}
            {inLive && declarable && !live!.board.locked &&
              <CloseNow disabled={live!.snapshot().pending || openDisputes(live!.board).length > 0} onClose={closeNow} />}
            {/* With the scoreboard on screen the match follows by itself: the manual refresh stays, as a quiet link. */}
            <Busy busy={detail.loading} class={inLive ? 'link' : 'secondary'} onClick={() => void detail.refreshNow()}>Aggiorna</Busy>
          </div>
          {/* The scoreboard already shows both teams with their players: the roster is for forming the match and after it. */}
          {!inLive && <Roster match={m} me={me} />}
          {me && isAuthor(m.participants, me) && (m.status === 'invited' || m.status === 'paired') &&
            <Invites key={m.matchId} match={m} now={now} onChanged={refresh} />}
          {m.status === 'pending' && me && m.submittedByMe &&
            <div class="panel info" role="status">
              <p style="margin: 0">Dichiarazione inviata e firmata. In attesa delle dichiarazioni degli altri giocatori.</p>
              {commentsUnsaved(m.matchId) && <p class="hint" style="margin: 0.5rem 0 0">Memoria del telefono piena: i commenti che restano sul telefono non sono stati salvati.</p>}
            </div>}
          {(CONTESTABLE.has(m.status) || (CANCELLABLE.has(m.status) && m.expiresAt > now)) &&
            <Contest match={m} live={live} onDone={() => { live?.hint(); refresh(); }} />}
          <ShareMatch matchId={m.matchId} />
        </>
      )}
    </Screen>
  );
}

/** Closing before the table says who won (an agreed stop): two taps, because it stops the scoreboard for everybody. */
function CloseNow({disabled, onClose}: {disabled: boolean; onClose: () => void}) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" class="secondary" disabled={disabled} onClick={() => setAsking(true)}>Chiudi la partita ora</button>;
  return (
    <div class="confirm" role="group" aria-label="Chiudi la partita">
      <p class="hint">Il segnapunti si ferma per tutti, poi ognuno dichiara e firma.</p>
      <div class="goal-row">
        <button type="button" class="secondary" onClick={() => setAsking(false)}>No, continua</button>
        <button type="button" class="primary" onClick={onClose}>Sì, chiudi e dichiara</button>
      </div>
    </div>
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

function Invites({match, now, onChanged}: {match: MatchDetail; now: number; onChanged: () => void}) {
  const free = freeSeats(match.format, match.participants);
  const reserved = useStore(social).invites.filter(i => i.direction === 'sent' && i.matchId === match.matchId && i.expiresAt > now &&
    free.some(s => s.team === i.team && s.slot === i.slot));
  const [group, setGroup] = useState<string[] | null>(null);
  const individual = free.some(s => inviteTokens.get(match.matchId, s.team, s.slot, now));
  const table = useAction(async () => {
    const seats = [];
    for (const {team, slot} of free) {
      const r = await authed(t => api.createPairing(t, match.matchId, team, slot));
      beforeInvite.set(null);
      inviteTokens.set(match.matchId, team, slot, {token: r.pairingToken, expiresAt: r.expiresAt});
      seats.push(r.pairingToken);
    }
    setGroup(seats);
  });
  const revoke = useAction(async () => {
    for (const {team, slot} of free) {
      const current = inviteTokens.get(match.matchId, team, slot);
      if (!current || !group?.includes(current.token)) continue;
      try { await authed(t => api.revokePairing(t, current.token)); }
      catch (e) { if (!(e instanceof ApiError && e.status === 404)) throw e; }
      inviteTokens.clear(match.matchId, team, slot);
    }
    setGroup(null);
  });
  if (!free.length) return null;
  if (group && individual) {
    const code = TABLE + group.join(',');
    return <div class="panel">
      <h2>Un QR per tutto il tavolo</h2>
      <p class="hint">Da Gioca, ognuno inquadra questo codice e sceglie il proprio posto. Puoi anche inviare il codice da incollare nell’app.</p>
      <QrCode value={code} label="QR unico del tavolo" />
      <div class="row"><Copy text={code} label="Copia codice tavolo" />
        <Busy busy={revoke.busy} class="secondary" onClick={() => revoke.run()}>Revoca posti liberi</Busy></div>
      <Message error={revoke.error} />
    </div>;
  }
  return (
    <div class="panel">
      <h2>Inviti</h2>
      {(!individual || reserved.length>0) && <DirectInvites match={match} free={free} now={now} onSeated={onChanged}/>}
      {match.format === '2v2' && !reserved.length && free.length > 1 && (!individual || table.busy) && <>
        <Busy busy={table.busy} class="primary" onClick={() => table.run()}>Mostra QR unico del tavolo</Busy>
        <p class="hint">Chi lo inquadra può scegliere qualsiasi posto libero. Per assegnare i posti usa gli inviti singoli.</p>
      </>}
      <Message error={table.error} />
      {!table.busy && free.filter(s => !reserved.some(i => i.team === s.team && i.slot === s.slot)).map(seat => <SeatInvite key={`${seat.team}${seat.slot}`} matchId={match.matchId} seat={seat} now={now} />)}
    </div>
  );
}

function SeatInvite({matchId, seat, now}: {matchId: string; seat: Seat; now: number}) {
  const [, force] = useState(0);
  const current = inviteTokens.get(matchId, seat.team, seat.slot, now);
  const create = useAction(async () => {
    const r = await authed(t => api.createPairing(t, matchId, seat.team, seat.slot));
    beforeInvite.set(null);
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
            <ShareButton url={link} title="Invito a Balilla" />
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

type Step = 'score' | 'ownGoals' | 'issue' | 'comments' | 'review';

const transient = (e: unknown) => isNetwork(e) || (e instanceof ApiError && (e.status === 429 || e.status === 503));

/** Meaning of expiresAt in each phase (BackendBalilla ADR 0020). */
function deadlineText(m: MatchDetail): string {
  if (m.status === 'invited' || m.status === 'paired') return 'Gli altri giocatori devono entrare entro le';
  return m.submittedByMe ? 'Le altre firme sono attese entro le' : 'Se nessuno gioca o firma, si chiude alle';
}

function Declaration({match, me, live, preset, onChange, onActivity, onBack}: {match: MatchDetail; me: string; live: LiveSession | null; preset?: [number, number] | null; onChange: () => void; onActivity: () => void; onBack?: () => void}) {
  const saved = drafts.get(match.matchId);
  // A friend confirms the score signed by the creator in one step (ADR 0027 of BackendBalilla); «Cambia» goes back to it.
  const toConfirm = !saved && match.kind === 'friends' && !isAuthor(match.participants, me) ? match.proposal ?? null : null;
  const opp = opponents(match.participants, match.team);
  // With the shared scoreboard the result and my own goals are proposed from the match; the player can still edit
  // them, and from then on the proposal stops following the scoreboard. The signed declaration is what counts.
  const board = live?.board;
  const proposed: [number, number] | null = toConfirm?.score ?? preset ?? (board && (board.seq > 0 || live!.connected) ? [board.a, board.b] : null);
  const myOwnGoals = board ? ownGoalsOf(board, me) : 0;
  const [scoreA, setScoreA] = useState(saved ? String(saved.score[0]) : proposed ? String(proposed[0]) : '');
  const [scoreB, setScoreB] = useState(saved ? String(saved.score[1]) : proposed ? String(proposed[1]) : '');
  const [scoreEdited, setScoreEdited] = useState(false);
  const [ownGoalsEdited, setOwnGoalsEdited] = useState(false);
  // One optional comment per other player, in order: the teammate first, then the opponents (owner, 19/12/2026).
  const others = [...match.participants.filter(p => p.team === match.team && p.playerId !== me), ...opp];
  const [comments, setComments] = useState<Record<string, string>>(() => saved ? {[saved.praisedPlayer]: saved.praise === NO_COMMENT ? '' : saved.praise} : {});
  const [commentAt, setCommentAt] = useState(0);
  const stepRef = useRef<HTMLHeadingElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [ownGoals, setOwnGoals] = useState(saved ? String(saved.ownGoals) : String(myOwnGoals));
  const [tableIssue, setTableIssue] = useState(saved?.tableIssue ?? '');
  const locked0 = !!saved;
  const [step, setStep] = useState<Step>(locked0 || toConfirm ? 'review' : 'score');
  // Every step brings its title into view and focus: the player never looks for the next box on the page.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    topRef.current?.scrollIntoView({block: 'start'}); stepRef.current?.focus({preventScroll: true});
  }, [step, commentAt]);
  const [info, setInfo] = useState<string | null>(null);
  const awaitingGoal = (live?.snapshot().pending ?? false) || (live ? openDisputes(live.board).length > 0 : false);
  const locked = !!saved; // the server keeps the first draft: a different content would be refused
  // The summary being reviewed never changes under the player: a goal scored meanwhile is picked up back in the form.
  useEffect(() => {
    if (locked || scoreEdited || !proposed || step === 'review') return;
    setScoreA(String(proposed[0])); setScoreB(String(proposed[1]));
  }, [proposed?.[0], proposed?.[1], step]);
  useEffect(() => { if (!locked && !ownGoalsEdited && step !== 'review') setOwnGoals(String(myOwnGoals)); }, [myOwnGoals, step]);

  const a = Number(scoreA), b = Number(scoreB), og = Number(ownGoals);
  // Today the server keeps one comment, on an opponent, and requires it (contract /v1): the first opponent with a comment
  // is sent, or «Nessun commento.» when none was written. The others stay on this phone (docs/adr/0009-commenti-giocatori.md).
  const sentTo = opp.find(p => comments[p.playerId]?.trim()) ?? opp[0];
  const praised = sentTo?.playerId ?? '';
  const praise = (sentTo && comments[sentTo.playerId]?.trim()) || NO_COMMENT;

  const input = (): DeclarationInput => {
    const i: DeclarationInput = {score: [a, b], praisedPlayer: praised, praise: praise.slice(0, 500), ownGoals: og};
    if (tableIssue.trim()) i.tableIssue = tableIssue.trim();
    return i;
  };

  const device = useStore(session)?.device;
  const sign = useAction(async () => {
    if (live?.snapshot().pending) { setInfo('Attendi la conferma del tocco o verifica manualmente il risultato.'); return; }
    if (live && openDisputes(live.board).length) { setInfo('C’è un gol contestato: prima deve decidere chi l’ha segnato.'); return; }
    const value = drafts.get(match.matchId) ?? input();
    drafts.set(match.matchId, value, match.expiresAt);
    // Saved as unsent first: the comment counts as sent only once the signed declaration is confirmed.
    let stored = false;
    try {
      stored = recordComments(match.matchId, others.map(p => ({playerId: p.playerId, alias: p.alias ?? 'Giocatore', text: comments[p.playerId]?.trim() ?? '', sent: false})));
    } catch { /* the local record never stops a signature */ }
    // The signature goes on anyway: only the comments kept on this phone are lost, and the player is told.
    const unsaved = stored ? null : 'Memoria del telefono piena: i commenti che restano sul telefono non sono stati salvati. La firma prosegue.';
    setInfo(unsaved);
    try {
      const challenge = await authed(t => api.submit(t, match.matchId, value));
      const assertion = native && device
        ? await (await phoneIdentity()).sign(device, 'match', {challenge: challenge.challenge})
        : await signChallenge(challenge.challenge);
      const result = await authed(t => api.confirm(t, match.matchId, challenge.challenge, assertion));
      invalidateMatches(true);
      if (stored) markSent(match.matchId, value.praisedPlayer);
      drafts.clear(match.matchId);
      // The first signature freezes the scoreboard on every phone; the others read the server once.
      live?.lock(); live?.hint();
      const sent = result.finalizationStatus === 'retry_required'
        ? 'Dichiarazione salvata. La registrazione del risultato verrà ritentata automaticamente.'
        : 'Dichiarazione inviata.';
      setInfo(unsaved ? `${sent} ${unsaved}` : sent);
      onChange();
    } catch (e) {
      // After a lost answer or a conflict, the match detail says whether the signed declaration is stored.
      if (isNetwork(e) || isConflict(e)) {
        const token = activeToken();
        if (token) {
          try {
            const fresh = await api.match(token, match.matchId);
            if (fresh.submittedByMe) { if (stored) markSent(match.matchId, value.praisedPlayer); drafts.clear(match.matchId); live?.lock(); live?.hint(); onChange(); return; }
          } catch { /* keep the original error */ }
        }
        onChange();
      }
      throw e;
    }
  });

  const aliasOf = (p: Participant) => p.alias ?? 'Giocatore';
  const scoreOk = scoreA !== '' && scoreB !== '' && validScore(a, b);
  const ownOk = ownGoals !== '' && Number.isInteger(og) && og >= 0 && og <= 99;
  // A poll, one question per screen: what is required first, then what is optional, then the signature.
  const order: Step[] = ['score', 'ownGoals', 'issue', ...(others.length ? ['comments' as const] : []), 'review'];
  const total = 3 + others.length + 1;
  const at = step === 'score' ? 1 : step === 'ownGoals' ? 2 : step === 'issue' ? 3 : step === 'comments' ? 4 + commentAt : total;
  const go = (to: Step, comment = 0) => { setCommentAt(comment); setStep(to); };
  const after = (from: Step) => order[order.indexOf(from) + 1]!;
  const before = (from: Step) => {
    const prev = order[order.indexOf(from) - 1];
    if (prev === 'comments') go('comments', others.length - 1); else if (prev) go(prev);
  };

  let body;
  if (step === 'score') {
    body = (
      <form onSubmit={e => { e.preventDefault(); if (scoreOk && !awaitingGoal) go('ownGoals'); }}>
        <h3 ref={stepRef} tabIndex={-1}>Risultato finale</h3>
        <p class="hint">{proposed && !scoreEdited ? 'Dal segnapunti. Se è giusto, vai avanti.' : `Giochi in ${teamLabel(match.team)}.`}</p>
        {proposed && proposed[0] === proposed[1] && !scoreEdited && <p class="hint">Il segnapunti è in parità: la partita non può finire pari.</p>}
        <fieldset class="score-input">
          <legend class="sr-only">Risultato</legend>
          <label for="score-a" class="team-a-text">Squadra A</label>
          <input id="score-a" type="number" inputMode="numeric" min={0} max={99} required value={scoreA} onInput={e => { setScoreA(e.currentTarget.value); setScoreEdited(true); onActivity(); }} />
          <label for="score-b" class="team-b-text">Squadra B</label>
          <input id="score-b" type="number" inputMode="numeric" min={0} max={99} required value={scoreB} onInput={e => { setScoreB(e.currentTarget.value); setScoreEdited(true); onActivity(); }} />
        </fieldset>
        {scoreA !== '' && scoreB !== '' && !validScore(a, b) && (scoreEdited || !proposed || a !== b) &&
          <p class="error" role="alert">Due numeri interi diversi tra 0 e 99.</p>}
        {awaitingGoal && <p class="hint" role="status">Prima si decide l’ultimo gol in sospeso o contestato, sul segnapunti.</p>}
        <div class="wizard-actions">
          <button type="submit" class="primary" disabled={!scoreOk || awaitingGoal}>Avanti</button>
          {onBack && <button type="button" class="link" onClick={onBack}>Torna al segnapunti</button>}
        </div>
      </form>
    );
  } else if (step === 'ownGoals') {
    const set = (n: number) => { setOwnGoals(String(Math.max(0, Math.min(99, n)))); setOwnGoalsEdited(true); };
    body = (
      <form onSubmit={e => { e.preventDefault(); if (ownOk) go('issue'); }}>
        <h3 ref={stepRef} tabIndex={-1}>Quanti autogol hai fatto?</h3>
        <p class="hint">{board ? 'Contati dal segnapunti.' : 'Solo i tuoi.'}</p>
        <div class="stepper">
          <button type="button" class="secondary" aria-label="Un autogol in meno" disabled={!ownOk || og <= 0} onClick={() => set(og - 1)}>−</button>
          <label for="own-goals" class="sr-only">I miei autogol</label>
          <input id="own-goals" type="number" inputMode="numeric" min={0} max={99} required value={ownGoals} onInput={e => { setOwnGoals(e.currentTarget.value); setOwnGoalsEdited(true); }} />
          <button type="button" class="secondary" aria-label="Un autogol in più" disabled={!ownOk || og >= 99} onClick={() => set(og + 1)}>+</button>
        </div>
        <div class="wizard-actions">
          <button type="submit" class="primary" disabled={!ownOk}>Avanti</button>
          <button type="button" class="link" onClick={() => before('ownGoals')}>Indietro</button>
        </div>
      </form>
    );
  } else if (step === 'issue') {
    body = (
      <form onSubmit={e => { e.preventDefault(); if (tableIssue.length <= 500) go(after('issue')); }}>
        <h3 ref={stepRef} tabIndex={-1}>Problemi con il campo?</h3>
        <p class="hint">Facoltativo: una stecca rotta, la pallina che si incastra.</p>
        <label for="issue" class="sr-only">Problema del campo (facoltativo)</label>
        <textarea id="issue" maxLength={500} value={tableIssue} onInput={e => setTableIssue(e.currentTarget.value)} />
        <div class="wizard-actions">
          <button type="submit" class="primary">{tableIssue.trim() ? 'Avanti' : 'Nessun problema'}</button>
          <button type="button" class="link" onClick={() => before('issue')}>Indietro</button>
        </div>
      </form>
    );
  } else if (step === 'comments') {
    const p = others[commentAt]!;
    const teammate = p.team === match.team;
    const text = comments[p.playerId] ?? '';
    const last = commentAt + 1 >= others.length;
    const next = () => { if (!last) go('comments', commentAt + 1); else go('review'); };
    body = (
      <form onSubmit={e => { e.preventDefault(); next(); }}>
        <h3 ref={stepRef} tabIndex={-1}>Un commento su {aliasOf(p)}</h3>
        <p class="hint">{teammate ? 'Il tuo compagno di squadra.' : `Avversario, ${teamLabel(p.team)}.`} Facoltativo.</p>
        <div class="quick" role="group" aria-label="Commenti pronti">
          {QUICK.map(q => (
            <button key={q.text} type="button" class={`chip-${q.tone}`} aria-pressed={text === q.text}
              onClick={() => setComments({...comments, [p.playerId]: text === q.text ? '' : q.text})}>{q.text}</button>
          ))}
        </div>
        <label for="comment">Oppure scrivi tu</label>
        <textarea id="comment" maxLength={500} value={text} onInput={e => setComments({...comments, [p.playerId]: e.currentTarget.value})} />
        <div class="wizard-actions">
          <button type="submit" class="primary">{text.trim() ? (last ? 'Vai al riepilogo' : 'Avanti') : (last ? 'Salta e vai al riepilogo' : 'Salta')}</button>
          <button type="button" class="link" onClick={() => commentAt ? go('comments', commentAt - 1) : before('comments')}>Indietro</button>
        </div>
      </form>
    );
  } else {
    body = (
      <div>
        <h3 ref={stepRef} tabIndex={-1}>{toConfirm ? 'Confermi il risultato?' : 'Riepilogo da firmare'}</h3>
        {toConfirm && <p class="notice" role="status">
          <strong>{toConfirm.alias ?? 'Chi ha creato la partita'}</strong> ha firmato {toConfirm.score[0]} – {toConfirm.score[1]}.
          Se è giusto, conferma con la tua firma. Se non lo è, cambia il risultato: senza l’accordo di tutti l’Elo non cambia.</p>}
        <dl class="facts">
          <dt>Risultato</dt><dd class="review-score"><span class="team-a-text">A</span> <strong class="num">{a} – {b}</strong> <span class="team-b-text">B</span></dd>
          <dt>Miei autogol</dt><dd>{og}</dd>
          <dt>Problema del campo</dt><dd>{tableIssue.trim() || 'Nessuno'}</dd>
          {others.map(p => (
            <Fragment key={p.playerId}>
              <dt>{aliasOf(p)}</dt>
              <dd>{comments[p.playerId]?.trim() ? `«${comments[p.playerId]!.trim()}»` : p.playerId === praised ? `«${NO_COMMENT}»` : 'Nessun commento'}
                {p.playerId === praised ? ' (inviato con la firma)' : comments[p.playerId]?.trim() ? ' (resta su questo telefono)' : ''}</dd>
            </Fragment>
          ))}
        </dl>
        <p class="hint">{native && device ? 'Il telefono firma' : 'Firmi con la passkey'}. Dopo l'invio non si modifica.</p>
        {locked && <p class="hint">La bozza è già registrata sul server: resta solo la firma.</p>}
        <Message error={sign.error} info={info} />
        {awaitingGoal && <p class="hint" role="status">Prima di firmare: attendi la conferma dell’ultimo tocco e la decisione sui gol contestati.</p>}
        <div class="wizard-actions">
          <Busy busy={sign.busy} disabled={awaitingGoal} class="primary" onClick={() => sign.run()}>{native && device ? 'Conferma risultato' : 'Firma e invia'}</Busy>
          {!locked && <button type="button" class="link" disabled={sign.busy} onClick={() => before('review')}>{toConfirm ? 'Cambia il risultato' : 'Indietro'}</button>}
          {locked && onBack && <button type="button" class="link" onClick={onBack}>Torna al segnapunti</button>}
        </div>
      </div>
    );
  }

  return (
    <div class="panel wizard" ref={topRef}>
      <h2 tabIndex={-1}>Dichiara il risultato</h2>
      <div class="progress" role="progressbar" aria-label="Avanzamento" aria-valuemin={1} aria-valuemax={total} aria-valuenow={at} aria-valuetext={`Passo ${at} di ${total}`}>
        {Array.from({length: total}, (_, i) => <span key={i} class={i < at ? 'done' : ''} />)}
      </div>
      <p class="hint step-count">Passo {at} di {total}</p>
      {body}
    </div>
  );
}

const NO_COMMENT = 'Nessun commento.';
/** Ready-made comments next to every box: one positive, one neutral, one negative. */
const QUICK = [
  {tone: 'up', text: 'Gran partita, complimenti!'},
  {tone: 'neutral', text: 'Partita corretta, alla prossima'},
  {tone: 'down', text: 'Poco fair play oggi'},
] as const;

function Contest({match, onDone, live}: {match: MatchDetail; onDone: () => void; live?: LiveSession | null}) {
  const [confirming, setConfirming] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const action = useAction(async () => {
    try {
      const r = await authed(t => api.contest(t, match.matchId));
      const cancelled = r.effect === 'cancelled' || r.status === 'cancelled';
      // A cancelled match stops the scoreboard on every phone; the others read the server at once.
      if (cancelled) { live?.lock(); live?.hint(); }
      setInfo(cancelled ? 'Partita annullata per tutti. L’Elo non cambia.'
        : r.effect === 'voided' || r.status === 'voided' ? 'Risultato annullato.' : 'Contestazione registrata.');
      setConfirming(false);
    } finally {
      invalidateMatches(true);
      onDone();
    }
  });
  // Before a result exists (inviting, playing, declaring) the server cancels the match for everybody.
  const cancels = CANCELLABLE.has(match.status) || match.status === 'pending';
  const effect = CANCELLABLE.has(match.status) ? 'La partita e i suoi inviti verranno annullati per tutti. Potrai crearne una nuova.'
    : match.status === 'pending' ? 'La partita in corso verrà annullata per tutti: il segnapunti si ferma, le dichiarazioni non contano e l’Elo non cambia.'
    : match.status === 'confirmed' ? 'Il risultato verrà annullato e l’Elo ricalcolato.'
    : 'La contestazione viene registrata senza cambiare l’esito.';
  return (
    <section class="panel" id="annulla" aria-labelledby="annulla-title">
      <h2 id="annulla-title" tabIndex={-1}>{cancels ? 'Annulla la partita' : 'Contesta'}</h2>
      <Message error={action.error} info={info} />
      {confirming ? (
        <div role="alertdialog" aria-labelledby="contest-q">
          <p id="contest-q"><strong>{cancels ? 'Confermi l’annullamento?' : 'Confermi la contestazione?'}</strong> {effect}</p>
          <div class="row">
            <Busy busy={action.busy} class="danger" onClick={() => action.run()}>{cancels ? 'Sì, annulla la partita' : 'Conferma contestazione'}</Busy>
            <button type="button" class="secondary" onClick={() => setConfirming(false)}>Indietro</button>
          </div>
        </div>
      ) : <button type="button" class="secondary" onClick={() => setConfirming(true)}>
        {CANCELLABLE.has(match.status) ? 'Annulla questa partita' : match.status === 'pending' ? 'Annulla la partita in corso' : 'Contesta questa partita'}</button>}
    </section>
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

/** Team names for the single-phone scoreboard: the players' aliases, with «tu» for this phone. */
function teamNames(m: MatchDetail, me: string | null): Record<'A' | 'B', string> {
  const names = (t: 'A' | 'B') => m.participants.filter(p => p.team === t).map(p => p.playerId === me ? 'tu' : p.alias ?? 'Giocatore').join(' e ');
  return {A: names('A') || 'Squadra A', B: names('B') || 'Squadra B'};
}

/** What a friends' match expects from this phone, in one line (BackendBalilla ADR 0027). */
function FriendsNote({match, creator, onDeclare, declaring}: {match: MatchDetail; creator: boolean; onDeclare: () => void; declaring: boolean}) {
  const author = match.participants.find(p => p.team === 'A' && p.slot === 0)?.alias ?? 'Chi ha creato la partita';
  if (match.status !== 'pending') return <p class="hint">Partita tra amici: i tuoi amici entrano subito, senza QR. Tu segni i punti per tutti e firmi per primo.</p>;
  if (creator) return match.submittedByMe
    ? <p class="hint">Hai firmato. I tuoi amici trovano il risultato da confermare all’apertura di Balilla e hanno 24 ore per firmare.</p>
    : null;
  if (match.submittedByMe || declaring) return null;
  return (
    <div class="panel info" role="status">
      <p style="margin: 0">{author} segna i punti per tutti. Quando firma, qui trovi il risultato da confermare.</p>
      <button type="button" class="link" onClick={onDeclare}>Dichiara tu il risultato</button>
    </div>
  );
}
