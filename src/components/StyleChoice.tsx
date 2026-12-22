import {STYLES, STYLE_MAX} from '../lib/cards';

/** The style to learn or to practise: a few known ones, or the player's own words. */
export function StyleChoice({legend, value, onPick, id}: {legend: string; value: string; onPick: (v: string) => void; id: string}) {
  const own = !!value && !(STYLES as readonly string[]).includes(value);
  return (
    <fieldset class="choice">
      <legend>{legend}</legend>
      <div class="chips">
        {STYLES.map(s => <button key={s} type="button" class="chip" aria-pressed={value === s} onClick={() => onPick(value === s ? '' : s)}>{s}</button>)}
      </div>
      <input id={id} aria-label={`${legend} Un altro stile`} placeholder="Un altro stile" maxLength={STYLE_MAX} autoComplete="off" value={own ? value : ''} onInput={e => onPick(e.currentTarget.value)} />
    </fieldset>
  );
}
