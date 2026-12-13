import {useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {isNetwork} from '../lib/errors';
import {remaining, teamLabel} from '../lib/format';
import {authed, useResource} from '../lib/hooks';
import {navigate, tokens} from '../lib/router';
import {useStore} from '../lib/store';
import {Busy, Message, Screen, useAction, useNow} from '../components/ui';

export function Invite() {
  const token = useStore(tokens.pairing);
  if (!token) {
    return (
      <Screen title="Invito" back={{name: 'play'}}>
        <p class="notice">Nessun invito da aprire. Scansiona il QR o incolla l'invito da Gioca. Dopo un ricaricamento riapri il link originale.</p>
      </Screen>
    );
  }
  return <InvitePreview token={token} />;
}

function InvitePreview({token}: {token: string}) {
  useCritical(true, 'invito');
  const preview = useResource(() => authed(t => api.inspectPairing(t, token)), [token]);
  const now = useNow();
  const [lost, setLost] = useState(false);
  const accept = useAction(async () => {
    try {
      const r = await authed(t => api.acceptPairing(t, token));
      tokens.pairing.set(null);
      navigate({name: 'match', matchId: r.matchId}, {replace: true});
    } catch (e) {
      // A lost answer: the token may already be consumed. The match detail tells whether we joined.
      if (isNetwork(e) && preview.data) setLost(true);
      throw e;
    }
  });
  const check = useAction(async () => {
    const matchId = preview.data!.matchId;
    await authed(t => api.match(t, matchId));
    tokens.pairing.set(null);
    navigate({name: 'match', matchId}, {replace: true});
  });
  useEffect(() => { if (preview.data && preview.data.expiresAt <= now) preview.reload(); }, [now]);

  const p = preview.data;
  return (
    <Screen title="Invito a una partita" back={{name: 'play'}}>
      <Message error={preview.error} />
      {preview.loading && !p && <p role="status">Verifica dell'invito…</p>}
      {p && (
        <div class="panel">
          <dl class="facts">
            <dt>Invitato da</dt><dd>{p.creatorAlias ?? '—'}</dd>
            <dt>Formato</dt><dd>{p.format === '1v1' ? 'Singolo 1 contro 1' : 'Doppio 2 contro 2'}</dd>
            <dt>Il tuo posto</dt><dd>{teamLabel(p.team)}, posto {p.slot + 1}</dd>
            <dt>Scadenza</dt><dd>{remaining(p.expiresAt, now)}</dd>
          </dl>
          <Message error={accept.error ?? check.error} />
          <Busy busy={accept.busy} class="primary" onClick={() => accept.run()}>Accetta invito</Busy>
          {lost && <Busy busy={check.busy} class="secondary" onClick={() => check.run()}>Verifica se sono già in partita</Busy>}
        </div>
      )}
    </Screen>
  );
}
