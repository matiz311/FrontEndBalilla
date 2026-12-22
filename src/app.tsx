import {navigate, route as routeStore, visit as visitStore, type Route} from './lib/router';
import {session} from './lib/session';
import {social, syncSocial} from './lib/social';
import {useEffect} from 'preact/hooks';
import {useStore} from './lib/store';
import {Link, useOnline} from './components/ui';
import {Access} from './screens/Access';
import {Device} from './screens/Device';
import {History} from './screens/History';
import {Invite} from './screens/Invite';
import {Leaderboard} from './screens/Leaderboard';
import {Match} from './screens/Match';
import {Play} from './screens/Play';
import {Profile} from './screens/Profile';
import {Friends} from './screens/Friends';
import {Friendly} from './screens/Friendly';
import {Shop} from './screens/Shop';
import {Teams} from './screens/Teams';
import {ArtBackdrop, ArtFrieze, CrestBackdrop} from './components/ThemeArt';
import {checkPacks, news} from './lib/packs';
import {shown} from './lib/theme';
import {Alerts} from './components/Alerts';
import {Shared} from './screens/Shared';
import {Info, Privacy, Terms} from './screens/Info';
import {UpdateBanner, UpdateMark} from './components/Updates';
import {TutorialHost} from './components/Tutorial';
import {Icon, type IconName} from './components/icons';

const tabs: Array<{to: Route; label: string; icon: IconName; match: Route['name'][]}> = [
  {to: {name: 'play'}, label: 'Gioca', icon: 'play', match: ['play', 'home', 'match', 'invite']},
  {to: {name: 'friends'}, label: 'Amici', icon: 'friends', match: ['friends', 'teams']},
  {to: {name: 'history'}, label: 'Storico', icon: 'history', match: ['history']},
  {to: {name: 'leaderboard'}, label: 'Classifica', icon: 'ranking', match: ['leaderboard']},
  {to: {name: 'shop'}, label: 'Shop', icon: 'shop', match: ['shop']},
  {to: {name: 'profile'}, label: 'Profilo', icon: 'profile', match: ['profile']},
];

export function App() {
  const r = useStore(routeStore);
  const s = useStore(session);
  const visit = useStore(visitStore);
  const online = useOnline(), {art, crest} = useStore(shown);
  const packs = useStore(news).length;
  const requests = useStore(social).contacts.filter(c => c.relation === 'incoming').length;
  useEffect(() => { if (s) void syncSocial().catch(() => {}); }, [s, r.name]);
  useEffect(() => {
    if (!s) return;
    const look = () => { if (document.visibilityState === 'visible') void checkPacks(); };
    look(); document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [s]);

  const publicView = ['shared', 'device', 'info', 'privacy', 'terms'].includes(r.name);
  let content;
  if (r.name === 'shared') content = <Shared key={visit} />;
  else if (r.name === 'info') content = <Info />;
  else if (r.name === 'privacy') content = <Privacy />;
  else if (r.name === 'terms') content = <Terms />;
  else if (r.name === 'device') content = <Device key={visit} />;
  // Without a session every private route shows the access screen in place, then continues where the user was.
  else if (!s) content = <Access title={r.name === 'invite' ? 'Accedi per aprire l’invito' : 'Accedi a Balilla'} onDone={() => { if (r.name === 'access' || r.name === 'home') navigate({name: 'play'}, {replace: true}); }} />;
  else switch (r.name) {
    case 'home': case 'play': case 'access': content = <Play />; break;
    case 'match': content = <Match key={r.matchId} matchId={r.matchId} />; break;
    case 'invite': content = <Invite key={visit} />; break;
    case 'history': content = <History key={r.tab ?? 'all'} initial={r.tab} />; break;
    case 'leaderboard': content = <Leaderboard />; break;
    case 'friends': content = <Friends />; break;
    case 'teams': content = <Teams />; break;
    case 'friendly': content = <Friendly />; break;
    case 'shop': content = <Shop />; break;
    case 'profile': content = <Profile />; break;
    default: content = <section class="screen"><h1>Pagina non trovata</h1><Link to={{name: 'play'}}>Torna a Gioca</Link></section>;
  }

  return (
    <div class="app">
      <a class="skip" href="#main">Vai al contenuto</a>
      {!online && <p class="offline" role="status">Sei offline.</p>}
      {import.meta.env.VITE_BALILLA_PREVIEW === '1' && <p class="preview-banner" role="note">Anteprima con dati sintetici: nessun collegamento al servizio reale, tutto si azzera ricaricando.</p>}
      <UpdateBanner />
      {s && !publicView && <Alerts key={s.accountId} account={s.accountId} />}
      {crest && <CrestBackdrop svg={crest} />}
      {art && <><ArtBackdrop art={art} /><ArtFrieze art={art} /></>}
      <main id="main">{content}</main>
      {s && <TutorialHost auto={!publicView} />}
      {s && !publicView && (
        <nav class="tabbar" aria-label="Navigazione principale">
          {tabs.map(t => (
            <Link key={t.label} to={t.to} class={t.match.includes(r.name) ? 'active' : ''} current={t.match.includes(r.name)}><Icon name={t.icon} />{t.label}{t.to.name === 'friends' && requests > 0 && <span class="tab-count" aria-label={`, ${requests} da accettare`}>{requests}</span>}{t.to.name === 'shop' && packs > 0 && <span class="tab-count" aria-label={`, ${packs === 1 ? 'una novità' : `${packs} novità`}`}>{packs}</span>}{t.to.name === 'profile' && <UpdateMark />}</Link>
          ))}
        </nav>
      )}
    </div>
  );
}
