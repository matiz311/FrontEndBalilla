import {handle} from '../lib/social';
import {invalidateMatches, otherCreator} from '../lib/views';
import {useEffect, useState} from 'preact/hooks';
import {api} from '../lib/api';
import {useCritical} from '../lib/critical';
import {ApiError} from '../lib/api';
import {tableSeats} from '../lib/fragment';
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
  const seats = tableSeats(token);
  return seats ? <TableInvite key={token} seats={seats} /> : <InvitePreview token={token} />;
}

function TableInvite({seats}: {seats: string[]}) {
  useCritical(true, 'invito');
  const choices = useResource(async () => {
    const available = await Promise.all(seats.map(async token => {
      try { return {token, info: await authed(t => api.inspectPairing(t, token))}; }
      catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
    }));
    const open = available.filter(x => x !== null);
    if (!open.every(x => x.info.format === '2v2' && x.info.matchId === open[0]?.info.matchId)) return [];
    return open;
  }, []);
  const join = useAction(async (token: string) => {
    try {
      const r = await authed(t => api.acceptPairing(t, token));
      invalidateMatches();
      tokens.pairing.set(null);
      navigate({name: 'match', matchId: r.matchId}, {replace: true});
    } catch (e) {
      if (isNetwork(e) && choices.data?.[0]) {
        const matchId = choices.data[0].info.matchId;
        await authed(t => api.match(t, matchId));
        invalidateMatches();
        tokens.pairing.set(null);
        navigate({name: 'match', matchId}, {replace: true});
        return;
      }
      void choices.reload();
      throw e;
    }
  });
  return <Screen title="Scegli il tuo posto" back={{name: 'play'}}>
    <Message error={choices.error ?? join.error} />
    {choices.loading && <p role="status">Verifica dei posti liberi…</p>}
    {choices.data?.length === 0 && <p>Invito scaduto o posti esauriti.</p>}
    {choices.data?.[0] && <p>Doppio di {choices.data[0].info.creatorAlias ?? 'un giocatore'}</p>}
    {choices.data?.map(({token, info}) =>
      <Busy key={token} busy={join.busy} disabled={choices.loading} class="primary" onClick={() => join.run(token)}>
        Entra in {teamLabel(info.team)}, posto {info.slot + 1}
      </Busy>)}
    <button type="button" class="link" disabled={choices.loading || join.busy} onClick={() => choices.reload()}>Aggiorna posti</button>
  </Screen>;
}

function InvitePreview({token}: {token: string}) {
  useCritical(true, 'invito');
  const preview = useResource(() => authed(t => api.inspectPairing(t, token)), [token]);
  const now = useNow();
  const [lost, setLost] = useState(false);
  const accept = useAction(async () => {
    try {
      const r = await authed(t => api.acceptPairing(t, token));
      invalidateMatches();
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
    invalidateMatches();
    tokens.pairing.set(null);
    navigate({name: 'match', matchId}, {replace: true});
  });
  useEffect(() => { if (preview.data && preview.data.expiresAt <= now) preview.reload(); }, [now]);
  // The server refuses an invitation of a match the account already plays (its creator or an accepted seat) with the
  // same answer as an expired one. Only participants can read the match, so a successful read tells the two apart.
  const matchId = preview.data?.matchId ?? null;
  const member = useResource(async () => {
    if (!matchId) return false;
    const info = preview.data;
    if (info?.state === 'open' && info.format === '1v1' && await otherCreator(info.creatorAlias)) return false;
    try { await authed(t => api.match(t, matchId)); return true; } catch (e) {
      if (e instanceof ApiError && e.status === 404) return false;
      throw e;
    }
  }, [matchId]);

  const p = preview.data;
  return (
    <Screen title="Invito a una partita" back={{name: 'play'}}>
      <Message error={preview.error} />
      {preview.loading && !p && <p role="status">Verifica dell'invito…</p>}
      {p && (
        <div class="panel">
          <dl class="facts">
            <dt>Invitato da</dt><dd>{p.creatorAlias ? handle(p.creatorAlias, p.creatorTag) : '—'}</dd>
            <dt>Formato</dt><dd>{p.format === '1v1' ? 'Singolo 1 contro 1' : 'Doppio 2 contro 2'}</dd>
            <dt>Il tuo posto</dt><dd>{teamLabel(p.team)}, posto {p.slot + 1}</dd>
            <dt>Scadenza</dt><dd>{remaining(p.expiresAt, now)}</dd>
          </dl>
          {member.data ? (
            <>
              <p class="notice" role="status">Sei già in questa partita: l'invito serve a un altro giocatore. Se l'altro telefono è entrato con il tuo stesso account, esci dal profilo e registrati con un altro alias.</p>
              <button type="button" class="primary" onClick={() => { tokens.pairing.set(null); navigate({name: 'match', matchId: p.matchId}, {replace: true}); }}>Apri la partita</button>
            </>
          ) : (
            <>
              <Message error={accept.error ?? check.error} />
              <Busy busy={accept.busy} class="primary" onClick={() => accept.run()}>Accetta invito</Busy>
            </>
          )}
          {lost && <Busy busy={check.busy} class="secondary" onClick={() => check.run()}>Verifica se sono già in partita</Busy>}
        </div>
      )}
    </Screen>
  );
}
