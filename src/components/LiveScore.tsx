import {useEffect, useMemo, useRef, useState} from 'preact/hooks';
import {teamLabel} from '../lib/format';
import {lastUndoable, ownGoalsOf} from '../lib/p2p/board';
import {answerOffer, createOffer, p2pSupported, type Link} from '../lib/p2p/link';
import {CodeError, P2P_PREFIX} from '../lib/p2p/sdp';
import {liveSessions, type LiveSession} from '../lib/p2p/session';
import type {MatchDetail, Team} from '../lib/types';
import {QrCode} from './QrCode';
import {Scanner} from './Scanner';

const other = (t: Team): Team => t === 'A' ? 'B' : 'A';
const authorOf = (m: MatchDetail) => m.participants.find(p => p.team === 'A' && p.slot === 0);

/** The live session of the match on this phone: hub on the author's phone, guest on the others. */
export function useLiveSession(match: MatchDetail | null, me: string | null): LiveSession | null {
  const [, force] = useState(0);
  const author = match ? authorOf(match)?.playerId : undefined;
  const session = useMemo(() => {
    if (!match || !me || !author || match.status !== 'pending' || !p2pSupported()) return liveSessions.get(match?.matchId ?? '') ?? null;
    return liveSessions.ensure(match.matchId, me, author === me ? 'hub' : 'guest');
  }, [match?.matchId, match?.status, me, author]);
  useEffect(() => { session?.setRoster(match?.participants.map(p => p.playerId) ?? []); }, [session, match?.participants.length]);
  useEffect(() => session?.subscribe(() => force(x => x + 1)), [session]);
  return session;
}

function linkError(e: unknown): string {
  if (e instanceof CodeError) return e.reason === 'match' ? 'Questo QR è di un’altra partita.'
    : e.reason === 'kind' ? 'Non è il QR di questo passaggio: inquadra quello mostrato ora dall’altro telefono.'
    : 'QR o codice non riconosciuto.';
  return 'Collegamento non riuscito. Riprova.';
}
const NETWORK_HINT = 'I telefoni devono essere sulla stessa Wi‑Fi, oppure uno collegato all’hotspot dell’altro. Non serve internet.';

/** A QR to show, with its text for who cannot scan it (and for the automated tests). */
function CodeQr({code, label}: {code: string; label: string}) {
  return (
    <>
      <QrCode value={code} label={label} />
      <details class="code-fallback">
        <summary>Non riesci a inquadrare? Usa il codice</summary>
        <textarea readOnly aria-label="Codice da copiare" value={code} onFocus={e => e.currentTarget.select()} />
      </details>
    </>
  );
}

/** Reads the other phone's QR, or its code pasted by hand. */
function CodeReader({id, label, onCode}: {id: string; label: string; onCode: (code: string) => void}) {
  const [scan, setScan] = useState(false);
  const [text, setText] = useState('');
  return (
    <div class="code-reader">
      {scan ? <Scanner label={label} onResult={t => { setScan(false); onCode(t); }} onClose={() => setScan(false)} />
        : <button type="button" class="primary" onClick={() => setScan(true)}>{label}</button>}
      <details class="code-fallback">
        <summary>Oppure incolla il codice</summary>
        <label for={id}>Codice dell’altro telefono</label>
        <textarea id={id} value={text} onInput={e => setText(e.currentTarget.value)} />
        <button type="button" class="secondary" disabled={!text.trim().startsWith(P2P_PREFIX)} onClick={() => onCode(text)}>Usa il codice</button>
      </details>
    </div>
  );
}

type Offer = {code: string; link: Link; accept(answer: string): Promise<void>};

/** Author's phone: one QR at a time; whoever scans it and gets the answer scanned is linked. */
function HubLinker({match, session}: {match: MatchDetail; session: LiveSession}) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<Offer | null>(null);
  current.current = offer;
  // Leaving the view drops an offer nobody has used yet (a linked phone keeps its link).
  useEffect(() => () => { if (current.current && !current.current.link.open) current.current.link.close(); }, []);
  const snap = session.snapshot();
  const others = match.participants.filter(p => p.playerId !== session.me);
  const missing = others.filter(p => !snap.peers.includes(p.playerId));

  async function start() {
    setBusy(true); setError(null);
    try {
      const o = await createOffer(match.matchId);
      session.addGuest(o.link);
      const onClose = o.link.onClose;
      o.link.onClose = () => {
        onClose?.();
        if (current.current === o) { setOffer(null); setError(`Collegamento non riuscito. ${NETWORK_HINT}`); }
      };
      o.link.onOpen = () => { if (current.current === o) setOffer(null); };
      setOffer(o);
    } catch { setError(`Impossibile preparare il collegamento. ${NETWORK_HINT}`); }
    finally { setBusy(false); }
  }
  async function accept(answer: string) {
    if (!offer) return;
    setError(null);
    try { await offer.accept(answer); } catch (e) { setError(linkError(e)); }
  }
  function cancel() { const o = offer; setOffer(null); o?.link.close(); }

  return (
    <div class="linker">
      <ul class="peers">
        {others.map(p => {
          const on = snap.peers.includes(p.playerId);
          return <li key={p.playerId} class={on ? 'on' : 'off'}>{p.alias ?? 'Giocatore'}: {on ? 'collegato' : 'non collegato'}</li>;
        })}
      </ul>
      {!missing.length ? null : offer ? (
        <div class="link-step">
          <p><strong>1.</strong> Fai inquadrare questo QR all’altro telefono, dal suo segnapunti.</p>
          <CodeQr code={offer.code} label="QR del segnapunti da far inquadrare" />
          <p><strong>2.</strong> Poi inquadra il QR di risposta che compare sull’altro telefono.</p>
          <CodeReader id="p2p-answer" label="Inquadra la risposta" onCode={c => void accept(c)} />
          <button type="button" class="secondary" onClick={cancel}>Annulla</button>
        </div>
      ) : (
        <button type="button" class="primary" disabled={busy} aria-busy={busy} onClick={() => void start()}>
          {busy ? 'Preparo il QR…' : snap.peers.length ? 'Collega un altro telefono' : 'Collega i telefoni'}</button>
      )}
      {error && <p class="error" role="alert">{error}</p>}
    </div>
  );
}

/** Other phones: scan the author's QR, show the answer, wait for it to be scanned. */
function GuestLinker({match, session, hubAlias}: {match: MatchDetail; session: LiveSession; hubAlias: string}) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function use(code: string) {
    setError(null);
    try {
      const r = await answerOffer(code, match.matchId);
      session.setHub(r.link);
      const onClose = r.link.onClose;
      r.link.onClose = () => { onClose?.(); setAnswer(null); setError(`Collegamento caduto o non riuscito. ${NETWORK_HINT}`); };
      setAnswer(r.code);
    } catch (e) { setError(linkError(e)); }
  }
  return (
    <div class="linker">
      {answer ? (
        <div class="link-step">
          <p>Fai inquadrare questo QR al telefono di <strong>{hubAlias}</strong>.</p>
          <CodeQr code={answer} label="QR di risposta da far inquadrare" />
          <p class="hint" role="status">In attesa del collegamento…</p>
        </div>
      ) : (
        <>
          <p>Sul telefono di <strong>{hubAlias}</strong> tocca «Collega i telefoni», poi inquadra il suo QR.</p>
          <CodeReader id="p2p-offer" label="Inquadra il QR del segnapunti" onCode={c => void use(c)} />
        </>
      )}
      {error && <p class="error" role="alert">{error}</p>}
    </div>
  );
}

/**
 * Scoreboard kept on the phones of the table and synchronised over direct links (ADR 0006): no server sees it.
 * «Gol!» scores for this player's team, «Autogol» for the other team and counts as this player's own goal. The
 * author's phone also works alone (one phone at the table); the others score once linked to it.
 */
export function LiveScoreboard({match, session, onTap}: {match: MatchDetail; session: LiveSession; onTap: () => void}) {
  const snap = session.snapshot();
  const {board} = snap;
  const mine = match.team, theirs = other(mine);
  const linked = session.role === 'hub' || snap.hubOnline;
  const closed = board.locked || match.status !== 'pending' || match.submittedByMe;
  const canTap = linked && !closed && !snap.pending;
  const last = lastUndoable(board, session.me);
  const ownGoals = ownGoalsOf(board, session.me);
  const [note, setNote] = useState<string | null>(null);
  const author = authorOf(match);
  const value = (t: Team) => t === 'A' ? board.a : board.b;

  const done = (ok: boolean, delta: 1 | -1) => {
    if (!ok) { setNote(board.locked ? 'Il segnapunti è fermo.' : snap.hubOnline || session.role === 'hub' ? 'Tocco non valido.' : 'Tocco non inviato: il collegamento è caduto.'); return; }
    setNote(null);
    navigator.vibrate?.(delta > 0 ? 40 : [20, 40, 20]);
    onTap();
  };
  const tap = (team: Team, delta: 1 | -1, ownGoal: boolean) => done(session.tap(team, delta, ownGoal), delta);

  return (
    <section class={`panel live${closed ? ' locked' : ''}`} aria-labelledby="live-title">
      <h2 id="live-title">Segnapunti</h2>
      <div class="board" role="group" aria-label="Punteggio in diretta">
        {(['A', 'B'] as const).map(team => (
          <div key={team} class={`board-team team-${team}${team === mine ? ' mine' : ''}`}>
            <span class="board-name">{teamLabel(team)}{team === mine && <span class="badge">la tua</span>}</span>
            {/* The key restarts the animation on every change, also those made on the other phones. */}
            <output key={`${team}${value(team)}`} class="board-goals" aria-label={`Gol ${teamLabel(team)}`}>{value(team)}</output>
          </div>
        ))}
        <span class="board-sep" aria-hidden="true">–</span>
      </div>
      <p class="sr-only" aria-live="polite">{teamLabel('A')} {board.a}, {teamLabel('B')} {board.b}</p>

      {closed ? (
        <p class="info" role="status">{`Un giocatore ha firmato: il segnapunti è fermo sul ${board.a} – ${board.b}.`}</p>
      ) : (
        <>
          <div class="goal-pad">
            <button type="button" class={`goal team-${mine}`} disabled={!canTap}
              aria-label={`Gol per la ${teamLabel(mine)}`} onClick={() => tap(mine, 1, false)}>
              <span class="goal-icon" aria-hidden="true">⚽</span>
              <span class="goal-main">Gol!</span>
              <span class="goal-sub">+1 {teamLabel(mine)}</span>
            </button>
            <button type="button" class={`own-goal team-${theirs}`} disabled={!canTap}
              aria-label={`Autogol: un gol alla ${teamLabel(theirs)}`} onClick={() => tap(theirs, 1, true)}>
              <span class="goal-icon" aria-hidden="true">↩</span>
              <span class="goal-main">Autogol</span>
              <span class="goal-sub">+1 {teamLabel(theirs)}</span>
            </button>
          </div>
          <button type="button" class="secondary undo" disabled={!canTap || !last} onClick={() => done(session.undo(), -1)}>
            {last ? `Annulla il mio ultimo tocco (${last.ownGoal ? 'autogol' : `${last.delta > 0 ? '+1' : '−1'} ${last.team}`})` : 'Annulla il mio ultimo tocco'}</button>
          <details class="fix">
            <summary>Correggi il punteggio</summary>
            <p class="hint">Per un gol segnato per errore o non segnato da nessuno.</p>
            <div class="fix-grid">
              {(['A', 'B'] as const).map(team => (
                <div key={team} class={`team-${team}`}>
                  <span>{teamLabel(team)}</span>
                  <button type="button" class="secondary" disabled={!canTap || value(team) === 0}
                    aria-label={`Togli un gol alla ${teamLabel(team)}`} onClick={() => tap(team, -1, false)}>−1</button>
                  <button type="button" class="secondary" disabled={!canTap || value(team) === 99}
                    aria-label={`Aggiungi un gol alla ${teamLabel(team)}`} onClick={() => tap(team, 1, false)}>+1</button>
                </div>
              ))}
            </div>
          </details>
        </>
      )}
      {snap.pending && (
        <div class="info" role="status">
          {linked ? 'In attesa di conferma dell’ultimo tocco…' : 'Ultimo tocco non ancora confermato: ricollega il telefono per verificarlo.'}
          {linked
            ? <button type="button" class="secondary" onClick={() => session.reconnectPending()}>Ricollega per verificare</button>
            : <button type="button" class="secondary" onClick={() => session.abandonPending()}>Verifica e correggi manualmente</button>}
        </div>
      )}
      {snap.deliveryNotice && <p class="info" role="status">{snap.deliveryNotice}</p>}
      {note && <p class="error" role="alert">{note}</p>}
      <p class={`hint sync sync-${session.connected ? 'live' : 'idle'}`}>
        {ownGoals > 0 && `I tuoi autogol: ${ownGoals} (privati, vanno nella tua dichiarazione). `}
        {session.role === 'hub'
          ? snap.peers.length
            ? `Collegamento diretto con ${snap.peers.length} ${snap.peers.length === 1 ? 'telefono' : 'telefoni'}, senza server.`
            : 'Segnapunti su questo telefono. Collega gli altri per vederlo anche sui loro.'
          : snap.hubOnline ? 'Collegamento diretto con il telefono dell’autore, senza server.' : 'Non collegato: collega questo telefono per segnare.'}
      </p>
      {!closed && (session.role === 'hub'
        ? <HubLinker match={match} session={session} />
        : !snap.hubOnline && <GuestLinker match={match} session={session} hubAlias={author?.alias ?? 'chi ha creato la partita'} />)}
    </section>
  );
}
