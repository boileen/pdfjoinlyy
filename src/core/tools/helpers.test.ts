import { describe, expect, it } from 'vitest';
import { cleanText, indices, safeStem } from './helpers';

describe('tool helpers', () => {
  it('treats a blank page list as every page', () => {
    expect(indices('', 4)).toEqual([0, 1, 2, 3]);
    expect(indices(undefined, 3)).toEqual([0, 1, 2]);
  });

  it('sorts and de-duplicates normal page lists', () => {
    expect(indices('4, 1-2, 2', 5)).toEqual([0, 1, 3]);
  });

  it('preserves order and duplicates for Organize PDF', () => {
    expect(indices('4, 1-3, 4', 4, true)).toEqual([3, 0, 1, 2, 3]);
  });

  it('rejects malformed and out-of-bounds page lists', () => {
    expect(() => indices('two', 5)).toThrow();
    expect(() => indices('5-2', 5)).toThrow();
    expect(() => indices('6', 5)).toThrow();
  });

  it('sanitises names and text for standard PDF fonts', () => {
    expect(safeStem('My Report (final).pdf')).toBe('My Report (final)'.replace(/[^\p{L}\p{N}_. -]/gu, '-'));
    expect(cleanText(' Café — ok ')).toContain('ok');
  });
});
