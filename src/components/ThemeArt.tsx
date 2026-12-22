import {BACKDROP} from '../lib/compose';
import type {ThemeArt} from '../lib/theme';

// Drawings of the art themes (ADR 0021). They come from packs, as text: shown only as images, where a drawing can run
// nothing and load nothing.
export const artUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
export const ArtScene = ({art}: {art: ThemeArt}) => <img class="theme-art" src={artUrl(art.scene)} alt="" width="360" height="130" />;
/** The picture behind the whole page, faint (BACKDROP in compose.ts). */
export const ArtBackdrop = ({art}: {art: ThemeArt}) => <img class="art-backdrop" src={artUrl(art.scene)} alt="" style={{opacity: BACKDROP, objectPosition: `${art.focus ?? 50}% 50%`}} />;
/** The crest of a city behind the whole page, as faint as the drawings. */
export const CrestBackdrop = ({svg}: {svg: string}) => <div class="crest-backdrop" aria-hidden="true"><img src={artUrl(svg)} alt="" style={{opacity: BACKDROP}} /></div>;
export const Crest = ({svg, size}: {svg: string; size: number}) => <img class="crest" src={artUrl(svg)} alt="" width={Math.round(size * 80 / 92)} height={size} />;
export const ArtFrieze = ({art}: {art: ThemeArt}) => <div class="art-frieze" aria-hidden="true" style={{backgroundImage: `url("${artUrl(art.frieze)}")`}} />;
