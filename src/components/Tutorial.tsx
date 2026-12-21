import {useEffect, useRef, useState} from 'preact/hooks';
import {native} from '../lib/platform';
import {store, useStore} from '../lib/store';
import {Icon, type IconName} from './icons';

// First-launch tutorial (owner, 21/12/2026): a few cards in place of the explanations that were spread over the screens.
// Shown once in the Android app; reopened from Profilo and Informazioni. The PWA stores nothing in the browser, so there
// it opens only on request.
const DONE = 'balilla.tutorial.done';
const seen = () => { if (!native) return true; try { return localStorage.getItem(DONE) === '1'; } catch { return true; } };
export const tutorial = store<boolean>(false);
export const openTutorial = () => tutorial.set(true);

interface Card {icon: IconName; title: string; text: string; team?: 'a' | 'b'}
const CARDS: Card[] = [
  {icon: 'play', title: 'Crea la partita', text: 'Singolo o Doppio. Gli altri inquadrano il tuo QR.'},
  {icon: 'scan', title: 'Entra con il QR', text: 'Tocca QR e inquadra il codice al tavolo.'},
  {icon: 'friends', title: 'Gioca con gli amici', text: 'Metti al tavolo: entrano subito, senza QR.'},
  {icon: 'ball', title: 'Segna col pollice', text: 'Gol è sempre in basso, grande.', team: 'a'},
  {icon: 'shield', title: 'Firma il risultato', text: 'Firmano tutti, poi l’Elo si aggiorna.'},
  {icon: 'heart', title: 'Amichevole', text: 'Senza Elo e senza firme degli altri.', team: 'b'},
];

export function TutorialHost({auto}: {auto: boolean}) {
  const open = useStore(tutorial);
  useEffect(() => { if (auto && !seen()) tutorial.set(true); }, [auto]);
  if (!open) return null;
  const close = () => { try { if (native) localStorage.setItem(DONE, '1'); } catch { /* storage off */ } tutorial.set(false); };
  return <Tutorial onClose={close} />;
}

function Tutorial({onClose}: {onClose: () => void}) {
  const [at, setAt] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);
  const go = (i: number) => {
    const t = track.current;
    if (!t) return;
    t.scrollTo({left: i * t.clientWidth, behavior: 'auto'});
    setAt(i);
  };
  const last = at === CARDS.length - 1;
  return (
    <div class="tutorial" role="dialog" aria-modal="true" aria-labelledby="tutorial-title" tabIndex={-1} ref={dialog}>
      <h2 id="tutorial-title" class="sr-only">Come si gioca</h2>
      <button type="button" class="link tutorial-skip" onClick={onClose}>Salta</button>
      <div class="tutorial-track" ref={track} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}>
        {CARDS.map((c, i) => (
          <section key={c.title} class="tutorial-card" aria-roledescription="scheda" aria-label={`${i + 1} di ${CARDS.length}: ${c.title}`} aria-hidden={i !== at}>
            <span class={`tutorial-art${c.team ? ` team-${c.team}` : ''}`}><Icon name={c.icon} size={72} /></span>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </section>
        ))}
      </div>
      <div class="tutorial-dots" aria-hidden="true">{CARDS.map((_, i) => <span key={i} class={i === at ? 'on' : ''} />)}</div>
      <button type="button" class="primary" onClick={() => last ? onClose() : go(at + 1)}>{last ? 'Inizia' : 'Avanti'}</button>
    </div>
  );
}
