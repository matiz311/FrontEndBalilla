// The player card (BackendBalilla ADR 0025, 0026): one face for the own profile, the editor preview and other players.
import type {CardReply, PlayerCard} from '../lib/types';
import {avatars, birthdayText, colors, countryName, fullCard, hands, shots, tagText} from '../lib/social';
import {elo} from '../lib/format';
import {Icon} from './icons';

const src = (data: string) => 'data:image/webp;base64,' + data;

/** Photo, or the chosen drawing on the chosen colour, or the initial. */
export function Badge({card, alias, size = 64}: {card: PlayerCard; alias: string; size?: number}) {
  const c = fullCard(card), tone = colors[c.color] ?? colors[''];
  if (c.photo) return <img class="badge" width={size} height={size} alt="Foto profilo" src={src(c.photo)} />;
  return (
    <span class="badge" style={{width: size, height: size, background: tone.bg, color: tone.ink, fontSize: size * 0.5}} aria-hidden="true">
      {c.avatar === 'initial' ? alias.slice(0, 1) : <Icon name={c.avatar} size={Math.round(size * 0.55)} />}
    </span>
  );
}

/** What the card says about how this player plays, in plain words: no row for what is not given. */
function traits(c: Required<PlayerCard>) {
  return [
    c.hand && (c.hand === 'both' ? 'Ambidestro' : 'Mano ' + hands[c.hand].toLowerCase()),
    c.shot && shots[c.shot],
    c.country && countryName(c.country),
    c.home && 'Tavolo: ' + c.home,
    c.birthday && 'Compleanno il ' + birthdayText(c.birthday),
  ].filter(Boolean) as string[];
}

/** `own`: the profile already shows the current Elo with its chart, so the card leaves it out. */
export function CardFace({reply, card, compact = false, own = false}: {reply: Pick<CardReply, 'alias' | 'tag' | 'totals' | 'ratingMilli'>; card: PlayerCard; compact?: boolean; own?: boolean}) {
  const c = fullCard(card), tone = colors[c.color] ?? colors[''];
  const {played, wins, peakMilli} = reply.totals;
  const list = traits(c);
  return (
    <article class={`player-card${compact ? ' compact' : ''}`} style={{'--card': tone.bg}} aria-label={`Scheda di ${c.nickname || reply.alias}`}>
      <div class="pc-cover">{c.cover && <img src={src(c.cover)} alt="Copertina" />}</div>
      <div class="pc-head">
        <Badge card={c} alias={reply.alias} size={compact ? 56 : 72} />
        <div class="pc-names">
          <h2>{c.nickname || reply.alias}</h2>
          <p class="pc-handle">{reply.alias}<span class="tag">{tagText(reply.tag)}</span></p>
          {c.role !== 'any' && <p class="pc-role">{c.role === 'attack' ? 'Attaccante' : 'Difensore'}</p>}
        </div>
      </div>
      {c.bio && <p class="pc-bio">{c.bio}</p>}
      {list.length > 0 && <ul class="pc-traits">{list.map(t => <li key={t}>{t}</li>)}</ul>}
      {!compact && (
        <dl class="pc-stats">
          <div><dt>Partite</dt><dd class="num">{played}</dd></div>
          <div><dt>Vittorie</dt><dd class="num">{played ? Math.round((wins * 100) / played) + '%' : '–'}</dd></div>
          {!own && <div><dt>Elo</dt><dd class="num">{elo(reply.ratingMilli)}</dd></div>}
          <div><dt>{own ? 'Elo massimo' : 'Massimo'}</dt><dd class="num">{elo(peakMilli)}</dd></div>
        </dl>
      )}
      {!compact && played > 0 && (
        <p class="pc-record">{wins} {wins === 1 ? 'vinta' : 'vinte'} e {played - wins} {played - wins === 1 ? 'persa' : 'perse'}</p>
      )}
    </article>
  );
}

export {avatars};
