/**
 * Convert selected 1-based page numbers into contiguous zero-indexed ranges
 * suitable for the PDF engine.
 */
export function rangesFromSelectedPages(
  pages: number[],
  pageCount: number
): Array<[number, number]> {
  const sorted = [...new Set(pages)]
    .filter((page) => Number.isInteger(page) && page >= 1 && page <= pageCount)
    .sort((a, b) => a - b);

  if (sorted.length === 0) return [];

  const ranges: Array<[number, number]> = [];
  let start = sorted[0];
  let previous = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const page = sorted[i];
    if (page === previous + 1) {
      previous = page;
      continue;
    }
    ranges.push([start - 1, previous - 1]);
    start = page;
    previous = page;
  }

  ranges.push([start - 1, previous - 1]);
  return ranges;
}

/** Expand zero-indexed engine ranges back into a set of 1-based page numbers. */
export function pagesFromRanges(ranges: Array<[number, number]>): Set<number> {
  const pages = new Set<number>();
  for (const [start, end] of ranges) {
    for (let page = start; page <= end; page++) {
      pages.add(page + 1);
    }
  }
  return pages;
}
