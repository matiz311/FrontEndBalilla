// The player card (ADR 0015): one face for the own profile, the editor preview, the table and the players met.
import type {LocalCard} from '../lib/cards';
import {hands, shots, tagText, titles} from '../lib/social';
import {tones} from '../lib/palette';
import {shown} from '../lib/theme';
import {useStore} from '../lib/store';
import {elo} from '../lib/format';
import {Icon} from './icons';

const src = (data: string) => 'data:image/webp;base64,' + data;
export interface CardStats {played: number; wins: number; peakMilli: number; ratingMilli?: number}

/** Photo, or the chosen drawing on the chosen colour, or the initial. */
export function Badge({card, alias, size = 64}: {card: LocalCard; alias: string; size?: number}) {
  const tone = tones(card.color, useStore(shown));
  const frame = card.frame ? ` frame-${card.frame}` : '';
  if (card.photo) return <img class={`pc-badge${frame}`} width={size} height={size} alt={`Foto di ${card.nickname || alias}`} src={src(card.photo)} style={{'--card': tone.bg}} />;
  return (
    <span class={`pc-badge${frame}`} style={{'--card': tone.bg, width: size, height: size, background: tone.bg, color: tone.ink, fontSize: size * 0.5}} aria-hidden="true">
      {card.avatar === 'initial' ? alias.slice(0, 1) : <Icon name={card.avatar} size={Math.round(size * 0.55)} />}
    </span>
  );
}

/** How this player plays, in plain words: nothing for what is not given. */
const traits = (c: LocalCard) => [
  c.hand && (c.hand === 'both' ? 'Ambidestro' : 'Mano ' + hands[c.hand].toLowerCase()),
  c.shot && shots[c.shot],
].filter(Boolean) as string[];

export function CardFace({alias, tag, card, stats, compact = false}: {alias: string; tag?: number | null; card: LocalCard; stats?: CardStats; compact?: boolean}) {
  const tone = tones(card.color, useStore(shown));
  const list = traits(card);
  return (
    <article class={`player-card${compact ? ' compact' : ''}`} style={{'--card': tone.bg, '--card-soft': tone.soft, '--card-mid': tone.mid}} aria-label={`Scheda di ${card.nickname || alias}`}>
      <div class={`pc-cover${!card.cover && card.pattern ? ` pattern-${card.pattern}` : ''}`}>{card.cover && <img src={src(card.cover)} alt="Copertina" />}</div>
      <div class="pc-head">
        <Badge card={card} alias={alias} size={compact ? 56 : 72} />
        <div class="pc-names">
          <h2>{card.nickname || alias}</h2>
          {/* The alias under the title only when it adds something: a nickname above it, or its number. */}
          {(card.nickname || tag) && <p class="pc-handle">{alias}<span class="tag">{tagText(tag)}</span></p>}
          {(card.role !== 'any' || card.title) && <p class="pc-chips">
            {card.title && <span class="pc-title">{titles[card.title]}</span>}
            {card.role !== 'any' && <span class="pc-role">{card.role === 'attack' ? 'Attaccante' : 'Difensore'}</span>}
          </p>}
        </div>
      </div>
      {card.motto && <p class="pc-bio">«{card.motto}»</p>}
      {card.emblems.length > 0 && <ul class="pc-emblems" aria-label="Emblemi">
        {card.emblems.map(e => <li key={e}><Icon name={e} size={20} /></li>)}
      </ul>}
      {list.length > 0 && <ul class="pc-traits">{list.map(t => <li key={t}>{t}</li>)}</ul>}
      {card.learning && <p class="pc-learning">Sta imparando: <strong>{card.learning}</strong></p>}
      {!compact && stats && (
        <dl class="pc-stats">
          <div><dt>Partite</dt><dd class="num">{stats.played}</dd></div>
          <div><dt>Vittorie</dt><dd class="num">{stats.played ? Math.round((stats.wins * 100) / stats.played) + '%' : '–'}</dd></div>
          {stats.ratingMilli !== undefined && <div><dt>Elo</dt><dd class="num">{elo(stats.ratingMilli)}</dd></div>}
          <div><dt>{stats.ratingMilli === undefined ? 'Elo massimo' : 'Massimo'}</dt><dd class="num">{elo(stats.peakMilli)}</dd></div>
        </dl>
      )}
      {!compact && stats && stats.played > 0 && (
        <p class="pc-record">{stats.wins} {stats.wins === 1 ? 'vinta' : 'vinte'} e {stats.played - stats.wins} {stats.played - stats.wins === 1 ? 'persa' : 'perse'}</p>
      )}
    </article>
  );
}
