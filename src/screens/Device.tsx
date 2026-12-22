import {native, phoneIdentity} from '../lib/platform';
import {useCallback, useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {fingerprint, remaining} from '../lib/format';
import {navigate, tokens} from '../lib/router';
import {useStore} from '../lib/store';
import type {DeviceKey, TransferStatus} from '../lib/types';
import {createPasskey, usePasskey} from '../lib/webauthn';
import {Busy, Message, Screen, useAction, useNow} from '../components/ui';

/** New device side of the assisted transfer: create the candidate passkey, show its fingerprint, prove possession. */
export function Device() {
  const token = useStore(tokens.transfer);
  const [status, setStatus] = useState<TransferStatus | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [device, setDevice] = useState<DeviceKey | null>(null);
  const [candidate, setCandidate] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const now = useNow();
  useCritical(!!token && status !== 'completed' && (!expiresAt || expiresAt > now), 'trasferimento');

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const s = await api.transferStatus(token);
      setStatus(s.status); setExpiresAt(s.expiresAt); setError(null);
    } catch (e) { setError(e); }
  }, [token]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (status !== 'awaiting_approval') return;
    // Slow polling: /transfer/status counts in the per-address identity limit of the Worker (see Profile).
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 8000);
    return () => clearInterval(t);
  }, [status, refresh]);

  const create = useAction(async () => {
    if (native) {
      const result = await (await phoneIdentity()).candidate(token!);
      setDevice(result.device); setCandidate(result.candidateKeySha256); setStatus(result.status);
      return;
    }
    const options = await api.transferCandidateOptions(token!);
    const response = await createPasskey(options);
    const r = await api.transferCandidateVerify(token!, response);
    setCandidate(r.candidateKeySha256); setStatus(r.status);
  });
  const prove = useAction(async () => {
    if (native) {
      if (!device) throw new Error('Riavvia l’associazione dal primo telefono');
      const identity = await phoneIdentity();
      await identity.prove(token!, device);
      await identity.remember(device);
      setStatus('completed');
      return;
    }
    const options = await api.transferProofOptions(token!);
    const response = await usePasskey(options);
    const r = await api.transferProofVerify(token!, response);
    setStatus(r.status);
  });

  if (!token) {
    return (
      <Screen title="Associa questo dispositivo">
        <p class="notice">Link di associazione mancante o non valido. Sul dispositivo già collegato apri Profilo → Associa un dispositivo e inquadra il QR.</p>
      </Screen>
    );
  }
  return (
    <Screen title="Associa questo dispositivo">
      <div class="panel">
        <Message error={error ?? create.error ?? prove.error} />
        {expiresAt && status !== 'completed' && <p class="hint">Richiesta valida ancora {remaining(expiresAt, now)}.</p>}
        {status === 'awaiting_candidate' && (
          <>
            <p>Abilita questo dispositivo per lo stesso account. Approva dal dispositivo già collegato.</p>
            <Busy busy={create.busy} class="primary" onClick={() => create.run()}>{native ? 'Associa telefono' : 'Crea passkey'}</Busy>
          </>
        )}
        {status === 'awaiting_approval' && (
          <>
            <p>Sull'altro dispositivo verifica che l'impronta coincida con questa e approva.</p>
            {candidate ? <code class="fingerprint">{fingerprint(candidate)}</code>
              : <p class="notice">L'impronta è visibile solo sullo schermo dove hai avviato l’associazione. Se l'hai persa, chiedi di annullare e riavviare l'associazione.</p>}
            <p role="status">In attesa di approvazione…</p>
            <button type="button" class="secondary" onClick={refresh}>Aggiorna stato</button>
          </>
        )}
        {status === 'awaiting_proof' && (
          <>
            <p>Approvato. Conferma per completare.</p>
            <Busy busy={prove.busy} class="primary" onClick={() => prove.run()}>{native ? 'Conferma telefono' : 'Conferma con la nuova passkey'}</Busy>
          </>
        )}
        {status === 'completed' && (
          <>
            <p class="info" role="status">Dispositivo associato. Ora puoi accedere.</p>
            <button type="button" class="primary" onClick={() => { tokens.transfer.set(null); navigate({name: 'access'}, {replace: true}); }}>Vai all'accesso</button>
          </>
        )}
      </div>
    </Screen>
  );
}
