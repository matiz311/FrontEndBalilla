import {Comparisons, Friends, FriendsSummary, MyCard, OtherPlayer, ProfileEditor, type ProfileView} from '../components/Social';
import {handle} from '../lib/social';
import {forgetCards} from '../lib/cards';
import {myProfile, myHistory} from '../lib/views';
import {native, phoneIdentity} from '../lib/platform';
import {useCallback, useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {clearAll} from '../lib/drafts';
import {tokenLink} from '../lib/fragment';
import {dateTime, elo, eloDelta, fingerprint, remaining} from '../lib/format';
import {authed, useResource} from '../lib/hooks';
import {useStore} from '../lib/store';
import {activeToken, clearSession, session} from '../lib/session';
import type {ShareItem, TransferStatus} from '../lib/types';
import {usePasskey} from '../lib/webauthn';
import {playerSummary} from '../lib/p2p/dispute-log';
import {Icon} from '../components/icons';
import {QrCode} from '../components/QrCode';
import {VersionPanel} from '../components/Updates';
import {Busy, Copy, Link, Message, Screen, useAction, useNow} from '../components/ui';

const POLL_MS = 8000;

const scopeLabel: Record<ShareItem['scope'], string> = {match: 'Partita', history: 'Storico Elo', leaderboard: 'Classifica'};

export function Profile() {
  const current = useStore(session);
  const activate = useAction(async () => {
    if (native && current && !current.device) await (await phoneIdentity()).activate(current);
  });
  const profile = useResource(() => authed(myProfile), []);
  const logout = useAction(async () => {
    const token = activeToken();
    // The cards of the players met stay with the account that met them: another account on this phone starts empty.
    try { if (token) await api.logout(token); } finally { clearAll(); forgetCards(); clearSession('logout'); }
  });
  // The profile opens editor, friends, head to head and other players' cards as views of its own: one thing per screen,
  // back to the profile with the arrow. Each view starts at the top.
  const [view, setView] = useState<ProfileView>({kind: 'main'});
  const open = (v: ProfileView) => { setView(v); requestAnimationFrame(() => window.scrollTo(0, 0)); };
  const home = () => open({kind: 'main'});
  const p = profile.data;
  const me = p ? handle(p.alias, p.tag) : '';

  if (p && view.kind === 'edit') return (
    <Screen title="Modifica profilo" onBack={home}>
      <ProfileEditor profile={p} onDone={() => { void profile.reload(); home(); }} />
    </Screen>
  );
  if (p && view.kind === 'friends') return <Screen title="Amici" onBack={home}><Friends playerId={p.playerId} onOpen={open} /></Screen>;
  if (p && view.kind === 'versus') return <Screen title="Testa a testa" onBack={home}><Comparisons me={me} onOpen={open} /></Screen>;
  if (p && view.kind === 'player') return (
    <Screen title="Giocatore" onBack={() => open({kind: 'friends'})}><OtherPlayer key={view.who} who={view.who} me={me} playerId={p.playerId} /></Screen>
  );

  return (
    <Screen title="Profilo">
      <Message error={profile.error} />
      {p && <MyCard profile={p} onEdit={() => open({kind: 'edit'})} />}
      <RatingCard />
      {p && <FriendsSummary onOpen={open} />}
      {native && <section class="panel">
        <h2>Accesso rapido{current?.device ? ' attivo' : ''}</h2>
        <p>Chi usa questo telefono sbloccato può accedere, confermare i risultati e autorizzare altri telefoni. «Esci» chiude la sessione e conserva l’accesso rapido.</p>
        {current?.device ? <p class="hint">Se perdi il telefono, usa il codice di recupero su un altro dispositivo per revocare tutte le chiavi.</p> : <>
          <p>Conferma una volta con la passkey. Le prossime partite richiederanno solo un tocco.</p>
          <Message error={activate.error} />
          <Busy busy={activate.busy} class="primary" onClick={() => activate.run()}>Attiva accesso rapido</Busy>
        </>}
      </section>}
      {p && (
        <div class="panel">
          <h2>Dati privati</h2>
          <dl class="facts" style="margin: 0">
            <dt>Nome</dt><dd>{p.profile?.firstName ?? '—'}</dd>
            <dt>Cognome</dt><dd>{p.profile?.lastName ?? '—'}</dd>
          </dl>
          <p class="hint" style="margin-bottom: 0">Li vedi solo tu, cifrati sul server.</p>
        </div>
      )}
      {p && <DisputeSummary playerId={p.playerId} />}
      <Transfer />
      <Shares />
      <VersionPanel />
      <div class="group"><Link to={{name: 'info'}} class="group-row"><Icon name="info" /><span class="grow">Informazioni, privacy e condizioni d'uso</span></Link></div>
      <Message error={logout.error} />
      <Busy busy={logout.busy} class="danger" onClick={() => logout.run()}>Esci</Busy>
    </Screen>
  );
}

/** Goals disputed at the table by this player or against them, from the record kept on this phone. */
function DisputeSummary({playerId}: {playerId: string}) {
  const s = playerSummary(playerId);
  if (!s.raised && !s.received) return null;
  return (
    <section class="panel" aria-labelledby="disputes-title">
      <h2 id="disputes-title">Gol contestati</h2>
      <dl class="facts" style="margin: 0">
        <dt>Contestati da te</dt><dd class="num">{s.raised}</dd>
        <dt>Contestati a te</dt><dd class="num">{s.received}{s.received ? `: ${s.kept} confermati, ${s.annulled} annullati` : ''}</dd>
      </dl>
      <p class="hint" style="margin-bottom: 0">Registro delle partite giocate con questo telefono.</p>
    </section>
  );
}

/** Current Elo and its last few changes, drawn as a line: chess apps put the rating first on the profile. */
function RatingCard() {
  const hist = useResource(() => authed(myHistory), []);
  const items = (hist.data?.items.slice(0, 10) ?? []).filter(h => !h.voided).reverse();
  if (hist.loading && !hist.data) return null;
  const last = items[items.length - 1];
  const points = items[0] ? [items[0].beforeMilli, ...items.map(h => h.afterMilli)] : [];
  const from = points[0] ?? 1_000_000, to = points[points.length - 1] ?? from;
  const min = Math.min(...points), max = Math.max(...points), span = Math.max(1, max - min);
  const W = 320, H = 72, step = points.length > 1 ? W / (points.length - 1) : 0;
  const d = points.map((v, i) => `${(i * step).toFixed(1)},${(H - 6 - ((v - min) / span) * (H - 12)).toFixed(1)}`).join(' ');
  return (
    <section class="rating-card" aria-labelledby="rating-title">
      <h2 id="rating-title" class="sr-only">Il tuo Elo</h2>
      <div class="rating-head">
        <span class="rating-value num">{last ? elo(last.afterMilli) : '1000'}</span>
        {last && <span class={`num ${last.deltaMilli < 0 ? 'delta-down' : 'delta-up'}`}>{eloDelta(last.deltaMilli)}</span>}
        <span style="flex: 1" />
        <Link to={{name: 'history'}}>Storico Elo</Link>
      </div>
      {points.length > 1 ? (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
            aria-label={`Elo nelle ultime ${items.length} partite: da ${elo(from)} a ${elo(to)}`}>
            <polyline points={d} fill="none" stroke="var(--chalk)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />
          </svg>
          <div class="rating-ends num"><span>{elo(from)}, {items.length} partite fa</span><span>{elo(to)} ora</span></div>
        </>
      ) : <p class="hint" style="margin: 0.5rem 0 0">Il grafico compare dopo la prima partita confermata.</p>}
    </section>
  );
}

function Shares() {
  const list = useResource(() => authed(t => api.listShares(t)), []);
  const revoke = useAction(async (id: string) => {
    await authed(t => api.revokeShare(t, id));
    await list.reload();
  });
  return (
    <div class="panel">
      <h2>Link condivisi attivi</h2>
      <Message error={list.error ?? revoke.error} />
      {list.data && !list.data.length && <p>Nessun link attivo.</p>}
      <ul class="list">
        {list.data?.map(s => (
          <li key={s.id} class="item">
            <span class="line-main">{scopeLabel[s.scope]}</span>
            <small>Creato il {dateTime(s.createdAt)}, scade il {dateTime(s.expiresAt)}</small>
            <Busy busy={revoke.busy} class="secondary" onClick={() => revoke.run(s.id)}>Revoca</Busy>
          </li>
        ))}
      </ul>
      <p class="hint">Il link completo si vede solo quando lo crei: per condividerlo di nuovo creane uno nuovo e revoca il precedente.</p>
    </div>
  );
}

/** Authorized device side of the assisted transfer: start, show the link, compare the fingerprint, approve with passkey. */
function Transfer() {
  const device = useStore(session)?.device;
  const [request, setRequest] = useState<{token: string; expiresAt: number} | null>(null);
  const [status, setStatus] = useState<TransferStatus | null>(null);
  const [candidate, setCandidate] = useState<string | null>(null);
  const [matches, setMatches] = useState(false);
  const now = useNow();

  const start = useAction(async () => {
    const r = await authed(t => api.transferStart(t));
    setRequest({token: r.transferToken, expiresAt: r.expiresAt});
    setStatus('awaiting_candidate'); setCandidate(null); setMatches(false);
  });
  const poll = useCallback(async () => {
    if (!request) return;
    try {
      const s = await api.transferStatus(request.token);
      setStatus(s.status);
      if (s.status === 'awaiting_approval' && !candidate) {
        const o = await authed(t => api.transferApproveOptions(t, request.token));
        setCandidate(o.candidateKeySha256);
      }
    } catch { /* shown by the explicit actions; polling stays silent */ }
  }, [request, candidate]);
  // /transfer/status is unauthenticated: the Worker counts it in the per-address identity limit (20/min), shared by
  // both phones on the same network. Poll slowly and only while waiting for the other device to create its passkey.
  useEffect(() => {
    if (!request || status !== 'awaiting_candidate') return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') poll(); }, POLL_MS);
    return () => clearInterval(t);
  }, [request, status, poll]);

  const approve = useAction(async () => {
    if (!request || !candidate) return;
    const o = await authed(t => api.transferApproveOptions(t, request.token));
    if (o.candidateKeySha256 !== candidate) { setCandidate(o.candidateKeySha256); setMatches(false); throw new Error('fingerprint_changed'); }
    const response = native && device ? await (await phoneIdentity()).sign(device, 'approve', o.publicKey)
      : await usePasskey(o.publicKey);
    const r = await authed(t => api.transferApproveVerify(t, request.token, candidate, response));
    setStatus(r.status);
  });
  const revoke = useAction(async () => {
    if (!request) return;
    await authed(t => api.transferRevoke(t, request.token));
    setRequest(null); setStatus(null); setCandidate(null);
  });

  const expired = request && request.expiresAt <= now && status !== 'completed';
  useCritical(!!request && !expired && status !== 'completed', 'trasferimento');
  const link = request && tokenLink('transfer', request.token);
  return (
    <div class="panel">
      <h2>Associa un dispositivo</h2>
      {!request || expired ? (
        <>
          <p>Abilita l’accesso su un altro telefono. Questo dispositivo resta collegato.</p>
          {expired && <p class="notice" role="status">La richiesta è scaduta. Avviane una nuova.</p>}
          <Message error={start.error} />
          <Busy busy={start.busy} class="primary" onClick={() => start.run()}>Avvia associazione</Busy>
        </>
      ) : status === 'completed' ? (
        <p class="info" role="status">Dispositivo associato. Ora può accedere.</p>
      ) : (
        <>
          {status === 'awaiting_candidate' && (
            <>
              <p>Sul nuovo dispositivo inquadra il QR con la fotocamera o apri il link. Scade tra {remaining(request.expiresAt, now)}.</p>
              <QrCode value={link!} label="QR per associare un nuovo dispositivo" />
              <Copy text={link!} label="Copia link" />
            </>
          )}
          {status === 'awaiting_approval' && candidate && (
            <div role="group" aria-labelledby="fp-title">
              <h3 id="fp-title">Confronta l'impronta</h3>
              <p>Approva solo se il codice è identico a quello mostrato sul nuovo dispositivo.</p>
              <code class="fingerprint">{fingerprint(candidate)}</code>
              <label class="check">
                <input type="checkbox" checked={matches} onChange={e => setMatches(e.currentTarget.checked)} />
                Il codice coincide con quello sull'altro schermo
              </label>
              <Message error={approve.error} />
              <Busy busy={approve.busy} class="primary" disabled={!matches} onClick={() => approve.run()}>{native && device ? 'Approva dispositivo' : 'Approva con passkey'}</Busy>
            </div>
          )}
          {status === 'awaiting_proof' && <p role="status">Approvato. Completa la conferma sul nuovo dispositivo.</p>}
          {status !== 'awaiting_approval' && <button type="button" class="secondary" onClick={poll}>Aggiorna stato</button>}
          <Message error={revoke.error} />
          <Busy busy={revoke.busy} class="secondary" onClick={() => revoke.run()}>Annulla richiesta</Busy>
        </>
      )}
    </div>
  );
}
