import type {ThemeArt} from '../lib/theme';

// Drawings of the art themes (ADR 0021). They come from packs, as text: shown only as images, where a drawing can run
// nothing and load nothing.
export const artUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
export const ArtScene = ({art, class: cls = 'art-scene'}: {art: ThemeArt; class?: string}) => <img class={cls} src={artUrl(art.scene)} alt="" width="360" height="130" />;
export const Crest = ({svg, size}: {svg: string; size: number}) => <img class="crest" src={artUrl(svg)} alt="" width={Math.round(size * 80 / 92)} height={size} />;
export const ArtFrieze = ({art}: {art: ThemeArt}) => <div class="art-frieze" aria-hidden="true" style={{backgroundImage: `url("${artUrl(art.frieze)}")`}} />;
