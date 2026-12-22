import {useEffect, useState} from 'preact/hooks';
import {authed, useResource} from '../lib/hooks';
import {myProfile} from '../lib/views';
import {handle} from '../lib/social';
import {Comparisons, Friends as FriendsList, OtherPlayer, type ProfileView} from '../components/Social';
import {Message, Screen} from '../components/ui';

/** Friends and the players met, in a tab of their own: search, requests, friends, who you played with (owner, 20/12/2026). */
export function Friends() {
  const profile = useResource(() => authed(myProfile), []);
  const [view, setView] = useState<ProfileView>({kind: 'friends'});
  const [back, setBack] = useState<ProfileView>({kind: 'friends'});
  const open = (v: ProfileView) => { setBack(view.kind === 'player' ? back : view); setView(v); requestAnimationFrame(() => window.scrollTo(0, 0)); };
  const home = () => open({kind: 'friends'});
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const p = profile.data;
  if (!p) return <Screen title="Amici"><Message error={profile.error} />{profile.loading && <p role="status">Caricamento…</p>}</Screen>;
  const me = handle(p.alias, p.tag);
  if (view.kind === 'player') return (
    <Screen title="Giocatore" onBack={() => open(back)}><OtherPlayer key={view.who} who={view.who} me={me} playerId={p.playerId} /></Screen>
  );
  if (view.kind === 'versus') return <Screen title="Testa a testa" onBack={home}><Comparisons me={me} onOpen={open} /></Screen>;
  return <Screen title="Amici"><FriendsList playerId={p.playerId} me={me} onOpen={open} /></Screen>;
}
