import { describe, expect, it, vi } from 'vitest';
import { TOOLS } from '@/data/catalog';
import { hasToolHandler, processTool } from './processTool';

const GENERIC = TOOLS.filter((tool) => tool.kind === 'generic');

describe('processTool dispatcher', () => {
  it('registers a handler for every generic catalog tool', () => {
    expect(GENERIC).toHaveLength(31);
    for (const tool of GENERIC) {
      expect(hasToolHandler(tool.id)).toBe(true);
    }
  });

  it('does not register flagship pages or aliases', () => {
    for (const tool of TOOLS.filter((item) => item.kind !== 'generic')) {
      expect(hasToolHandler(tool.id)).toBe(false);
    }
  });

  it('keeps a labelled preview for tools not ported yet', async () => {
    const result = await processTool(
      {
        toolId: 'compress',
        files: [],
        values: { quality: 'lossless' },
        fieldFiles: {},
      },
      vi.fn()
    );

    expect(result.blobNames).toEqual(['compress-preview.pdf']);
    const header = new TextDecoder().decode(new Uint8Array(result.blobs[0]).slice(0, 5));
    expect(header).toBe('%PDF-');
  });

  it('reports loading, processing and saving progress for preview tools', async () => {
    const onProgress = vi.fn();
    await processTool(
      {
        toolId: 'summary',
        files: [],
        values: { count: '5' },
        fieldFiles: {},
      },
      onProgress
    );

    const phases = onProgress.mock.calls.map(([progress, phase]) => [progress, phase]);
    expect(phases).toEqual([
      [10, 'loading'],
      [70, 'processing'],
      [90, 'saving'],
      [100, 'saving'],
    ]);
  });

  it('honours cancellation', async () => {
    await expect(
      processTool(
        { toolId: 'summary', files: [], values: {}, fieldFiles: {} },
        vi.fn(),
        () => true
      )
    ).rejects.toMatchObject({ code: 'WORKER_CANCELLED' });
  });

  it('rejects an unknown tool id', async () => {
    await expect(
      processTool({ toolId: 'does-not-exist', files: [], values: {}, fieldFiles: {} }, vi.fn())
    ).rejects.toMatchObject({ code: 'CORRUPT' });
  });
});
