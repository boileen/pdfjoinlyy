import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadBlob, revokeAllBlobUrls, revokeBlobUrl } from './download';

let urlCounter = 0;
const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();
const anchor = { href: '', download: '', click: vi.fn(), remove: vi.fn() };
const appendChild = vi.fn();
const removeChild = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  urlCounter = 0;
  createObjectURL.mockReset().mockImplementation(() => `blob:mock-${++urlCounter}`);
  revokeObjectURL.mockReset();
  anchor.click.mockReset();
  anchor.remove.mockReset();
  appendChild.mockReset();
  removeChild.mockReset();

  vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
  vi.stubGlobal('document', {
    createElement: vi.fn(() => anchor),
    body: { appendChild, removeChild },
  });
});

afterEach(() => {
  revokeAllBlobUrls();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('downloadBlob', () => {
  it('creates an object URL, clicks the download link, then revokes the URL', () => {
    downloadBlob(new Uint8Array([1, 2, 3]), 'one.pdf');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(anchor.href).toBe('blob:mock-1');
    expect(anchor.download).toBe('one.pdf');
    expect(anchor.click).toHaveBeenCalledTimes(1);
    expect(appendChild).toHaveBeenCalledWith(anchor);
    expect(removeChild).toHaveBeenCalledWith(anchor);
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(60_000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-1');
  });

  it('revokes every tracked URL immediately without duplicate timer revokes', () => {
    downloadBlob(new ArrayBuffer(2), 'a.pdf');
    downloadBlob(new ArrayBuffer(2), 'b.pdf');

    revokeAllBlobUrls();

    expect(revokeObjectURL.mock.calls.map(([url]) => url)).toEqual([
      'blob:mock-1',
      'blob:mock-2',
    ]);

    vi.advanceTimersByTime(60_000);
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it('ignores URLs that were already released', () => {
    downloadBlob(new ArrayBuffer(1), 'a.pdf');

    revokeBlobUrl('blob:mock-1');
    revokeBlobUrl('blob:mock-1');

    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
  });
});
