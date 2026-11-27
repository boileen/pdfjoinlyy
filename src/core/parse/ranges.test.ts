import { describe, it, expect } from 'vitest';
import { parseRanges } from './ranges';

describe('parseRanges', () => {
  it('parses a single page', () => {
    expect(parseRanges('5', 10)).toEqual({ ranges: [[4, 4]], errors: [] });
  });

  it('parses a simple range', () => {
    expect(parseRanges('1-3', 10)).toEqual({ ranges: [[0, 2]], errors: [] });
  });

  it('parses mixed ranges and single pages', () => {
    expect(parseRanges('1-3, 5, 8-12', 12)).toEqual({
      ranges: [[0, 2], [4, 4], [7, 11]],
      errors: [],
    });
  });

  it('parses ranges with extra whitespace', () => {
    expect(parseRanges('  1 - 3 ,  5  ', 10)).toEqual({
      ranges: [[0, 2], [4, 4]],
      errors: [],
    });
  });

  it('rejects empty input', () => {
    const result = parseRanges('', 10);
    expect(result.ranges).toEqual([]);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('rejects reversed ranges', () => {
    const result = parseRanges('5-2', 10);
    expect(result.ranges).toEqual([]);
    expect(result.errors[0]).toContain('start must be <= end');
  });

  it('rejects out of bounds page', () => {
    const result = parseRanges('25', 10);
    expect(result.ranges).toEqual([]);
    expect(result.errors[0]).toContain('out of bounds');
  });

  it('rejects out of bounds range', () => {
    const result = parseRanges('8-25', 10);
    expect(result.ranges).toEqual([]);
    expect(result.errors[0]).toContain('out of bounds');
  });

  it('rejects zero page', () => {
    const result = parseRanges('0', 10);
    expect(result.ranges).toEqual([]);
    expect(result.errors[0]).toContain('out of bounds');
  });

  it('rejects malformed input', () => {
    const result = parseRanges('abc', 10);
    expect(result.ranges).toEqual([]);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('reports multiple errors at once', () => {
    const result = parseRanges('5-2, 25, abc', 10);
    expect(result.errors.length).toBe(3);
  });
});
