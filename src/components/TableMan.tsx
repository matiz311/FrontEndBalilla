import {useId} from 'preact/hooks';
import type {Kit} from '../lib/theme-clubs';

/** Our symbol for the city themes: a table-football man on his rod, dressed in the theme's colours (ADR 0020). */
export function TableMan({kit, size = 40}: {kit: Kit; size?: number}) {
  const clip = useId();
  return (
    <svg class="table-man" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs><clipPath id={clip}><path d="M13 15h22l2 5v12H11V20z" /></clipPath></defs>
      <path d="M2 23h44" stroke="var(--man-rod, #a9b2bd)" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="24" cy="8.5" r="6" fill="#d9a670" />
      <g clip-path={`url(#${clip})`}>
        <rect x="11" y="15" width="26" height="17" fill={kit.a} />
        {kit.cut === 'stripes' ? [15, 23, 31].map(x => <rect key={x} x={x - 0.3} y="15" width="4.2" height="17" fill={kit.b} />)
          : <><path d="M19 15h10l-5 5z" fill={kit.b} /><path d={kit.c ? 'M11 27h26v5H11z' : 'M11 29h26v3H11z'} fill={kit.c ?? kit.b} /></>}
      </g>
      <path d="M13 15h22l2 5v12H11V20z" fill="none" stroke="var(--man-edge, var(--chalk))" stroke-width="1.5" stroke-linejoin="round" />
      <path d="M17 33h14v7l3 5H14l3-5z" fill="#d9a670" />
    </svg>
  );
}
