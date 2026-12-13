import {afterEach, describe, expect, it, vi} from 'vitest';
import {critical} from '../../src/lib/critical';
import {drafts} from '../../src/lib/drafts';

const input = {score: [8, 10] as [number, number], praisedPlayer: 'p', praise: 'bravo', ownGoals: 0};

describe('declaration drafts', () => {
  afterEach(() => { drafts.clear('m1'); drafts.clear('m2'); vi.useRealTimers(); });

  it('block updates only while the match accepts declarations', () => {
    const now = Date.now();
    drafts.set('m1', input, now + 60_000);
    expect(critical.get()).toContain('dichiarazione');
    expect(drafts.get('m1', now)).toEqual(input);
    drafts.sweep(now + 60_001);
    expect(drafts.get('m1', now + 60_001)).toBeUndefined();
    expect(critical.get()).not.toContain('dichiarazione');
  });

  it('end by themselves when the declaration window closes', () => {
    vi.useFakeTimers();
    drafts.set('m2', input, Date.now() + 5_000);
    expect(critical.get()).toContain('dichiarazione');
    vi.advanceTimersByTime(7_000);
    expect(critical.get()).not.toContain('dichiarazione');
  });
});
