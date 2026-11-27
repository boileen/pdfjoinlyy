import { describe, it, expect } from 'vitest';
import { pagesFromRanges, rangesFromSelectedPages } from './rangeUtils';

describe('rangesFromSelectedPages', () => {
  it('groups consecutive pages into zero-indexed ranges', () => {
    expect(rangesFromSelectedPages([1, 2, 3, 5], 10)).toEqual([
      [0, 2],
      [4, 4],
    ]);
  });

  it('sorts and de-duplicates input, ignoring out-of-bounds pages', () => {
    expect(rangesFromSelectedPages([4, 2, 2, 99, 0, 3], 5)).toEqual([[1, 3]]);
  });

  it('returns no ranges for an empty selection', () => {
    expect(rangesFromSelectedPages([], 5)).toEqual([]);
  });
});

describe('pagesFromRanges', () => {
  it('expands ranges into 1-based page numbers', () => {
    expect([...pagesFromRanges([[0, 2], [4, 4]])]).toEqual([1, 2, 3, 5]);
  });

  it('returns an empty set for no ranges', () => {
    expect(pagesFromRanges([]).size).toBe(0);
  });
});
