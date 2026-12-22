import {describe, expect, it} from 'vitest';
import {elo, eloDelta, fingerprint, remaining, scoreText} from '../../src/lib/format';

describe('format', () => {
  it('shows Elo from thousandths', () => {
    expect(elo(1_000_000)).toBe('1000');
    expect(elo(1_012_499)).toBe('1012');
    expect(eloDelta(12_500)).toBe('+12,5');
    expect(eloDelta(-3_040)).toBe('−3,0');
    expect(eloDelta(0)).toBe('±0,0');
  });
  it('formats score, fingerprint and remaining time', () => {
    expect(scoreText([10, 8])).toBe('10 – 8');
    expect(scoreText(null)).toBe('—');
    expect(fingerprint('ab12cd34ef')).toBe('ab12 cd34 ef');
    expect(remaining(65_000, 0)).toBe('1 min 05 s');
    expect(remaining(10_000, 20_000)).toBe('0 s');
  });
});
