export interface ParsedRanges {
  ranges: Array<[number, number]>; // [[start, end], ...] zero-indexed inclusive
  errors: string[];
}

export function parseRanges(input: string, pageCount: number): ParsedRanges {
  const errors: string[] = [];
  const ranges: Array<[number, number]> = [];

  if (!input.trim()) {
    return { ranges: [], errors: ['Please enter page ranges.'] };
  }

  const parts = input.split(',').map((p) => p.trim());

  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);

      if (isNaN(start) || isNaN(end)) {
        errors.push(`Invalid range: "${part}"`);
        continue;
      }
      if (start > end) {
        errors.push(`Invalid range: "${part}" (start must be <= end)`);
        continue;
      }
      if (start < 1 || end > pageCount) {
        errors.push(`Range "${part}" is out of bounds (1-${pageCount})`);
        continue;
      }
      ranges.push([start - 1, end - 1]); // zero-indexed
    } else {
      const page = parseInt(part, 10);
      if (isNaN(page)) {
        errors.push(`Invalid page: "${part}"`);
        continue;
      }
      if (page < 1 || page > pageCount) {
        errors.push(`Page ${page} is out of bounds (1-${pageCount})`);
        continue;
      }
      ranges.push([page - 1, page - 1]);
    }
  }

  if (errors.length > 0) {
    return { ranges: [], errors };
  }

  return { ranges, errors: [] };
}
