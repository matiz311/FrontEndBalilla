// The app's only icon set (DESIGN.md): 24×24 grid, 2 px stroke, round joins, currentColor. Decorative by default;
// the control that holds an icon carries the accessible name.
import type {JSX} from 'preact';

type Props = {size?: number};
const paths = {
  // A foosball table seen from above: field, centre line and the two goals.
  play: 'M3 5h18v14H3zM12 5v14M3 10h3v4H3M21 10h-3v4h3',
  history: 'M12 7v5l3 2M12 4a8 8 0 1 1-8 8',
  ranking: 'M5 20v-8M12 20V5M19 20v-5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  back: 'M15 6l-6 6 6 6',
  scan: 'M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M7 12h10',
  share: 'M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6',
  device: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  update: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  signal: 'M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01',
} as const;

export type IconName = keyof typeof paths;

export function Icon({name, size = 24, ...rest}: Props & {name: IconName} & JSX.SVGAttributes<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" {...rest}>
      <path d={paths[name]} />
    </svg>
  );
}
