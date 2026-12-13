import {useCallback, useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {clearAll} from '../lib/drafts';
import {tokenLink} from '../lib/fragment';
import {dateTime, fingerprint, remaining} from '../lib/format';
import {authed, useResource} from '../lib/hooks';
import {activeToken, clearSession} from '../lib/session';
import type {ShareItem, TransferStatus} from '../lib/types';
import {usePasskey} from '../lib/webauthn';
import {QrCode} from '../components/QrCode';
import {VersionPanel} from '../components/Updates';
import {Busy, Copy, Link, Message, Screen, useAction, useNow} from '../components/ui';

const POLL_MS = 8000;

const scopeLabel: Record<ShareItem['scope'], string> = {match: 'Partita', history: 'Storico Elo', leaderboard: 'Classifica'};

export function Profile() {
  const profile = useResource(() => authed(t => api.profile(t)), []);
  const logout = useAction(async () => {
    const token = activeToken();
    try { if (token) await api.logout(token); } finally { clearAll(); clearSession('logout'); }
  });
  const p = profile.data;
  return (
    <Screen title="Profilo">
      <div class="panel">
        <Message error={profile.error} />
        {p && (
          <dl class="facts">
            <dt>Alias pubblico</dt><dd>{p.alias}</dd>
            <dt>Nome (privato)</dt><dd>{p.profile?.firstName ?? '—'}</dd>
            <dt>Cognome (privato)</dt><dd>{p.profile?.lastName ?? '—'}</dd>
          </dl>
        )}
      </div>
      <Transfer />
      <Shares />
      <VersionPanel />
      <div class="panel"><Link to={{name: 'info'}}>Informazioni, privacy e condizioni d'uso</Link></div>
      <div class="panel">
        <Message error={logout.error} />
        <Busy busy={logout.busy} class="danger" onClick={() => logout.run()}>Esci</Busy>
      </div>
    </Screen>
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
            <small>Creato {dateTime(s.createdAt)} · scade {dateTime(s.expiresAt)}</small>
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
    const response = await usePasskey(o.publicKey);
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
          <p>Aggiungi una passkey su un altro telefono. Questo dispositivo resta collegato.</p>
          {expired && <p class="notice" role="status">La richiesta è scaduta. Avviane una nuova.</p>}
          <Message error={start.error} />
          <Busy busy={start.busy} class="primary" onClick={() => start.run()}>Avvia associazione</Busy>
        </>
      ) : status === 'completed' ? (
        <p class="info" role="status">Dispositivo associato. Ora può accedere con la nuova passkey.</p>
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
              <Busy busy={approve.busy} class="primary" disabled={!matches} onClick={() => approve.run()}>Approva con passkey</Busy>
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
